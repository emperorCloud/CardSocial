'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle, Check, Loader2, MessageCircle, Search, X } from 'lucide-react';
import { CopyButton } from './CopyButton';
import { PlatformIcon } from './PlatformIcon';
import { cn } from './ui';
import {
  CATEGORY_LABELS, PLATFORM_LABELS, STATUS_META, buildWhatsAppUrl, formatDateFr, formatFcfa,
  type OrderStatus, type PublicTrackingRecord,
} from '@/types/cardsocial';

const CODE_RE = /^CS-[A-Z0-9]{8}$/;
const ACTIVE: OrderStatus[] = ['PENDING_PAYMENT', 'DISPATCHING', 'PROCESSING'];
const STAGES = ['Commande reçue', 'Paiement vérifié', 'Livraison en cours', 'Terminée'];

type StageState = 'done' | 'current' | 'error' | 'todo';

function stageStates(status: OrderStatus): StageState[] {
  switch (status) {
    case 'PENDING_PAYMENT': return ['done', 'current', 'todo', 'todo'];
    case 'DISPATCHING':
    case 'PROCESSING': return ['done', 'done', 'current', 'todo'];
    case 'COMPLETED': return ['done', 'done', 'done', 'done'];
    case 'PARTIAL': return ['done', 'done', 'done', 'current'];
    case 'REJECTED': return ['done', 'error', 'todo', 'todo'];
    case 'FAILED': return ['done', 'done', 'error', 'todo'];
  }
}

export function TrackingView({ initialCode, whatsapp }: { initialCode: string; whatsapp?: string }) {
  const [input, setInput] = useState(initialCode);
  const [record, setRecord] = useState<PublicTrackingRecord | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [recent, setRecent] = useState<string[]>([]);
  const currentCode = useRef('');

  useEffect(() => {
    try {
      setRecent(JSON.parse(localStorage.getItem('cardsocial_recent_codes') || '[]') as string[]);
    } catch {
      setRecent([]);
    }
  }, []);

  const load = useCallback(async (raw: string, silent = false) => {
    const code = raw.trim().toUpperCase();
    if (!CODE_RE.test(code)) {
      setError('Code invalide. Il ressemble à CS-AB12CD34.');
      setRecord(null);
      return;
    }
    if (!silent) {
      setLoading(true);
      setError('');
    }
    currentCode.current = code;
    try {
      const res = await fetch(`/api/tracking/${encodeURIComponent(code)}`, { cache: 'no-store' });
      const data = (await res.json()) as { tracking?: PublicTrackingRecord; error?: string };
      if (currentCode.current !== code) return;
      if (!res.ok || !data.tracking) {
        if (!silent) {
          setRecord(null);
          setError(data.error || 'Commande introuvable.');
        }
        return;
      }
      setRecord(data.tracking);
      setError('');
    } catch {
      if (!silent) setError('Connexion impossible. Vérifiez votre réseau puis réessayez.');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (initialCode) void load(initialCode);
  }, [initialCode, load]);

  // Rafraîchissement automatique tant que la commande est en cours.
  useEffect(() => {
    if (!record || !ACTIVE.includes(record.status)) return;
    const id = window.setInterval(() => void load(record.orderNumber, true), 8000);
    return () => window.clearInterval(id);
  }, [record, load]);

  const states = record ? stageStates(record.status) : [];
  const delivered =
    record && record.remains !== undefined ? Math.max(0, record.quantity - record.remains) : null;
  const meta = record ? STATUS_META[record.status] : null;

  return (
    <div className="mx-auto max-w-3xl">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void load(input);
        }}
        className="card p-5 sm:p-6"
      >
        <label htmlFor="code" className="label">Code de suivi</label>
        <div className="flex flex-col gap-3 sm:flex-row">
          <input
            id="code"
            value={input}
            onChange={(e) => setInput(e.target.value.toUpperCase())}
            placeholder="CS-AB12CD34"
            autoComplete="off"
            autoCapitalize="characters"
            maxLength={20}
            className="input font-mono text-lg tracking-wider"
          />
          <button type="submit" disabled={loading || !input.trim()} className="btn btn-primary btn-lg sm:w-auto">
            {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Search className="h-5 w-5" />}
            Suivre
          </button>
        </div>
        {recent.length > 0 && (
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs text-zinc-500">Récents :</span>
            {recent.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => { setInput(c); void load(c); }}
                className="rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 font-mono text-xs text-zinc-300 transition hover:bg-white/10 cursor-pointer"
              >
                {c}
              </button>
            ))}
          </div>
        )}
      </form>

      {error && (
        <div role="alert" className="mt-5 flex gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
          <p>{error}</p>
        </div>
      )}

      {record && meta && (
        <div className="card mt-6 overflow-hidden" aria-live="polite">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-white/8 p-6 sm:p-8">
            <div>
              <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Commande</p>
              <div className="mt-1 flex items-center gap-3">
                <p className="font-mono text-2xl font-bold tracking-wider text-white">{record.orderNumber}</p>
                <CopyButton value={record.orderNumber} label="Copier" />
              </div>
            </div>
            <span className={cn('inline-flex items-center rounded-full border px-3.5 py-1.5 text-xs font-bold', meta.colorClass)}>
              {meta.label}
            </span>
          </div>

          <div className="p-6 sm:p-8">
            <ol className="grid gap-4 sm:grid-cols-4" aria-label="Étapes de la commande">
              {STAGES.map((label, i) => {
                const st = states[i];
                return (
                  <li key={label} className="flex items-center gap-3 sm:flex-col sm:items-start sm:gap-3">
                    <span
                      className={cn(
                        'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-bold',
                        st === 'done' && 'border-brand-500 bg-brand-500 text-ink-950',
                        st === 'current' && 'border-brand-500 bg-brand-500/15 text-brand-300',
                        st === 'error' && 'border-red-500/60 bg-red-500/15 text-red-300',
                        st === 'todo' && 'border-white/10 bg-white/5 text-zinc-600',
                      )}
                    >
                      {st === 'done' ? <Check className="h-4 w-4" /> : st === 'error' ? <X className="h-4 w-4" /> : st === 'current' ? <span className="h-2 w-2 rounded-full bg-brand-400 animate-pulse-soft" /> : i + 1}
                    </span>
                    <span className={cn('text-sm font-semibold', st === 'todo' ? 'text-zinc-600' : st === 'error' ? 'text-red-300' : 'text-white')}>
                      {label}
                    </span>
                  </li>
                );
              })}
            </ol>

            {(record.status === 'PROCESSING' || record.status === 'DISPATCHING' || record.status === 'COMPLETED' || record.status === 'PARTIAL') && (
              <div className="mt-8">
                <div className="flex items-end justify-between text-sm">
                  <span className="font-semibold text-white">Progression</span>
                  <span className="font-display text-2xl font-extrabold text-gradient">{record.progressPercent}%</span>
                </div>
                <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-white/10" role="progressbar" aria-valuenow={record.progressPercent} aria-valuemin={0} aria-valuemax={100}>
                  <div className="h-full rounded-full bg-brand-gradient transition-all duration-700" style={{ width: `${record.progressPercent}%` }} />
                </div>
                {delivered !== null && record.status !== 'DISPATCHING' && (
                  <p className="mt-2 text-xs text-zinc-500">
                    {new Intl.NumberFormat('fr-FR').format(delivered)} / {new Intl.NumberFormat('fr-FR').format(record.quantity)} livrés
                  </p>
                )}
              </div>
            )}

            {record.status === 'PENDING_PAYMENT' && (
              <p className="mt-8 rounded-xl bg-white/[0.04] p-4 text-sm leading-relaxed text-zinc-300">
                Nous vérifions votre paiement. Cette page se met à jour automatiquement : vous pouvez la laisser ouverte.
              </p>
            )}
            {record.adminNote && (record.status === 'REJECTED' || record.status === 'FAILED' || record.status === 'PARTIAL') && (
              <p className="mt-8 flex gap-3 rounded-xl border border-white/10 bg-white/[0.04] p-4 text-sm leading-relaxed text-zinc-300">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-brand-400" />
                {record.adminNote}
              </p>
            )}

            <dl className="mt-8 grid gap-4 border-t border-white/8 pt-6 text-sm sm:grid-cols-2">
              <div>
                <dt className="text-zinc-500">Service</dt>
                <dd className="mt-1 flex items-center gap-2 font-semibold text-white">
                  <PlatformIcon platform={record.platform} className="h-4 w-4 text-brand-400" />
                  {record.serviceName}
                </dd>
              </div>
              <div>
                <dt className="text-zinc-500">Type</dt>
                <dd className="mt-1 font-semibold text-white">{PLATFORM_LABELS[record.platform]} · {CATEGORY_LABELS[record.category]}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Quantité</dt>
                <dd className="mt-1 font-semibold text-white">{new Intl.NumberFormat('fr-FR').format(record.quantity)}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Montant</dt>
                <dd className="mt-1 font-semibold text-white">{formatFcfa(record.amountFcfa)}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Créée le</dt>
                <dd className="mt-1 font-semibold text-white">{formatDateFr(record.createdAt)}</dd>
              </div>
              <div>
                <dt className="text-zinc-500">Dernière mise à jour</dt>
                <dd className="mt-1 font-semibold text-white">{formatDateFr(record.updatedAt)}</dd>
              </div>
            </dl>

            {whatsapp && (
              <a
                href={buildWhatsAppUrl(whatsapp, `Bonjour CardSocial, une question sur ma commande ${record.orderNumber}.`)}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-ghost mt-8 w-full sm:w-auto"
              >
                <MessageCircle className="h-4 w-4" /> Une question sur cette commande ?
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
