'use client';

import Link from 'next/link';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle, ArrowLeft, ArrowRight, Check, ImagePlus, Loader2, MessageCircle, ShieldCheck, X,
} from 'lucide-react';
import { CopyButton } from './CopyButton';
import { PlatformIcon } from './PlatformIcon';
import { TierBadge, cn } from './ui';
import { compressImage } from '@/lib/image';
import { LINK_EXAMPLES, checkTargetLink } from '@/lib/links';
import {
  CATEGORIES, CATEGORY_LABELS, PLATFORMS, PLATFORM_LABELS, buildWhatsAppUrl, calculatePriceFcfa, formatFcfa,
  type PaymentMethod, type Platform, type PublicService, type PublicSettings, type ServiceCategory,
} from '@/types/cardsocial';

interface Props {
  services: PublicService[];
  settings: PublicSettings;
  initialServiceId: string;
  paymentReady: { ORANGE_MONEY: boolean; MTN_MOMO: boolean };
  whatsapp?: string;
}

type Step = 1 | 2 | 3 | 4;

const STEP_LABELS = ['Service', 'Détails', 'Paiement'];
const nf = new Intl.NumberFormat('fr-FR');

function defaultQuantity(s: PublicService): number {
  if (s.minQuantity <= 1000 && s.maxQuantity >= 1000) return 1000;
  return s.minQuantity;
}

function quickQuantities(s: PublicService): number[] {
  const base = [s.minQuantity, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];
  return Array.from(new Set(base.filter((q) => q >= s.minQuantity && q <= s.maxQuantity))).sort((a, b) => a - b).slice(0, 6);
}

export function OrderWizard({ services, settings, initialServiceId, paymentReady, whatsapp }: Props) {
  const initial = services.find((s) => s.id === initialServiceId);
  const availablePlatforms = PLATFORMS.filter((p) => services.some((s) => s.platform === p));

  const [step, setStep] = useState<Step>(1);
  const [platform, setPlatform] = useState<Platform | null>(initial?.platform ?? availablePlatforms[0] ?? null);
  const [category, setCategory] = useState<ServiceCategory | 'ALL'>('ALL');
  const [serviceId, setServiceId] = useState<string>(initial?.id ?? '');
  const [link, setLink] = useState('');
  const [linkTouched, setLinkTouched] = useState(false);
  const [qtyInput, setQtyInput] = useState<string>(initial ? String(defaultQuantity(initial)) : '');
  const [whatsappInput, setWhatsappInput] = useState('');
  const [method, setMethod] = useState<PaymentMethod>(paymentReady.ORANGE_MONEY || !paymentReady.MTN_MOMO ? 'ORANGE_MONEY' : 'MTN_MOMO');
  const [receiptUrl, setReceiptUrl] = useState('');
  const [receiptPreview, setReceiptPreview] = useState('');
  const [uploading, setUploading] = useState(false);
  const [txRef, setTxRef] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [created, setCreated] = useState<{ orderNumber: string; amountFcfa: number } | null>(null);

  const topRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const service = useMemo(() => services.find((s) => s.id === serviceId) ?? null, [services, serviceId]);
  const qty = Number.parseInt(qtyInput, 10);
  const qtyValid = !!service && Number.isInteger(qty) && qty >= service.minQuantity && qty <= service.maxQuantity;
  const amount = service && qtyValid ? calculatePriceFcfa(qty, service.ratePer1000Fcfa) : 0;
  const linkError = service ? checkTargetLink(link, service.platform) : null;
  const waError = whatsappInput && !/^[+0-9 ()-]{6,20}$/.test(whatsappInput.trim()) ? 'Numéro invalide.' : null;

  const categoriesOfPlatform = useMemo(
    () => CATEGORIES.filter((c) => services.some((s) => s.platform === platform && s.category === c)),
    [services, platform],
  );
  const visibleServices = useMemo(
    () =>
      services
        .filter((s) => s.platform === platform && (category === 'ALL' || s.category === category))
        .sort((a, b) => CATEGORIES.indexOf(a.category) - CATEGORIES.indexOf(b.category) || a.ratePer1000Fcfa - b.ratePer1000Fcfa),
    [services, platform, category],
  );

  const merchantNumber = method === 'ORANGE_MONEY' ? settings.omMerchantNumber : settings.momoMerchantNumber;
  const merchantName = method === 'ORANGE_MONEY' ? settings.omMerchantName : settings.momoMerchantName;
  const methodReady = paymentReady[method];
  const anyReady = paymentReady.ORANGE_MONEY || paymentReady.MTN_MOMO;

  useEffect(() => {
    topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, [step]);

  useEffect(
    () => () => {
      if (receiptPreview) URL.revokeObjectURL(receiptPreview);
    },
    [receiptPreview],
  );

  const chooseService = (s: PublicService) => {
    setServiceId(s.id);
    setQtyInput(String(defaultQuantity(s)));
    setLinkTouched(false);
    setError('');
  };

  const canNext1 = !!service;
  const canNext2 = !!service && !linkError && qtyValid && !waError;
  const canSubmit = canNext2 && !!receiptUrl && txRef.trim().length >= 4 && !uploading && methodReady;

  const handleFile = async (file: File | undefined) => {
    if (!file) return;
    setError('');
    if (!file.type.startsWith('image/')) return setError('Importez une capture d’écran (PNG, JPG ou WEBP).');
    if (file.size > 25 * 1024 * 1024) return setError('Le fichier dépasse 25 Mo.');
    setUploading(true);
    setReceiptUrl('');
    try {
      const prepared = await compressImage(file);
      setReceiptPreview(URL.createObjectURL(prepared));
      const form = new FormData();
      form.append('file', prepared);
      const res = await fetch('/api/upload', { method: 'POST', body: form });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || 'Échec de l’envoi de la capture.');
      setReceiptUrl(data.url);
    } catch (err) {
      setReceiptPreview('');
      setError(err instanceof Error ? err.message : 'Échec de l’envoi de la capture.');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const removeReceipt = () => {
    setReceiptUrl('');
    setReceiptPreview('');
  };

  const submit = async () => {
    if (!service || !canSubmit) return;
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: service.id,
          quantity: qty,
          targetLink: link.trim(),
          paymentMethod: method,
          transactionRef: txRef.trim(),
          receiptUrl,
          customerWhatsapp: whatsappInput.trim(),
        }),
      });
      const data = (await res.json()) as { orderNumber?: string; amountFcfa?: number; error?: string };
      if (!res.ok || !data.orderNumber) throw new Error(data.error || 'Impossible d’enregistrer la commande.');
      try {
        const prev = JSON.parse(localStorage.getItem('cardsocial_recent_codes') || '[]') as string[];
        localStorage.setItem(
          'cardsocial_recent_codes',
          JSON.stringify([data.orderNumber, ...prev.filter((c) => c !== data.orderNumber)].slice(0, 6)),
        );
      } catch {
        /* stockage indisponible */
      }
      setCreated({ orderNumber: data.orderNumber, amountFcfa: data.amountFcfa ?? amount });
      setStep(4);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Impossible d’enregistrer la commande.');
    } finally {
      setSubmitting(false);
    }
  };

  const go = (next: Step) => {
    setError('');
    setStep(next);
  };

  // ───────────── Confirmation ─────────────
  if (step === 4 && created) {
    const msg = `Bonjour CardSocial, ma commande ${created.orderNumber} (${formatFcfa(created.amountFcfa)}) est enregistrée.`;
    return (
      <div ref={topRef} className="mx-auto max-w-2xl scroll-mt-24">
        <div className="card overflow-hidden p-8 text-center sm:p-12">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300">
            <Check className="h-8 w-8" />
          </div>
          <h2 className="mt-6 text-3xl font-extrabold text-white">Commande enregistrée</h2>
          <p className="mx-auto mt-3 max-w-md text-zinc-400">
            Nous vérifions votre paiement avant de lancer la livraison. Gardez précieusement votre code de suivi.
          </p>
          <div className="mx-auto mt-8 max-w-sm rounded-2xl border border-brand-500/30 bg-brand-500/10 p-6">
            <p className="text-xs font-semibold uppercase tracking-widest text-brand-300">Code de suivi</p>
            <p className="mt-2 font-mono text-3xl font-bold tracking-wider text-white">{created.orderNumber}</p>
            <div className="mt-4 flex justify-center">
              <CopyButton value={created.orderNumber} label="Copier le code" />
            </div>
          </div>
          <p className="mt-6 text-sm text-zinc-400">
            Montant payé : <span className="font-semibold text-white">{formatFcfa(created.amountFcfa)}</span>
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Link href={`/suivi?code=${created.orderNumber}`} className="btn btn-primary btn-lg">
              Suivre ma commande <ArrowRight className="h-5 w-5" />
            </Link>
            {whatsapp && (
              <a href={buildWhatsAppUrl(whatsapp, msg)} target="_blank" rel="noopener noreferrer" className="btn btn-ghost btn-lg">
                <MessageCircle className="h-5 w-5" /> WhatsApp
              </a>
            )}
          </div>
        </div>
      </div>
    );
  }

  const pill = (active: boolean) =>
    cn(
      'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition cursor-pointer',
      active ? 'border-brand-500/60 bg-brand-500/15 text-white' : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white',
    );

  return (
    <div ref={topRef} className="scroll-mt-24 pb-28 lg:pb-0">
      {/* Progression */}
      <ol className="mb-8 flex items-center gap-2 sm:gap-4" aria-label="Étapes de commande">
        {STEP_LABELS.map((label, i) => {
          const n = (i + 1) as Step;
          const done = step > n;
          const active = step === n;
          return (
            <li key={label} className="flex flex-1 items-center gap-2 sm:gap-4">
              <span
                className={cn(
                  'flex h-9 w-9 shrink-0 items-center justify-center rounded-full border text-sm font-bold transition',
                  done && 'border-brand-500 bg-brand-500 text-ink-950',
                  active && 'border-brand-500 bg-brand-500/15 text-brand-300',
                  !done && !active && 'border-white/10 bg-white/5 text-zinc-500',
                )}
                aria-current={active ? 'step' : undefined}
              >
                {done ? <Check className="h-4 w-4" /> : n}
              </span>
              <span className={cn('hidden text-sm font-semibold sm:block', active ? 'text-white' : 'text-zinc-500')}>{label}</span>
              {i < STEP_LABELS.length - 1 && <span className={cn('h-px flex-1', done ? 'bg-brand-500/60' : 'bg-white/10')} />}
            </li>
          );
        })}
      </ol>

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <div>
          <div className="card p-6 sm:p-8">
            {/* ───── Étape 1 : service ───── */}
            {step === 1 && (
              <div>
                <h2 className="text-2xl font-bold text-white">Que souhaitez-vous booster ?</h2>
                <p className="mt-1 text-sm text-zinc-400">Choisissez la plateforme puis le service.</p>

                <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="Plateforme">
                  {availablePlatforms.map((p) => (
                    <button
                      key={p}
                      type="button"
                      role="tab"
                      aria-selected={platform === p}
                      onClick={() => { setPlatform(p); setCategory('ALL'); }}
                      className={pill(platform === p)}
                    >
                      <PlatformIcon platform={p} className="h-4 w-4" />
                      {PLATFORM_LABELS[p]}
                    </button>
                  ))}
                </div>

                {categoriesOfPlatform.length > 1 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button type="button" onClick={() => setCategory('ALL')} className={pill(category === 'ALL')}>Tout</button>
                    {categoriesOfPlatform.map((c) => (
                      <button key={c} type="button" onClick={() => setCategory(c)} className={pill(category === c)}>
                        {CATEGORY_LABELS[c]}
                      </button>
                    ))}
                  </div>
                )}

                {visibleServices.length === 0 ? (
                  <p className="mt-8 rounded-xl border border-white/10 p-6 text-center text-sm text-zinc-400">
                    Aucun service disponible pour le moment.
                  </p>
                ) : (
                  <div className="mt-6 grid gap-3" role="radiogroup" aria-label="Service">
                    {visibleServices.map((s) => {
                      const selected = s.id === serviceId;
                      return (
                        <button
                          key={s.id}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => chooseService(s)}
                          className={cn(
                            'relative w-full rounded-2xl border p-5 text-left transition cursor-pointer',
                            selected
                              ? 'border-brand-500/70 bg-brand-500/[0.07] shadow-[0_0_0_4px_rgba(255,106,0,0.10)]'
                              : 'border-white/10 bg-ink-900/60 hover:border-white/25',
                          )}
                        >
                          <div className="flex items-start justify-between gap-4">
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-zinc-500">
                                  {CATEGORY_LABELS[s.category]}
                                </span>
                                <TierBadge tier={s.tier} />
                              </div>
                              <p className="mt-2 font-semibold text-white">{s.name}</p>
                              <p className="mt-1 text-[13px] leading-relaxed text-zinc-400">{s.description}</p>
                              <p className="mt-2 text-xs text-zinc-500">Délai estimé : {s.deliveryEstimate}</p>
                            </div>
                            <div className="shrink-0 text-right">
                              <p className="font-display text-xl font-extrabold text-white">{nf.format(s.ratePer1000Fcfa)}</p>
                              <p className="text-[11px] text-zinc-500">FCFA / 1 000</p>
                            </div>
                          </div>
                          {selected && (
                            <span className="absolute -right-2 -top-2 flex h-6 w-6 items-center justify-center rounded-full bg-brand-500 text-ink-950">
                              <Check className="h-3.5 w-3.5" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}

            {/* ───── Étape 2 : détails ───── */}
            {step === 2 && service && (
              <div>
                <h2 className="text-2xl font-bold text-white">Les détails de votre commande</h2>
                <p className="mt-1 text-sm text-zinc-400">{service.name}</p>

                <div className="mt-7">
                  <label htmlFor="link" className="label">
                    Lien {PLATFORM_LABELS[service.platform]} à booster
                  </label>
                  <div className="relative">
                    <PlatformIcon platform={service.platform} className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
                    <input
                      id="link"
                      type="url"
                      inputMode="url"
                      autoComplete="off"
                      value={link}
                      onChange={(e) => setLink(e.target.value)}
                      onBlur={() => setLinkTouched(true)}
                      placeholder={LINK_EXAMPLES[service.platform]}
                      aria-invalid={linkTouched && !!linkError}
                      aria-describedby="link-hint"
                      className={cn('input pl-11', linkTouched && linkError && 'input-error')}
                    />
                  </div>
                  <p id="link-hint" className={cn('hint', linkTouched && linkError && 'text-red-400')}>
                    {linkTouched && linkError ? linkError : 'Le compte ou la publication doit être public. Aucun mot de passe nécessaire.'}
                  </p>
                </div>

                <div className="mt-7">
                  <label htmlFor="qty" className="label">Quantité</label>
                  <input
                    id="qty"
                    type="number"
                    inputMode="numeric"
                    min={service.minQuantity}
                    max={service.maxQuantity}
                    value={qtyInput}
                    onChange={(e) => setQtyInput(e.target.value)}
                    aria-invalid={!!qtyInput && !qtyValid}
                    className={cn('input font-display text-lg font-bold', !!qtyInput && !qtyValid && 'input-error')}
                  />
                  <div className="mt-3 flex flex-wrap gap-2">
                    {quickQuantities(service).map((q) => (
                      <button
                        key={q}
                        type="button"
                        onClick={() => setQtyInput(String(q))}
                        className={cn(
                          'rounded-lg border px-3 py-1.5 text-xs font-semibold transition cursor-pointer',
                          qty === q ? 'border-brand-500/60 bg-brand-500/15 text-white' : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white',
                        )}
                      >
                        {nf.format(q)}
                      </button>
                    ))}
                  </div>
                  <p className={cn('hint', !!qtyInput && !qtyValid && 'text-red-400')}>
                    Entre {nf.format(service.minQuantity)} et {nf.format(service.maxQuantity)}.
                  </p>
                </div>

                <div className="mt-7">
                  <label htmlFor="wa" className="label">
                    WhatsApp <span className="font-normal text-zinc-500">(facultatif)</span>
                  </label>
                  <input
                    id="wa"
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    value={whatsappInput}
                    onChange={(e) => setWhatsappInput(e.target.value)}
                    placeholder="+237 6 XX XX XX XX"
                    className={cn('input', waError && 'input-error')}
                  />
                  <p className={cn('hint', waError && 'text-red-400')}>{waError ?? 'Pour vous contacter en cas de besoin sur votre commande.'}</p>
                </div>
              </div>
            )}

            {/* ───── Étape 3 : paiement ───── */}
            {step === 3 && service && (
              <div>
                <h2 className="text-2xl font-bold text-white">Paiement Mobile Money</h2>
                <p className="mt-1 text-sm text-zinc-400">Envoyez le montant exact, puis justifiez votre paiement.</p>

                {!anyReady && (
                  <div className="mt-6 flex gap-3 rounded-xl border border-amber-400/30 bg-amber-400/10 p-4 text-sm text-amber-200">
                    <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                    <p>Le paiement n’est pas encore ouvert. Revenez dans quelques instants{whatsapp ? ' ou contactez-nous sur WhatsApp' : ''}.</p>
                  </div>
                )}

                <div className="mt-6 grid grid-cols-2 gap-3" role="radiogroup" aria-label="Moyen de paiement">
                  {(
                    [
                      ['ORANGE_MONEY', 'Orange Money', '#FF7900', '#fff', 'OM'],
                      ['MTN_MOMO', 'MTN MoMo', '#FFCC00', '#000', 'MoMo'],
                    ] as const
                  ).map(([id, label, bg, fg, short]) => (
                    <button
                      key={id}
                      type="button"
                      role="radio"
                      aria-checked={method === id}
                      disabled={!paymentReady[id]}
                      onClick={() => setMethod(id)}
                      className={cn(
                        'flex items-center gap-3 rounded-2xl border p-4 text-left transition cursor-pointer disabled:cursor-not-allowed disabled:opacity-40',
                        method === id ? 'border-brand-500/70 bg-brand-500/[0.07]' : 'border-white/10 bg-ink-900/60 hover:border-white/25',
                      )}
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl text-[11px] font-black" style={{ background: bg, color: fg }}>
                        {short}
                      </span>
                      <span className="text-sm font-semibold text-white">{label}</span>
                    </button>
                  ))}
                </div>

                {methodReady && (
                  <div className="mt-6 rounded-2xl border border-white/10 bg-ink-900/70 p-5">
                    <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">1 · Envoyez exactement</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                      <p className="font-display text-3xl font-extrabold text-gradient">{formatFcfa(amount)}</p>
                      <CopyButton value={String(amount)} label="Copier le montant" />
                    </div>
                    <div className="my-5 h-px bg-white/8" />
                    <p className="text-xs font-semibold uppercase tracking-widest text-zinc-500">Au numéro</p>
                    <div className="mt-2 flex flex-wrap items-center justify-between gap-3">
                      <p className="font-mono text-xl font-bold text-white">{merchantNumber}</p>
                      <CopyButton value={merchantNumber.replace(/\s+/g, '')} label="Copier le numéro" />
                    </div>
                    <p className="mt-1 text-sm text-zinc-400">Bénéficiaire : {merchantName}</p>
                  </div>
                )}

                <div className="mt-7">
                  <p className="label">2 · Capture d’écran du paiement</p>
                  <input
                    ref={fileRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    className="sr-only"
                    id="receipt"
                    onChange={(e) => void handleFile(e.target.files?.[0])}
                  />
                  {receiptPreview ? (
                    <div className="relative overflow-hidden rounded-2xl border border-white/10 bg-ink-900">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={receiptPreview} alt="Aperçu de la capture de paiement" className="mx-auto max-h-72 w-auto object-contain" />
                      {uploading && (
                        <div className="absolute inset-0 flex items-center justify-center gap-2 bg-ink-950/70 text-sm font-medium text-white">
                          <Loader2 className="h-5 w-5 animate-spin" /> Envoi en cours…
                        </div>
                      )}
                      {!uploading && receiptUrl && (
                        <div className="absolute left-3 top-3 flex items-center gap-1.5 rounded-full bg-emerald-500/90 px-3 py-1 text-xs font-bold text-white">
                          <Check className="h-3.5 w-3.5" /> Capture envoyée
                        </div>
                      )}
                      <button
                        type="button"
                        onClick={removeReceipt}
                        aria-label="Retirer la capture"
                        className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-black/70 text-white cursor-pointer"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor="receipt"
                      onDragOver={(e) => e.preventDefault()}
                      onDrop={(e) => {
                        e.preventDefault();
                        void handleFile(e.dataTransfer.files?.[0]);
                      }}
                      className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-white/15 bg-ink-900/60 px-6 py-10 text-center transition hover:border-brand-500/50 hover:bg-brand-500/[0.04]"
                    >
                      <ImagePlus className="h-8 w-8 text-brand-400" />
                      <span className="text-sm font-semibold text-white">Touchez pour importer la capture</span>
                      <span className="text-xs text-zinc-500">PNG, JPG ou WEBP — ou glissez-déposez</span>
                    </label>
                  )}
                </div>

                <div className="mt-7">
                  <label htmlFor="ref" className="label">3 · Référence de la transaction (SMS)</label>
                  <input
                    id="ref"
                    value={txRef}
                    onChange={(e) => setTxRef(e.target.value)}
                    autoComplete="off"
                    autoCapitalize="characters"
                    placeholder="Ex. MP240612.1234.A56789"
                    maxLength={60}
                    className="input font-mono"
                  />
                  <p className="hint">Copiez-la depuis le SMS de confirmation. Elle ne peut servir qu’à une seule commande.</p>
                </div>
              </div>
            )}

            {error && (
              <div role="alert" className="mt-6 flex gap-3 rounded-xl border border-red-500/30 bg-red-500/10 p-4 text-sm text-red-200">
                <AlertCircle className="mt-0.5 h-5 w-5 shrink-0" />
                <p>{error}</p>
              </div>
            )}
          </div>

          {/* Barre d'action */}
          <div className="fixed inset-x-0 bottom-0 z-40 border-t border-white/10 bg-ink-950/90 p-3 backdrop-blur-xl lg:static lg:z-auto lg:mt-6 lg:border-0 lg:bg-transparent lg:p-0 lg:backdrop-blur-none">
            <div className="mx-auto flex max-w-7xl items-center gap-3">
              {step > 1 && (
                <button type="button" onClick={() => go((step - 1) as Step)} className="btn btn-ghost" aria-label="Étape précédente">
                  <ArrowLeft className="h-4 w-4" /> <span className="hidden sm:inline">Retour</span>
                </button>
              )}
              <div className="ml-auto flex items-center gap-4">
                {service && qtyValid && step > 1 && (
                  <p className="text-right lg:hidden">
                    <span className="block text-[11px] text-zinc-500">Total</span>
                    <span className="font-display text-lg font-extrabold text-white">{formatFcfa(amount)}</span>
                  </p>
                )}
                {step < 3 ? (
                  <button
                    type="button"
                    disabled={step === 1 ? !canNext1 : !canNext2}
                    onClick={() => {
                      if (step === 2) setLinkTouched(true);
                      if ((step === 1 && canNext1) || (step === 2 && canNext2)) go((step + 1) as Step);
                    }}
                    className="btn btn-primary btn-lg"
                  >
                    Continuer <ArrowRight className="h-5 w-5" />
                  </button>
                ) : (
                  <button type="button" disabled={!canSubmit || submitting} onClick={() => void submit()} className="btn btn-primary btn-lg">
                    {submitting ? (<><Loader2 className="h-5 w-5 animate-spin" /> Envoi…</>) : (<>Confirmer ma commande</>)}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Récapitulatif */}
        <aside className="hidden lg:block" aria-label="Récapitulatif">
          <div className="card sticky top-24 p-6">
            <h3 className="text-sm font-semibold uppercase tracking-widest text-zinc-500">Récapitulatif</h3>
            {service ? (
              <>
                <div className="mt-5 flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/5 text-brand-400">
                    <PlatformIcon platform={service.platform} className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="font-semibold leading-snug text-white">{service.name}</p>
                    <p className="mt-1 text-xs text-zinc-500">{PLATFORM_LABELS[service.platform]} · {service.deliveryEstimate}</p>
                  </div>
                </div>
                <dl className="mt-6 space-y-3 text-sm">
                  <div className="flex justify-between">
                    <dt className="text-zinc-400">Quantité</dt>
                    <dd className="font-semibold text-white">{qtyValid ? nf.format(qty) : '—'}</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt className="text-zinc-400">Tarif / 1 000</dt>
                    <dd className="font-semibold text-white">{formatFcfa(service.ratePer1000Fcfa)}</dd>
                  </div>
                </dl>
                <div className="my-5 h-px bg-white/8" />
                <div className="flex items-end justify-between">
                  <span className="text-sm text-zinc-400">Total à payer</span>
                  <span className="font-display text-3xl font-extrabold text-gradient">{qtyValid ? formatFcfa(amount) : '—'}</span>
                </div>
              </>
            ) : (
              <p className="mt-5 text-sm text-zinc-500">Sélectionnez un service pour voir le détail.</p>
            )}
            <div className="mt-6 flex gap-3 rounded-xl bg-white/[0.03] p-4 text-xs leading-relaxed text-zinc-400">
              <ShieldCheck className="h-5 w-5 shrink-0 text-brand-400" />
              <p>Paiement vérifié avant lancement. Aucun mot de passe demandé.</p>
            </div>
            {whatsapp && (
              <a
                href={buildWhatsAppUrl(whatsapp, 'Bonjour CardSocial, j’ai besoin d’aide pour ma commande.')}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-4 flex items-center justify-center gap-2 text-sm font-medium text-zinc-400 transition hover:text-white"
              >
                <MessageCircle className="h-4 w-4" /> Besoin d’aide ?
              </a>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
