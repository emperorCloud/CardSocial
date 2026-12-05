'use client';

import React, { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from 'lucide-react';
import {
  formatFcfa,
  PLATFORM_LABELS,
  PublicService,
  ServiceTier,
  TIER_META,
} from '@/types/cardsocial';
import { PlatformIcon } from './PlatformIcon';
import { AppRoute } from './Navbar';

interface HomePageProps {
  services: PublicService[];
  onNavigate: (route: AppRoute) => void;
  onSelectService: (serviceId: string) => void;
}

const HERO_CREATOR_IMAGE = '/images/hero_cardsocial_creator_1795775381469.jpg';

export const HomePage: React.FC<HomePageProps> = ({
  services,
  onNavigate,
  onSelectService,
}) => {
  const [heroImgError, setHeroImgError] = useState(false);

  const featuredServices = services.slice(0, 3);

  return (
    <div className="bg-white text-[#09090B]">
      {/* Explicit High-Conversion Split Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          {/* Left Hero Value Proposition */}
          <div className="lg:col-span-7 flex flex-col justify-between">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#F97316] mb-4">
                Boost réseaux sociaux en FCFA · Orange Money & MTN Mobile Money
              </p>

              <h1
                className="font-display font-extrabold tracking-tight text-[#09090B] leading-[1.06] mb-5"
                style={{ fontSize: 'clamp(2.2rem, 3.8vw, 3.5rem)', textWrap: 'balance' }}
              >
                Achetez des abonnés, vues et likes en FCFA — livrés après paiement Mobile Money.
              </h1>

              <p className="text-base sm:text-lg text-zinc-600 leading-relaxed max-w-2xl mb-7">
                Développez vos comptes <strong className="text-[#09090B]">TikTok, Instagram, Facebook et YouTube</strong> sans carte bancaire internationale. Choisissez votre gamme selon votre objectif, réglez par transfert direct Orange Money ou MTN MoMo et suivez votre livraison en temps réel.
              </p>

              {/* 3 Concrete Mechanism Steps */}
              <div className="grid sm:grid-cols-3 gap-3 mb-8">
                <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/70">
                  <p className="font-mono text-xs font-bold text-[#F97316]">01. Choix précis</p>
                  <p className="text-sm font-semibold text-[#09090B] mt-1">
                    3 gammes claires
                  </p>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Éco, Standard garantie 30j ou Premium Drip-feed.
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/70">
                  <p className="font-mono text-xs font-bold text-[#F97316]">02. Paiement local</p>
                  <p className="text-sm font-semibold text-[#09090B] mt-1">
                    OM & MTN MoMo
                  </p>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Transfert direct + référence SMS et capture d’écran.
                  </p>
                </div>
                <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/70">
                  <p className="font-mono text-xs font-bold text-[#F97316]">03. Suivi live</p>
                  <p className="text-sm font-semibold text-[#09090B] mt-1">
                    Code CS-XXXXXXXX
                  </p>
                  <p className="text-xs text-zinc-600 mt-0.5">
                    Validation rapide et lancement API automatisé.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4">
                <button
                  type="button"
                  onClick={() => onNavigate('order')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded-lg bg-[#F97316] text-white text-sm font-semibold hover:bg-orange-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Commander un boost maintenant
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('pricing')}
                  className="inline-flex items-center gap-2 px-5 py-3.5 rounded-lg border border-zinc-300 bg-white text-[#09090B] text-sm font-semibold hover:bg-zinc-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  Comparer les tarifs FCFA
                </button>
              </div>
            </div>
          </div>

          {/* Right Hero Visual + Live Rate Preview */}
          <div className="lg:col-span-5 flex flex-col rounded-xl overflow-hidden border border-zinc-200 bg-[#09090B]">
            <div className="relative h-64 lg:flex-1 min-h-[240px] overflow-hidden">
              {!heroImgError ? (
                <img
                  src={HERO_CREATOR_IMAGE}
                  alt="Créateur de contenu africain filmant avec smartphone en studio"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-zinc-900 text-white">
                  <Sparkles className="w-10 h-10 text-[#FACC15] mb-3" />
                  <p className="font-display font-bold text-lg">CardSocial</p>
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#09090B] to-transparent" />
            </div>

            {/* Live Sample Rates Dock */}
            <div className="p-5 sm:p-6 bg-[#09090B] text-white border-t border-zinc-800 space-y-3">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-[#FACC15]">Aperçu des tarifs en direct (FCFA / 1 000)</span>
                <button
                  type="button"
                  onClick={() => onNavigate('pricing')}
                  className="text-zinc-300 hover:text-white underline underline-offset-2 cursor-pointer"
                >
                  Tout voir
                </button>
              </div>

              <div className="divide-y divide-zinc-800">
                {featuredServices.map((svc) => (
                  <button
                    key={svc.id}
                    type="button"
                    onClick={() => onSelectService(svc.id)}
                    className="w-full py-2.5 flex items-center justify-between gap-3 text-left hover:bg-white/5 px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <PlatformIcon platform={svc.platform} className="w-4 h-4 text-[#F97316] shrink-0" />
                      <div className="min-w-0">
                        <p className="text-xs sm:text-sm font-semibold text-white truncate">
                          {svc.name}
                        </p>
                        <p className="text-[11px] text-zinc-400">
                          {PLATFORM_LABELS[svc.platform]} · {TIER_META[svc.tier].label}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono tabular-nums text-sm font-bold text-[#FACC15] whitespace-nowrap shrink-0">
                      {formatFcfa(svc.ratePer1000Fcfa)}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Full-Width 4-Column Performance Strip */}
        <div className="mt-10 grid grid-cols-2 lg:grid-cols-4 border border-zinc-200 rounded-xl divide-y lg:divide-y-0 lg:divide-x divide-zinc-200 bg-white">
          <div className="p-5 sm:p-6">
            <p className="text-xs text-zinc-500 mb-1">Délai de validation</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#09090B]">~ 4 min</p>
            <p className="text-xs text-zinc-500 mt-1">Contrôle SMS anti-doublon</p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-xs text-zinc-500 mb-1">Gammes disponibles</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#09090B]">3 niveaux</p>
            <p className="text-xs text-zinc-500 mt-1">Éco · Standard 30j · Premium</p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-xs text-zinc-500 mb-1">Catalogue actif</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#F97316]">
              {services.length} services
            </p>
            <p className="text-xs text-zinc-500 mt-1">Tarifs administrés en FCFA</p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-xs text-zinc-500 mb-1">Paiement Mobile Money</p>
            <p className="font-mono tabular-nums text-2xl font-bold text-[#09090B]">OM & MoMo</p>
            <p className="text-xs text-zinc-500 mt-1">Zéro carte bancaire requise</p>
          </div>
        </div>
      </section>

      {/* Quality-Price Tiers Section */}
      <section className="border-t border-zinc-200 bg-zinc-50/70 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <p className="text-xs font-bold uppercase tracking-wider text-[#F97316] mb-2">
                Transparence qualité-prix
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#09090B]">
                Choisissez la gamme adaptée à votre objectif
              </h2>
              <p className="text-sm text-zinc-600 mt-1.5 max-w-2xl">
                Chaque réseau social propose plusieurs niveaux de qualité. Nous affichons clairement les garanties pour éviter toute mauvaise surprise.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('order')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-[#F97316] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Passer commande
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          <div className="grid md:grid-cols-3 gap-6">
            {(['ECONOMIQUE', 'STANDARD', 'PREMIUM'] as ServiceTier[]).map((tierKey, idx) => {
              const meta = TIER_META[tierKey];
              const isStandard = tierKey === 'STANDARD';
              const isPremium = tierKey === 'PREMIUM';
              return (
                <div
                  key={tierKey}
                  className={`rounded-xl p-6 sm:p-7 flex flex-col justify-between border ${
                    isStandard
                      ? 'bg-[#09090B] text-white border-[#09090B]'
                      : 'bg-white text-[#09090B] border-zinc-200'
                  }`}
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-4">
                      <span
                        className={`font-mono text-xs font-bold ${
                          isStandard ? 'text-[#FACC15]' : 'text-[#F97316]'
                        }`}
                      >
                        0{idx + 1}. {meta.label}
                      </span>
                      <span
                        className={`text-xs font-medium ${
                          isStandard ? 'text-zinc-300' : 'text-zinc-500'
                        }`}
                      >
                        {meta.badge}
                      </span>
                    </div>

                    <h3 className="font-display text-xl font-bold mb-3">
                      {tierKey === 'ECONOMIQUE'
                        ? 'Petit budget & volume rapide'
                        : tierKey === 'STANDARD'
                          ? 'Compromis idéal · Refill 30 jours'
                          : 'Entreprises & pages pros'}
                    </h3>

                    <p
                      className={`text-sm leading-relaxed mb-6 ${
                        isStandard ? 'text-zinc-300' : 'text-zinc-600'
                      }`}
                    >
                      {meta.summary}
                    </p>
                  </div>

                  <div
                    className={`pt-4 border-t flex items-center justify-between ${
                      isStandard ? 'border-zinc-800' : 'border-zinc-200'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                      {isStandard ? (
                        <ShieldCheck className="w-4 h-4 text-[#FACC15]" />
                      ) : isPremium ? (
                        <TrendingUp className="w-4 h-4 text-[#F97316]" />
                      ) : (
                        <CheckCircle2 className="w-4 h-4 text-zinc-500" />
                      )}
                      {isStandard
                        ? 'Recommandé'
                        : isPremium
                          ? 'Livraison Drip-feed'
                          : 'Sans garantie'}
                    </span>

                    <button
                      type="button"
                      onClick={() => onNavigate('pricing')}
                      className={`text-xs font-semibold underline underline-offset-4 cursor-pointer ${
                        isStandard
                          ? 'text-[#FACC15] hover:text-yellow-300'
                          : 'text-[#09090B] hover:text-[#F97316]'
                      }`}
                    >
                      Voir les offres
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>
    </div>
  );
};
