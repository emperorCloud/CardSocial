import { HttpError } from './http';
import { checkTargetLink } from './links';
import type { Platform } from '@/types/cardsocial';

export function validateTargetLink(raw: string, platform: Platform): string {
  const value = raw.trim();
  const problem = checkTargetLink(value, platform);
  if (problem) throw new HttpError(400, problem);
  return new URL(value).toString();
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
