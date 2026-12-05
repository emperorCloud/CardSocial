'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Check,
  Copy,
  ImagePlus,
  Loader2,
  MessageCircle,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  buildWhatsAppUrl,
  calculatePriceFcfa,
  CATEGORIES,
  CATEGORY_LABELS,
  formatFcfa,
  PaymentMethod,
  Platform,
  PLATFORM_LABELS,
  PLATFORMS,
  PublicService,
  PublicSettings,
  ServiceCategory,
  TIER_META,
} from '@/types/cardsocial';
import { PlatformIcon } from './PlatformIcon';
import { compressImage } from '@/lib/image';

interface OrderPageProps {
  services: PublicService[];
  settings: PublicSettings;
  preselectedServiceId?: string;
  onOpenTracking: (orderNumber: string) => void;
}

const PAYMENT_STUDIO_IMAGE = '/images/payment_mobile_money_1795775381991.jpg';
const QUICK_QUANTITIES = [500, 1000, 2500, 5000, 10000];

export const OrderPage: React.FC<OrderPageProps> = ({
  services,
  settings,
  preselectedServiceId = '',
  onOpenTracking,
}) => {
  const [selectedPlatform, setSelectedPlatform] = useState<Platform>('TIKTOK');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ServiceCategory>('ALL');
  const [selectedServiceId, setSelectedServiceId] = useState<string>(preselectedServiceId);
  const [targetLink, setTargetLink] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1000);

  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('ORANGE_MONEY');
  const [customerWhatsapp, setCustomerWhatsapp] = useState<string>('');
  const [transactionRef, setTransactionRef] = useState<string>('');
  const [receiptUrl, setReceiptUrl] = useState<string>('');
  const [receiptPreview, setReceiptPreview] = useState<string>('');
  const [uploadingProof, setUploadingProof] = useState<boolean>(false);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [formError, setFormError] = useState<string>('');
  const [copiedKey, setCopiedKey] = useState<string>('');
  const [paymentImgError, setPaymentImgError] = useState<boolean>(false);

  const [createdOrder, setCreatedOrder] = useState<{
    orderNumber: string;
    amountFcfa: number;
    serviceName: string;
  } | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (preselectedServiceId) {
      const found = services.find((s) => s.id === preselectedServiceId);
      if (found) {
        setSelectedPlatform(found.platform);
        setCategoryFilter('ALL');
        setSelectedServiceId(found.id);
        setQuantity(Math.max(found.minQuantity, Math.min(found.maxQuantity, 1000)));
      }
    }
  }, [preselectedServiceId, services]);

  const filteredServices = useMemo(() => {
    return services.filter((s) => {
      if (!s.isActive || s.platform !== selectedPlatform) return false;
      if (categoryFilter !== 'ALL' && s.category !== categoryFilter) return false;
      return true;
    });
  }, [services, selectedPlatform, categoryFilter]);

  const activeService = useMemo(() => {
    return (
      filteredServices.find((s) => s.id === selectedServiceId) ||
      filteredServices[0] ||
      services.find((s) => s.platform === selectedPlatform) ||
      services[0]
    );
  }, [filteredServices, selectedServiceId, services, selectedPlatform]);

  useEffect(() => {
    if (activeService && activeService.id !== selectedServiceId) {
      setSelectedServiceId(activeService.id);
      setQuantity((prev) =>
        Math.max(activeService.minQuantity, Math.min(activeService.maxQuantity, prev || 1000)),
      );
    }
  }, [activeService, selectedServiceId]);

  const amountFcfa = useMemo(() => {
    if (!activeService) return 0;
    return calculatePriceFcfa(quantity, activeService.ratePer1000Fcfa);
  }, [activeService, quantity]);

  const handleCopy = async (key: string, value: string) => {
    try {
      await navigator.clipboard.writeText(value);
      setCopiedKey(key);
      setTimeout(() => setCopiedKey(''), 2000);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setFormError('');
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setFormError('Format invalide. Importez une capture PNG, JPG ou WEBP.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      setFormError('Le fichier dépasse 25 Mo.');
      return;
    }

    setReceiptPreview(URL.createObjectURL(file));
    setUploadingProof(true);
    try {
      const prepared = await compressImage(file);
      const formData = new FormData();
      formData.append('file', prepared);
      const res = await fetch('/api/upload', { method: 'POST', body: formData });
      const data = (await res.json()) as { url?: string; error?: string };
      if (!res.ok || !data.url) {
        throw new Error(data.error || 'Échec du téléversement.');
      }
      setReceiptUrl(data.url);
    } catch (err: unknown) {
      setReceiptUrl('');
      setReceiptPreview('');
      setFormError(err instanceof Error ? err.message : 'Erreur lors du téléversement.');
    } finally {
      setUploadingProof(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!activeService) {
      setFormError('Sélectionnez un service valide.');
      return;
    }
    if (!/^https?:\/\/.+/i.test(targetLink.trim())) {
      setFormError('Entrez un lien cible valide commençant par https://');
      return;
    }
    if (quantity < activeService.minQuantity || quantity > activeService.maxQuantity) {
      setFormError(
        `La quantité doit être comprise entre ${activeService.minQuantity.toLocaleString('fr-FR')} et ${activeService.maxQuantity.toLocaleString('fr-FR')}.`,
      );
      return;
    }
    if (transactionRef.trim().length < 4) {
      setFormError('Indiquez la référence SMS complète de votre transaction.');
      return;
    }
    if (!receiptUrl) {
      setFormError('Veuillez importer la capture d’écran de votre paiement.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          serviceId: activeService.id,
          targetLink: targetLink.trim(),
          quantity,
          paymentMethod,
          transactionRef: transactionRef.trim(),
          receiptUrl,
          customerWhatsapp: customerWhatsapp.trim() || undefined,
        }),
      });
      const data = (await res.json()) as {
        orderNumber?: string;
        amountFcfa?: number;
        error?: string;
      };
      if (!res.ok || !data.orderNumber) {
        throw new Error(data.error || 'Impossible d’enregistrer la commande.');
      }

      try {
        const prev = JSON.parse(localStorage.getItem('cardsocial_recent_codes') || '[]') as string[];
        const next = [data.orderNumber, ...prev.filter((c) => c !== data.orderNumber)].slice(0, 6);
        localStorage.setItem('cardsocial_recent_codes', JSON.stringify(next));
      } catch {
        // Ignore storage error
      }

      setCreatedOrder({
        orderNumber: data.orderNumber,
        amountFcfa: data.amountFcfa ?? amountFcfa,
        serviceName: activeService.name,
      });
      setTargetLink('');
      setTransactionRef('');
      setReceiptUrl('');
      setReceiptPreview('');
    } catch (err: unknown) {
      setFormError(err instanceof Error ? err.message : 'Erreur lors de la validation.');
    } finally {
      setSubmitting(false);
    }
  };

  const merchantNumber =
    paymentMethod === 'ORANGE_MONEY'
      ? settings.omMerchantNumber
      : settings.momoMerchantNumber;
  const merchantName =
    paymentMethod === 'ORANGE_MONEY'
      ? settings.omMerchantName
      : settings.momoMerchantName;

  if (createdOrder) {
    return (
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="bg-white border border-zinc-200 rounded-xl p-8 sm:p-10">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#F97316] mb-3">
            <Check className="w-4 h-4" />
            <span>Commande enregistrée</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#09090B]">
            Votre code de suivi : {createdOrder.orderNumber}
          </h1>
          <p className="text-sm text-zinc-600 mt-2 leading-relaxed">
            Service : <strong className="text-[#09090B]">{createdOrder.serviceName}</strong> · Montant :{' '}
            <strong className="font-mono text-[#09090B]">{formatFcfa(createdOrder.amountFcfa)}</strong>. Notre administrateur vérifie votre référence SMS et déclenche la livraison API immédiatement.
          </p>

          <div className="my-6 bg-[#09090B] text-white rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <p className="text-xs text-zinc-400">Numéro de commande à conserver</p>
              <p className="font-mono tabular-nums text-2xl font-bold text-[#FACC15] mt-1">
                {createdOrder.orderNumber}
              </p>
            </div>
            <button
              type="button"
              onClick={() => handleCopy('order-num', createdOrder.orderNumber)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-white/10 hover:bg-white/20 text-white text-xs font-semibold cursor-pointer"
            >
              {copiedKey === 'order-num' ? (
                <>
                  <Check className="w-4 h-4 text-[#FACC15]" />
                  Copié
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  Copier
                </>
              )}
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onOpenTracking(createdOrder.orderNumber)}
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#F97316] text-white text-sm font-semibold hover:bg-orange-600 cursor-pointer"
            >
              Suivre ma commande
              <ArrowRight className="w-4 h-4" />
            </button>
            <a
              href={buildWhatsAppUrl(
                settings.adminWhatsapp,
                `Bonjour CardSocial, je viens de passer la commande ${createdOrder.orderNumber} (${formatFcfa(createdOrder.amountFcfa)}). Merci de vérifier mon reçu.`,
              )}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#FACC15] text-[#09090B] text-sm font-semibold hover:bg-yellow-300"
            >
              <MessageCircle className="w-4 h-4" />
              Alerter l’admin sur WhatsApp
            </a>
            <button
              type="button"
              onClick={() => setCreatedOrder(null)}
              className="px-4 py-3 text-sm font-medium text-zinc-600 hover:text-[#09090B] cursor-pointer"
            >
              Passer une autre commande
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-zinc-50/70 min-h-screen py-10 sm:py-14">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#F97316] mb-1.5">
              Commande en 3 étapes
            </p>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#09090B]">
              Configurer & régler votre boost
            </h1>
            <p className="text-sm text-zinc-600 mt-1.5">
              Sélectionnez le service, indiquez la quantité et envoyez votre preuve Mobile Money.
            </p>
          </div>
          <div className="inline-flex items-center gap-2 text-xs text-zinc-600">
            <ShieldCheck className="w-4 h-4 text-[#F97316]" />
            <span>Aucun mot de passe de compte requis</span>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="grid lg:grid-cols-12 gap-8 items-start">
          {/* LEFT COLUMN: STEP 1 & STEP 2 */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1 Card */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 space-y-6">
              <div className="flex items-center justify-between border-b border-zinc-100 pb-4">
                <h2 className="font-display text-lg font-bold text-[#09090B]">
                  01. Réseau social & choix de la gamme
                </h2>
                <span className="text-xs text-zinc-500">Tarifs définis en FCFA</span>
              </div>

              {/* Platform Switcher */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 p-1.5 bg-zinc-100 rounded-xl">
                {PLATFORMS.map((p) => {
                  const active = selectedPlatform === p;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setSelectedPlatform(p)}
                      className={`flex items-center justify-center gap-2 px-3 py-2.5 rounded-lg text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        active
                          ? 'bg-[#09090B] text-white'
                          : 'text-zinc-600 hover:text-[#09090B]'
                      }`}
                    >
                      <PlatformIcon platform={p} className="w-4 h-4" />
                      <span>{PLATFORM_LABELS[p]}</span>
                    </button>
                  );
                })}
              </div>

              {/* Category Filter */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setCategoryFilter('ALL')}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                    categoryFilter === 'ALL'
                      ? 'bg-[#F97316] text-white'
                      : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                  }`}
                >
                  Toutes catégories
                </button>
                {CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategoryFilter(cat)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                      categoryFilter === cat
                        ? 'bg-[#F97316] text-white'
                        : 'bg-zinc-100 text-zinc-700 hover:bg-zinc-200'
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>

              {/* Selectable Service Cards */}
              <div className="space-y-3">
                {filteredServices.length === 0 ? (
                  <p className="text-sm text-zinc-500 py-4">
                    Aucun service actif pour cette catégorie sur {PLATFORM_LABELS[selectedPlatform]}.
                  </p>
                ) : (
                  filteredServices.map((svc) => {
                    const selected = activeService?.id === svc.id;
                    const tierInfo = TIER_META[svc.tier];
                    return (
                      <button
                        key={svc.id}
                        type="button"
                        onClick={() => {
                          setSelectedServiceId(svc.id);
                          setQuantity(
                            Math.max(svc.minQuantity, Math.min(svc.maxQuantity, quantity)),
                          );
                        }}
                        className={`w-full text-left p-4 rounded-xl border transition-all cursor-pointer ${
                          selected
                            ? 'border-[#F97316] bg-orange-50/40 ring-2 ring-[#F97316]/15'
                            : 'border-zinc-200 bg-white hover:border-zinc-300'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0">
                            <p className="font-semibold text-sm sm:text-base text-[#09090B]">
                              {svc.name}
                            </p>
                            <p className="text-xs text-zinc-500 mt-0.5">
                              {tierInfo.label} · {tierInfo.badge} · Délai : {svc.deliveryEstimate}
                            </p>
                          </div>
                          <div className="text-right shrink-0">
                            <p className="font-mono tabular-nums text-sm sm:text-base font-bold text-[#09090B]">
                              {formatFcfa(svc.ratePer1000Fcfa)}
                            </p>
                            <p className="text-[11px] text-zinc-500">pour 1 000</p>
                          </div>
                        </div>
                        <p className="text-xs text-zinc-600 mt-2">{svc.description}</p>
                      </button>
                    );
                  })
                )}
              </div>

              {activeService?.tier === 'ECONOMIQUE' && (
                <div className="p-3.5 rounded-lg bg-yellow-50 border border-[#FACC15] flex items-start gap-2.5 text-xs text-[#09090B]">
                  <AlertTriangle className="w-4 h-4 text-[#F97316] shrink-0 mt-0.5" />
                  <span>
                    <strong>Information Gamme Économique :</strong> ce tarif réduit n’inclut pas de garantie de remplacement en cas de baisse ultérieure. Pour une stabilité maximale sur 30 jours, privilégiez la Gamme Standard.
                  </span>
                </div>
              )}
            </div>

            {/* Step 2 Card */}
            <div className="bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 space-y-5">
              <h2 className="font-display text-lg font-bold text-[#09090B] border-b border-zinc-100 pb-4">
                02. Lien cible & quantité souhaitée
              </h2>

              <div>
                <label htmlFor="target-link" className="block text-sm font-semibold text-[#09090B] mb-1.5">
                  Lien de la page, vidéo ou publication
                </label>
                <input
                  id="target-link"
                  type="url"
                  required
                  value={targetLink}
                  onChange={(e) => setTargetLink(e.target.value)}
                  placeholder={`https://www.${selectedPlatform.toLowerCase()}.com/...`}
                  className="w-full px-4 py-3 rounded-lg border border-zinc-300 bg-white text-sm text-[#09090B] focus:outline-none focus:border-[#F97316] focus:ring-2 focus:ring-[#F97316]/20"
                />
              </div>

              {activeService && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <label htmlFor="qty-input" className="text-sm font-semibold text-[#09090B]">
                      Quantité
                    </label>
                    <span className="font-mono tabular-nums text-xs text-zinc-500">
                      Min {activeService.minQuantity.toLocaleString('fr-FR')} · Max{' '}
                      {activeService.maxQuantity.toLocaleString('fr-FR')}
                    </span>
                  </div>

                  {/* Quick Presets */}
                  <div className="flex flex-wrap gap-2">
                    {QUICK_QUANTITIES.filter(
                      (q) => q >= activeService.minQuantity && q <= activeService.maxQuantity,
                    ).map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setQuantity(preset)}
                        className={`px-3 py-1.5 rounded-lg font-mono tabular-nums text-xs font-semibold border cursor-pointer transition-colors ${
                          quantity === preset
                            ? 'bg-[#09090B] text-white border-[#09090B]'
                            : 'bg-white text-[#09090B] border-zinc-200 hover:border-zinc-400'
                        }`}
                      >
                        {preset.toLocaleString('fr-FR')}
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-4">
                    <input
                      type="range"
                      min={activeService.minQuantity}
                      max={Math.min(activeService.maxQuantity, 100000)}
                      step={50}
                      value={Math.min(quantity, 100000)}
                      onChange={(e) => setQuantity(Number(e.target.value))}
                      className="flex-1 accent-[#F97316] cursor-pointer"
                    />
                    <input
                      id="qty-input"
                      type="number"
                      min={activeService.minQuantity}
                      max={activeService.maxQuantity}
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, Number(e.target.value) || 0))}
                      className="w-36 px-3.5 py-2.5 rounded-lg border border-zinc-300 font-mono tabular-nums text-sm font-bold text-right focus:outline-none focus:border-[#F97316]"
                    />
                  </div>
                </div>
              )}

              {/* Live Price Summary */}
              <div className="bg-[#09090B] text-white rounded-xl p-5 flex items-center justify-between gap-4">
                <div>
                  <p className="text-xs text-zinc-400">Montant total calculé</p>
                  <p className="font-mono tabular-nums text-xs text-zinc-300 mt-1">
                    {activeService
                      ? `${quantity.toLocaleString('fr-FR')} unités × ${formatFcfa(activeService.ratePer1000Fcfa)} / 1 000`
                      : ''}
                  </p>
                </div>
                <p className="font-mono tabular-nums text-2xl sm:text-3xl font-bold text-[#FACC15]">
                  {formatFcfa(amountFcfa)}
                </p>
              </div>
            </div>
          </div>

          {/* RIGHT COLUMN: STEP 3 PAYMENT & PROOF */}
          <div className="lg:col-span-5 bg-white border border-zinc-200 rounded-xl p-6 sm:p-8 space-y-5 lg:sticky lg:top-24">
            <h2 className="font-display text-lg font-bold text-[#09090B] border-b border-zinc-100 pb-4">
              03. Paiement Mobile Money & reçu
            </h2>

            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPaymentMethod('ORANGE_MONEY')}
                className={`py-3 px-4 rounded-lg border text-sm font-semibold transition-all cursor-pointer ${
                  paymentMethod === 'ORANGE_MONEY'
                    ? 'bg-[#F97316] text-white border-[#F97316]'
                    : 'bg-white text-[#09090B] border-zinc-200 hover:border-zinc-300'
                }`}
              >
                Orange Money
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('MTN_MOMO')}
                className={`py-3 px-4 rounded-lg border text-sm font-semibold transition-all cursor-pointer ${
                  paymentMethod === 'MTN_MOMO'
                    ? 'bg-[#FACC15] text-[#09090B] border-[#FACC15]'
                    : 'bg-white text-[#09090B] border-zinc-200 hover:border-zinc-300'
                }`}
              >
                MTN Mobile Money
              </button>
            </div>

            {/* Merchant Box */}
            <div className="rounded-xl border border-zinc-200 overflow-hidden bg-zinc-50">
              <div className="p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-medium text-zinc-500">
                    Transférez exactement <strong className="text-[#09090B]">{formatFcfa(amountFcfa)}</strong> vers :
                  </p>
                  <p className="font-mono tabular-nums text-lg font-bold text-[#09090B] mt-1 truncate">
                    {merchantNumber}
                  </p>
                  <p className="text-xs text-zinc-600 truncate">{merchantName}</p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy('merchant', merchantNumber)}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-zinc-300 bg-white text-xs font-semibold text-[#09090B] hover:bg-zinc-100 cursor-pointer shrink-0"
                >
                  {copiedKey === 'merchant' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#F97316]" />
                      Copié
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copier
                    </>
                  )}
                </button>
              </div>
              {!paymentImgError && (
                <div className="h-20 w-full border-t border-zinc-200 overflow-hidden">
                  <img
                    src={PAYMENT_STUDIO_IMAGE}
                    alt="Paiement Mobile Money Orange Money et MTN MoMo"
                    referrerPolicy="no-referrer"
                    onError={() => setPaymentImgError(true)}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}
            </div>

            <div>
              <label htmlFor="tx-ref" className="block text-xs font-semibold text-[#09090B] mb-1.5">
                ID de transaction / Référence SMS (obligatoire)
              </label>
              <input
                id="tx-ref"
                type="text"
                required
                value={transactionRef}
                onChange={(e) => setTransactionRef(e.target.value)}
                placeholder="Ex : MP261127.1422.A94821"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 font-mono text-sm focus:outline-none focus:border-[#F97316]"
              />
            </div>

            <div>
              <label htmlFor="wa-num" className="block text-xs font-semibold text-[#09090B] mb-1.5">
                Votre numéro WhatsApp (pour notification à la fin)
              </label>
              <input
                id="wa-num"
                type="tel"
                value={customerWhatsapp}
                onChange={(e) => setCustomerWhatsapp(e.target.value)}
                placeholder="+237 699 12 34 56"
                className="w-full px-3.5 py-2.5 rounded-lg border border-zinc-300 font-mono text-sm focus:outline-none focus:border-[#F97316]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#09090B] mb-1.5">
                Capture d’écran du reçu de transfert
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                onChange={(e) => void handleFileChange(e.target.files?.[0])}
                className="hidden"
              />
              <div
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  void handleFileChange(e.dataTransfer.files?.[0]);
                }}
                className="border border-dashed border-zinc-300 rounded-xl p-4 text-center cursor-pointer hover:border-[#F97316] hover:bg-orange-50/30 transition-colors"
              >
                {uploadingProof ? (
                  <div className="py-3 flex flex-col items-center gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-[#F97316]" />
                    <span className="text-xs text-zinc-600">Envoi de la capture...</span>
                  </div>
                ) : receiptPreview ? (
                  <div className="flex items-center gap-3 text-left">
                    <img
                      src={receiptPreview}
                      alt="Aperçu du reçu"
                      className="w-14 h-14 rounded-lg object-cover border border-zinc-200 shrink-0"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-[#09090B]">Reçu prêt</p>
                      <p className="text-xs text-[#F97316]">Cliquer pour modifier</p>
                    </div>
                    <Check className="w-5 h-5 text-emerald-600 shrink-0" />
                  </div>
                ) : (
                  <div className="py-2 flex flex-col items-center gap-1">
                    <ImagePlus className="w-6 h-6 text-zinc-400" />
                    <p className="text-xs font-semibold text-[#09090B]">
                      Téléverser la capture d’écran SMS / reçu
                    </p>
                    <p className="text-[11px] text-zinc-500">PNG, JPG ou WEBP · max 5 Mo</p>
                  </div>
                )}
              </div>
            </div>

            {formError && (
              <div role="alert" className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs font-medium text-red-700">
                {formError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting || uploadingProof}
              className="w-full py-3.5 px-5 rounded-lg bg-[#F97316] text-white text-sm font-semibold hover:bg-orange-600 disabled:opacity-50 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Validation en cours...
                </>
              ) : (
                <>
                  <Upload className="w-4 h-4" />
                  Confirmer ma commande · {formatFcfa(amountFcfa)}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
