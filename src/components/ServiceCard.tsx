import Link from 'next/link';
import { PlatformIcon } from './PlatformIcon';
import { TierBadge } from './ui';
import { CATEGORY_LABELS, PLATFORM_LABELS, formatFcfa, type PublicService } from '@/types/cardsocial';

export function ServiceCard({ service: s }: { service: PublicService }) {
  const nf = new Intl.NumberFormat('fr-FR');
  return (
    <article className="card card-hover flex flex-col p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="flex items-center gap-2 text-sm font-medium text-zinc-300">
          <PlatformIcon platform={s.platform} className="h-4 w-4 text-brand-400" />
          {PLATFORM_LABELS[s.platform]} · {CATEGORY_LABELS[s.category]}
        </span>
        <TierBadge tier={s.tier} />
      </div>
      <h3 className="mt-5 text-lg font-bold leading-snug text-white">{s.name}</h3>
      <p className="mt-2 text-sm leading-relaxed text-zinc-400">{s.description}</p>
      <dl className="mt-5 grid grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl bg-white/[0.03] p-3">
          <dt className="text-zinc-500">Quantité</dt>
          <dd className="mt-0.5 font-semibold text-zinc-200">
            {nf.format(s.minQuantity)} – {nf.format(s.maxQuantity)}
          </dd>
        </div>
        <div className="rounded-xl bg-white/[0.03] p-3">
          <dt className="text-zinc-500">Délai estimé</dt>
          <dd className="mt-0.5 font-semibold text-zinc-200">{s.deliveryEstimate}</dd>
        </div>
      </dl>
      <div className="mt-auto flex items-end justify-between gap-4 pt-6">
        <div>
          <p className="font-display text-2xl font-extrabold text-white">{formatFcfa(s.ratePer1000Fcfa)}</p>
          <p className="text-xs text-zinc-500">pour 1 000</p>
        </div>
        <Link href={`/commander?service=${encodeURIComponent(s.id)}`} className="btn btn-primary btn-sm">
          Commander
        </Link>
      </div>
    </article>
  );
}
