import { HttpError } from './http';
import { PLATFORM_LABELS, type Platform } from '@/types/cardsocial';

const PLATFORM_HOSTS: Record<Platform, string[]> = {
  TIKTOK: ['tiktok.com'],
  INSTAGRAM: ['instagram.com', 'instagr.am'],
  FACEBOOK: ['facebook.com', 'fb.com', 'fb.watch', 'fb.me'],
  YOUTUBE: ['youtube.com', 'youtu.be'],
};

export function validateTargetLink(raw: string, platform: Platform): string {
  if (!raw || raw.length > 500) throw new HttpError(400, 'Lien cible invalide.');
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new HttpError(400, 'Lien cible invalide.');
  }
  if (url.protocol !== 'https:') throw new HttpError(400, 'Le lien cible doit commencer par https://');
  if (url.username || url.password) throw new HttpError(400, 'Lien cible invalide.');
  const host = url.hostname.toLowerCase();
  const ok = PLATFORM_HOSTS[platform].some((h) => host === h || host.endsWith(`.${h}`));
  if (!ok) throw new HttpError(400, `Ce lien ne correspond pas à ${PLATFORM_LABELS[platform]}.`);
  return url.toString();
}

export function validateWhatsapp(raw: string): string | null {
  if (!raw) return null;
  if (!/^[+0-9 ()-]{6,20}$/.test(raw)) throw new HttpError(400, 'Numéro WhatsApp invalide.');
  return raw;
}

export function validateTransactionRef(raw: string): string {
  if (raw.length < 4 || raw.length > 60) {
    throw new HttpError(400, 'Indiquez la référence SMS complète de votre transaction.');
  }
  return raw;
}

export function intInRange(v: unknown, min: number, max: number, label: string): number {
  const n = typeof v === 'number' ? v : Number(v);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new HttpError(400, `${label} doit être un entier entre ${min} et ${max}.`);
  }
  return n;
}
