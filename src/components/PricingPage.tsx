'use client';

import React, { useMemo, useState } from 'react';
import { ExternalLink, Search } from 'lucide-react';
import {
  CATEGORIES,
  CATEGORY_LABELS,
  formatFcfa,
  Platform,
  PLATFORM_LABELS,
  PLATFORMS,
  PublicService,
  ServiceCategory,
  ServiceTier,
  TIER_META,
} from '@/types/cardsocial';
import { PlatformIcon } from './PlatformIcon';

interface PricingPageProps {
  services: PublicService[];
  onSelectService: (serviceId: string) => void;
}

export const PricingPage: React.FC<PricingPageProps> = ({ services, onSelectService }) => {
  const [platformFilter, setPlatformFilter] = useState<'ALL' | Platform>('ALL');
  const [categoryFilter, setCategoryFilter] = useState<'ALL' | ServiceCategory>('ALL');
  const [tierFilter, setTierFilter] = useState<'ALL' | ServiceTier>('ALL');
  const [search, setSearch] = useState('');

  const filtered = useMemo(() => {
    return services.filter((s) => {
      if (!s.isActive) return false;
      if (platformFilter !== 'ALL' && s.platform !== platformFilter) return false;
      if (categoryFilter !== 'ALL' && s.category !== categoryFilter) return false;
      if (tierFilter !== 'ALL' && s.tier !== tierFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          s.name.toLowerCase().includes(q) ||
          s.description.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [services, platformFilter, categoryFilter, tierFilter, search]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-14">
      <div className="mb-8">
        <p className="text-xs font-bold uppercase tracking-wider text-[#F97316] mb-2">
          Grille tarifaire en direct
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#09090B]">
          Tarifs par réseau & par gamme (FCFA / 1 000)
        </h1>
        <p className="text-sm sm:text-base text-zinc-600 mt-2 max-w-2xl">
          Les tarifs ci-dessous sont mis à jour instantanément depuis le tableau de bord administrateur. Cliquez sur un service pour pré-remplir votre commande.
        </p>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-zinc-50 border border-zinc-200 rounded-xl p-4 mb-6 space-y-3">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setPlatformFilter('ALL')}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                platformFilter === 'ALL'
                  ? 'bg-[#09090B] text-white'
                  : 'bg-white border border-zinc-200 text-zinc-700'
              }`}
            >
              Tous réseaux
            </button>
            {PLATFORMS.map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setPlatformFilter(p)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer ${
                  platformFilter === p
                    ? 'bg-[#09090B] text-white'
                    : 'bg-white border border-zinc-200 text-zinc-700'
                }`}
              >
                <PlatformIcon platform={p} className="w-3.5 h-3.5" />
                {PLATFORM_LABELS[p]}
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Rechercher un service..."
              className="w-full pl-9 pr-3 py-2 rounded-lg border border-zinc-200 bg-white text-sm focus:outline-none focus:border-[#F97316]"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-zinc-200">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-zinc-500 mr-1">Catégorie :</span>
            <button
              type="button"
              onClick={() => setCategoryFilter('ALL')}
              className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                categoryFilter === 'ALL'
                  ? 'bg-[#F97316] text-white'
                  : 'text-zinc-600 hover:text-[#09090B]'
              }`}
            >
              Toutes
            </button>
            {CATEGORIES.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCategoryFilter(c)}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                  categoryFilter === c
                    ? 'bg-[#F97316] text-white'
                    : 'text-zinc-600 hover:text-[#09090B]'
                }`}
              >
                {CATEGORY_LABELS[c]}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-xs font-semibold text-zinc-500 mr-1">Gamme :</span>
            <button
              type="button"
              onClick={() => setTierFilter('ALL')}
              className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                tierFilter === 'ALL'
                  ? 'bg-[#09090B] text-white'
                  : 'text-zinc-600 hover:text-[#09090B]'
              }`}
            >
              Toutes
            </button>
            {(['ECONOMIQUE', 'STANDARD', 'PREMIUM'] as ServiceTier[]).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setTierFilter(t)}
                className={`px-2.5 py-1 rounded text-xs font-semibold cursor-pointer ${
                  tierFilter === t
                    ? 'bg-[#09090B] text-white'
                    : 'text-zinc-600 hover:text-[#09090B]'
                }`}
              >
                {TIER_META[t].label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Pricing Table */}
      <div className="border border-zinc-200 rounded-xl overflow-hidden bg-white">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-zinc-200 bg-zinc-50 text-xs font-semibold text-zinc-600">
                <th className="py-3.5 px-5">Service & Description</th>
                <th className="py-3.5 px-5">Gamme</th>
                <th className="py-3.5 px-5 text-right">Prix / 1 000</th>
                <th className="py-3.5 px-5 text-right">Min – Max</th>
                <th className="py-3.5 px-5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-200 text-sm">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-zinc-500">
                    Aucun service actif pour ces critères.
                  </td>
                </tr>
              ) : (
                filtered.map((svc) => (
                  <tr key={svc.id} className="hover:bg-zinc-50/80 transition-colors">
                    <td className="py-4 px-5">
                      <div className="flex items-start gap-3">
                        <span className="mt-0.5 p-2 rounded-lg bg-zinc-100 text-[#09090B] shrink-0">
                          <PlatformIcon platform={svc.platform} className="w-4 h-4" />
                        </span>
                        <div>
                          <p className="font-semibold text-[#09090B]">{svc.name}</p>
                          <p className="text-xs text-zinc-500 mt-0.5">
                            {PLATFORM_LABELS[svc.platform]} · {CATEGORY_LABELS[svc.category]} · {svc.description}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-4 px-5 whitespace-nowrap">
                      <p className="text-xs font-semibold text-[#09090B]">
                        {TIER_META[svc.tier].label}
                      </p>
                      <p className="text-[11px] text-zinc-500">{TIER_META[svc.tier].badge}</p>
                    </td>
                    <td className="py-4 px-5 text-right font-mono tabular-nums font-bold text-[#09090B] whitespace-nowrap">
                      {formatFcfa(svc.ratePer1000Fcfa)}
                    </td>
                    <td className="py-4 px-5 text-right font-mono tabular-nums text-xs text-zinc-600 whitespace-nowrap">
                      {svc.minQuantity.toLocaleString('fr-FR')} – {svc.maxQuantity.toLocaleString('fr-FR')}
                    </td>
                    <td className="py-4 px-5 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => onSelectService(svc.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F97316] text-white text-xs font-semibold hover:bg-orange-600 transition-colors cursor-pointer"
                      >
                        Commander
                        <ExternalLink className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
