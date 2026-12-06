import type { Platform, ServiceCategory, ServiceTier } from '@/types/cardsocial';

/** Aides à l'import d'un service fournisseur (client uniquement, suggestions modifiables). */
export function guessPlatform(text: string): Platform | null {
  const t = text.toLowerCase();
  if (t.includes('tiktok') || t.includes('tik tok')) return 'TIKTOK';
  if (t.includes('instagram') || /\big\b/.test(t)) return 'INSTAGRAM';
  if (t.includes('facebook') || /\bfb\b/.test(t)) return 'FACEBOOK';
  if (t.includes('youtube') || /\byt\b/.test(t)) return 'YOUTUBE';
  return null;
}

export function guessCategory(text: string): ServiceCategory {
  const t = text.toLowerCase();
  if (/comment/.test(t)) return 'COMMENTS';
  if (/subscri|follow|member|fans|abonn/.test(t)) return 'FOLLOWERS';
  if (/like|reaction|heart/.test(t)) return 'LIKES';
  if (/view|watch|play|impression|reach/.test(t)) return 'VIEWS';
  return 'FOLLOWERS';
}

export function guessTier(text: string, refill: boolean): ServiceTier {
  const t = text.toLowerCase();
  if (/premium|hq|high quality|real|vip|drip/.test(t)) return 'PREMIUM';
  if (refill || /refill|guarant|garantie|r30|30 ?days|lifetime/.test(t)) return 'STANDARD';
  return 'ECONOMIQUE';
}

/** Prix de vente suggéré : coût + marge, arrondi aux 50 FCFA supérieurs. */
export function suggestPrice(costFcfa: number, marginPct = 80): number {
  return Math.max(50, Math.ceil((costFcfa * (1 + marginPct / 100)) / 50) * 50);
}
