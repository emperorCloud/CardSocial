import type { ServiceTier } from '@/types/cardsocial';

export function cn(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export const TIER_STYLE: Record<ServiceTier, { label: string; className: string }> = {
  ECONOMIQUE: { label: 'Économique', className: 'border-zinc-500/30 bg-zinc-500/10 text-zinc-300' },
  STANDARD: { label: 'Standard · 30 j', className: 'border-brand-500/40 bg-brand-500/10 text-brand-300' },
  PREMIUM: { label: 'Premium', className: 'border-violet-400/30 bg-violet-400/10 text-violet-300' },
};

export function TierBadge({ tier }: { tier: ServiceTier }) {
  const t = TIER_STYLE[tier];
  return (
    <span className={cn('inline-flex items-center rounded-full border px-2.5 py-1 text-[11px] font-semibold', t.className)}>
      {t.label}
    </span>
  );
}

export function IconCheck({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M20 6 9 17l-5-5" />
    </svg>
  );
}
