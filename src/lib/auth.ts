import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { env } from './env';
import { HttpError } from './http';

export const ADMIN_COOKIE = 'cs_admin';
const SESSION_TTL_SEC = 12 * 60 * 60;

function digest(v: string): Buffer {
  return createHash('sha256').update(v).digest();
}

export function safeEqual(a: string, b: string): boolean {
  return timingSafeEqual(digest(a), digest(b));
}

// La clé de signature dépend aussi du mot de passe : le changer invalide toutes les sessions.
function signingKey(): string {
  return `${env.sessionSecret}:${env.adminPassword}`;
}

function sign(payload: string): string {
  return createHmac('sha256', signingKey()).update(payload).digest('base64url');
}

export function createSessionToken(): string {
  const payload = Buffer.from(JSON.stringify({ exp: Date.now() + SESSION_TTL_SEC * 1000 })).toString('base64url');
  return `${payload}.${sign(payload)}`;
}

export function verifySessionToken(token: string | undefined): boolean {
  if (!token) return false;
  const [payload, sig] = token.split('.');
  if (!payload || !sig) return false;
  const expected = sign(payload);
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return false;
  try {
    const { exp } = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { exp?: number };
    return typeof exp === 'number' && exp > Date.now();
  } catch {
    return false;
  }
}

export function checkAdminPassword(candidate: string): boolean {
  return safeEqual(candidate, env.adminPassword);
}

export async function setAdminCookie(): Promise<void> {
  const store = await cookies();
  store.set(ADMIN_COOKIE, createSessionToken(), {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_TTL_SEC,
  });
}

export async function clearAdminCookie(): Promise<void> {
  const store = await cookies();
  store.delete(ADMIN_COOKIE);
}

export async function hasAdminSession(): Promise<boolean> {
  try {
    const store = await cookies();
    return verifySessionToken(store.get(ADMIN_COOKIE)?.value);
  } catch {
    return false;
  }
}

function assertSameOrigin(req: Request): void {
  const origin = req.headers.get('origin');
  if (!origin) return;
  const host = req.headers.get('x-forwarded-host') ?? req.headers.get('host');
  let originHost = '';
  try {
    originHost = new URL(origin).host;
  } catch {
    /* origine invalide */
  }
  if (!host || originHost !== host) throw new HttpError(403, 'Origine de requête refusée.');
}

/** À appeler en tête de chaque route admin. */
export async function requireAdmin(req: Request): Promise<void> {
  if (req.method !== 'GET' && req.method !== 'HEAD') assertSameOrigin(req);
  if (!(await hasAdminSession())) throw new HttpError(401, 'Session administrateur invalide ou expirée.');
}

/** Vérifie le Bearer CRON_SECRET envoyé par Vercel Cron. */
export function isCronRequest(req: Request): boolean {
  const secret = env.cronSecret;
  if (!secret) return false;
  const header = req.headers.get('authorization') ?? '';
  return safeEqual(header, `Bearer ${secret}`);
}
