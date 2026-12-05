'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  MessageCircle,
  Search,
  Zap,
} from 'lucide-react';
import {
  buildWhatsAppUrl,
  formatDateFr,
  formatFcfa,
  PLATFORM_LABELS,
  PublicSettings,
  PublicTrackingRecord,
  STATUS_META,
  TIER_META,
} from '@/types/cardsocial';
import { PlatformIcon } from './PlatformIcon';

interface TrackingPageProps {
  initialCode?: string;
  settings: PublicSettings;
}

const STEPS = [
  { key: 'PENDING_PAYMENT', title: 'Reçu transmis', desc: 'Vérification SMS & capture' },
  { key: 'DISPATCHING', title: 'Envoi API SMM', desc: 'Transmission fournisseur' },
  { key: 'PROCESSING', title: 'Livraison active', desc: 'Progression en temps réel' },
  { key: 'COMPLETED', title: 'Terminée', desc: 'Quantité complète livrée' },
] as const;

export const TrackingPage: React.FC<TrackingPageProps> = ({ initialCode = '', settings }) => {
  const [inputCode, setInputCode] = useState<string>(initialCode);
  const [activeCode, setActiveCode] = useState<string>(initialCode);
  const [record, setRecord] = useState<PublicTrackingRecord | null>(null);
  const [loading, setLoading] = useState<boolean>(Boolean(initialCode));
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [recentCodes, setRecentCodes] = useState<string[]>([]);

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem('cardsocial_recent_codes') || '[]') as string[];
      setRecentCodes(Array.isArray(saved) ? saved : []);
    } catch {
      setRecentCodes([]);
    }
  }, []);

  useEffect(() => {
    if (initialCode) {
      setInputCode(initialCode);
      setActiveCode(initialCode);
    }
  }, [initialCode]);

  const fetchTracking = useCallback(async (code: string, silent = false) => {
    const clean = code.trim().toUpperCase();
    if (!clean) return;
    if (!silent) {
      setLoading(true);
      setErrorMsg('');
    }
    try {
      const res = await fetch(`/api/tracking/${encodeURIComponent(clean)}`);
      const data = (await res.json()) as { tracking?: PublicTrackingRecord; error?: string };
      if (!res.ok || !data.tracking) {
        if (!silent) {
          setRecord(null);
          setErrorMsg(data.error || `Aucune commande trouvée pour ${clean}.`);
        }
        return;
      }
      setRecord(data.tracking);
      setErrorMsg('');
    } catch {
      if (!silent) {
        setErrorMsg('Impossible de consulter le statut pour le moment.');
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!activeCode) {
      setRecord(null);
      setLoading(false);
      return;
    }
    void fetchTracking(activeCode, false);
    const timer = setInterval(() => {
      void fetchTracking(activeCode, true);
    }, 6000);
    return () => clearInterval(timer);
  }, [activeCode, fetchTracking]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setActiveCode(inputCode.trim().toUpperCase());
  };

  const activeStepIndex = !record
    ? -1
    : record.status === 'PENDING_PAYMENT'
      ? 0
      : record.status === 'DISPATCHING'
        ? 1
        : record.status === 'PROCESSING'
          ? 2
          : record.status === 'COMPLETED' || record.status === 'PARTIAL'
            ? 3
            : -1;

  const isFailedOrRejected =
    record?.status === 'REJECTED' || record?.status === 'FAILED';

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-wider text-[#F97316] mb-2">
          Suivi en direct
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#09090B]">
          Suivre l’avancement de votre commande
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 mt-2">
          Entrez votre numéro de commande <span className="font-mono font-semibold text-[#09090B]">CS-XXXXXXXX</span> pour suivre la vérification du paiement et l’envoi API SMM.
        </p>
      </div>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 mb-6">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-zinc-400 absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={inputCode}
            onChange={(e) => setInputCode(e.target.value.toUpperCase())}
            placeholder="CS-AB12CD34"
            className="w-full pl-11 pr-4 py-3.5 rounded-lg border border-zinc-300 bg-white font-mono text-sm font-semibold uppercase text-[#09090B] placeholder:text-zinc-400 focus:outline-none focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/20"
          />
        </div>
        <button
          type="submit"
          className="px-6 py-3.5 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#F97316] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          Vérifier le statut
        </button>
      </form>

      {recentCodes.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 mb-8 text-xs text-zinc-500">
          <span>Commandes récentes sur cet appareil :</span>
          {recentCodes.map((code) => (
            <button
              key={code}
              type="button"
              onClick={() => {
                setInputCode(code);
                setActiveCode(code);
              }}
              className="font-mono font-semibold text-[#09090B] hover:text-[#F97316] underline underline-offset-2 cursor-pointer"
            >
              {code}
            </button>
          ))}
        </div>
      )}

      {loading && (
        <div className="border border-zinc-200 rounded-xl p-12 text-center bg-white">
          <Loader2 className="w-7 h-7 animate-spin text-[#F97316] mx-auto mb-3" />
          <p className="text-sm text-zinc-600">Consultation en temps réel...</p>
        </div>
      )}

      {!loading && errorMsg && (
        <div className="border border-red-200 rounded-xl p-6 bg-red-50/70 flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
          <div>
            <p className="text-sm font-semibold text-red-900">{errorMsg}</p>
            <p className="text-xs text-red-700 mt-1">
              Vérifiez le numéro saisi ou contactez notre support WhatsApp.
            </p>
          </div>
        </div>
      )}

      {!loading && record && (
        <div className="border border-zinc-200 rounded-xl bg-white overflow-hidden">
          <div className="p-6 sm:p-8 bg-[#09090B] text-white flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 text-xs text-zinc-400 mb-1.5">
                <PlatformIcon platform={record.platform} className="w-4 h-4 text-[#FACC15]" />
                <span>{PLATFORM_LABELS[record.platform]}</span>
                <span aria-hidden="true">·</span>
                <span>{TIER_META[record.tier].label}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-zinc-200">{record.orderNumber}</span>
              </div>
              <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                {record.serviceName}
              </h2>
            </div>

            <div className="flex flex-col sm:items-end gap-1">
              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold ${STATUS_META[record.status].colorClass}`}
              >
                {record.status === 'COMPLETED' ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : record.status === 'PROCESSING' || record.status === 'DISPATCHING' ? (
                  <Zap className="w-3.5 h-3.5" />
                ) : (
                  <Clock className="w-3.5 h-3.5" />
                )}
                {STATUS_META[record.status].label}
              </span>
              <span className="text-xs text-zinc-400">
                Mis à jour : {formatDateFr(record.updatedAt)}
              </span>
            </div>
          </div>

          <div className="p-6 sm:p-8 border-b border-zinc-200">
            <div className="flex items-center justify-between text-sm font-semibold mb-2.5">
              <span className="text-[#09090B]">Progression de livraison</span>
              <span className="font-mono tabular-nums text-[#F97316]">
                {record.progressPercent} %
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-zinc-100 overflow-hidden">
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${isFailedOrRejected ? 100 : Math.max(4, record.progressPercent)}%`,
                  backgroundColor: isFailedOrRejected
                    ? '#DC2626'
                    : record.status === 'COMPLETED'
                      ? '#16A34A'
                      : '#F97316',
                }}
              />
            </div>

            {isFailedOrRejected && record.adminNote && (
              <div className="mt-5 p-4 rounded-lg bg-red-50 border border-red-200 text-xs text-red-800">
                <strong>Motif :</strong> {record.adminNote}
              </div>
            )}

            {!isFailedOrRejected && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mt-8">
                {STEPS.map((step, idx) => {
                  const done = activeStepIndex >= idx;
                  return (
                    <div
                      key={step.key}
                      className={`p-3.5 rounded-lg border ${
                        done
                          ? 'border-[#F97316]/40 bg-orange-50/40'
                          : 'border-zinc-200 bg-zinc-50/50'
                      }`}
                    >
                      <p className="font-mono text-xs font-semibold text-zinc-500">0{idx + 1}</p>
                      <p className="text-sm font-semibold text-[#09090B] mt-1">{step.title}</p>
                      <p className="text-xs text-zinc-500 mt-0.5">{step.desc}</p>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 divide-y sm:divide-y-0 sm:divide-x divide-zinc-200 border-b border-zinc-200">
            <div className="p-5">
              <p className="text-xs text-zinc-500">Quantité commandée</p>
              <p className="font-mono tabular-nums text-lg font-bold text-[#09090B] mt-1">
                {record.quantity.toLocaleString('fr-FR')}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-zinc-500">Compteur initial</p>
              <p className="font-mono tabular-nums text-lg font-bold text-[#09090B] mt-1">
                {(record.startCount ?? 0).toLocaleString('fr-FR')}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-zinc-500">Restant à livrer</p>
              <p className="font-mono tabular-nums text-lg font-bold text-[#F97316] mt-1">
                {(record.remains ?? 0).toLocaleString('fr-FR')}
              </p>
            </div>
            <div className="p-5">
              <p className="text-xs text-zinc-500">Montant réglé</p>
              <p className="font-mono tabular-nums text-lg font-bold text-[#09090B] mt-1">
                {formatFcfa(record.amountFcfa)}
              </p>
            </div>
          </div>

          <div className="p-6 bg-zinc-50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="text-xs text-zinc-600">
              <span>
                Paiement :{' '}
                {record.paymentMethod === 'ORANGE_MONEY' ? 'Orange Money' : 'MTN Mobile Money'}
              </span>
              {record.externalOrderId && (
                <>
                  <span className="mx-2" aria-hidden="true">·</span>
                  <span className="font-mono">Réf API #{record.externalOrderId}</span>
                </>
              )}
            </div>

            <a
              href={buildWhatsAppUrl(
                settings.adminWhatsapp,
                `Bonjour CardSocial, je souhaite un suivi pour ma commande ${record.orderNumber} (${record.serviceName}).`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#FACC15] text-[#09090B] text-xs font-semibold hover:bg-yellow-300 transition-colors whitespace-nowrap shrink-0"
            >
              <MessageCircle className="w-4 h-4" />
              Contacter le support WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
};
