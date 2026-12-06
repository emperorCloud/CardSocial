import { PLATFORM_LABELS, type Platform } from '@/types/cardsocial';

/** Domaines acceptés par plateforme (partagé client/serveur). */
export const PLATFORM_HOSTS: Record<Platform, string[]> = {
  TIKTOK: ['tiktok.com'],
  INSTAGRAM: ['instagram.com', 'instagr.am'],
  FACEBOOK: ['facebook.com', 'fb.com', 'fb.watch', 'fb.me'],
  YOUTUBE: ['youtube.com', 'youtu.be'],
};

export const LINK_EXAMPLES: Record<Platform, string> = {
  TIKTOK: 'https://www.tiktok.com/@votrecompte',
  INSTAGRAM: 'https://www.instagram.com/votrecompte',
  FACEBOOK: 'https://www.facebook.com/votrepage',
  YOUTUBE: 'https://www.youtube.com/@votrechaine',
};

/** Retourne un message d'erreur, ou null si le lien est valide. */
export function checkTargetLink(raw: string, platform: Platform): string | null {
  const value = raw.trim();
  if (!value) return 'Collez le lien de votre compte, page ou publication.';
  if (value.length > 500) return 'Lien trop long.';
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return 'Lien invalide : il doit commencer par https://';
  }
  if (url.protocol !== 'https:') return 'Le lien doit commencer par https://';
  if (url.username || url.password) return 'Lien invalide.';
  const host = url.hostname.toLowerCase();
  const ok = PLATFORM_HOSTS[platform].some((h) => host === h || host.endsWith(`.${h}`));
  if (!ok) return `Ce lien ne correspond pas à ${PLATFORM_LABELS[platform]}.`;
  return null;
}
