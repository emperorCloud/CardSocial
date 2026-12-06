'use client';

import { useMemo, useState } from 'react';
import { PlatformIcon } from './PlatformIcon';
import { ServiceCard } from './ServiceCard';
import { cn } from './ui';
import {
  CATEGORIES, CATEGORY_LABELS, PLATFORMS, PLATFORM_LABELS,
  type Platform, type PublicService, type ServiceCategory,
} from '@/types/cardsocial';

export function PricingExplorer({ services }: { services: PublicService[] }) {
  const [platform, setPlatform] = useState<Platform | 'ALL'>('ALL');
  const [category, setCategory] = useState<ServiceCategory | 'ALL'>('ALL');

  const availableCategories = useMemo(
    () => CATEGORIES.filter((c) => services.some((s) => (platform === 'ALL' || s.platform === platform) && s.category === c)),
    [services, platform],
  );

  const filtered = useMemo(
    () =>
      services
        .filter((s) => (platform === 'ALL' || s.platform === platform) && (category === 'ALL' || s.category === category))
        .sort((a, b) => a.ratePer1000Fcfa - b.ratePer1000Fcfa),
    [services, platform, category],
  );

  const pill = (active: boolean) =>
    cn(
      'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition cursor-pointer',
      active
        ? 'border-brand-500/60 bg-brand-500/15 text-white'
        : 'border-white/10 bg-white/5 text-zinc-400 hover:text-white hover:border-white/20',
    );

  return (
    <div>
      <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrer par plateforme">
        <button type="button" role="tab" aria-selected={platform === 'ALL'} onClick={() => { setPlatform('ALL'); setCategory('ALL'); }} className={pill(platform === 'ALL')}>
          Tout
        </button>
        {PLATFORMS.map((p) => (
          <button key={p} type="button" role="tab" aria-selected={platform === p} onClick={() => { setPlatform(p); setCategory('ALL'); }} className={pill(platform === p)}>
            <PlatformIcon platform={p} className="h-4 w-4" />
            {PLATFORM_LABELS[p]}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap gap-2" aria-label="Filtrer par type">
        <button type="button" onClick={() => setCategory('ALL')} className={pill(category === 'ALL')}>Tous types</button>
        {availableCategories.map((c) => (
          <button key={c} type="button" onClick={() => setCategory(c)} className={pill(category === c)}>
            {CATEGORY_LABELS[c]}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <p className="card mt-10 p-10 text-center text-zinc-400">Aucun service ne correspond à ce filtre.</p>
      ) : (
        <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((s) => (
            <ServiceCard key={s.id} service={s} />
          ))}
        </div>
      )}
    </div>
  );
}
