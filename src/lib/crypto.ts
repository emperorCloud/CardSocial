import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { ConfigError } from './http';

/**
 * Chiffrement AES-256-GCM des clés API fournisseurs stockées en base.
 * Clé dérivée de ENCRYPTION_KEY (ou, à défaut, de SESSION_SECRET). Si cette valeur change,
 * les clés déjà enregistrées deviennent illisibles et doivent être ressaisies.
 */
function masterKey(): Buffer {
  const raw = (process.env.ENCRYPTION_KEY ?? '').trim() || (process.env.SESSION_SECRET ?? '').trim();
  if (raw.length < 32) {
    throw new ConfigError('ENCRYPTION_KEY (ou SESSION_SECRET) manquante ou trop courte (32 caractères minimum).');
  }
  return createHash('sha256').update(`cardsocial:secrets:v1:${raw}`).digest();
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', masterKey(), iv);
  const ct = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return ['v1', iv.toString('base64'), tag.toString('base64'), ct.toString('base64')].join('.');
}

export function decryptSecret(blob: string): string {
  const [v, iv, tag, ct] = blob.split('.');
  if (v !== 'v1' || !iv || !tag || !ct) throw new Error('Format de secret invalide.');
  const decipher = createDecipheriv('aes-256-gcm', masterKey(), Buffer.from(iv, 'base64'));
  decipher.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(ct, 'base64')), decipher.final()]).toString('utf8');
}

export function maskSecret(secret: string): string {
  return secret.length <= 8 ? '••••' : `${secret.slice(0, 3)}••••${secret.slice(-3)}`;
}
