import { NextResponse } from 'next/server';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

/** Erreur de configuration serveur (variable manquante…). Message jamais exposé au public. */
export class ConfigError extends Error {}

export function json(data: unknown, status = 200): NextResponse {
  return NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function safe(fn: () => Promise<Response>): Promise<Response> {
  try {
    return await fn();
  } catch (err) {
    if (err instanceof HttpError) return json({ error: err.message }, err.status);
    if (err instanceof ConfigError) {
      console.error('[config]', err.message);
      return json({ error: 'Service momentanément indisponible (configuration serveur incomplète).' }, 503);
    }
    console.error('[api]', err);
    return json({ error: 'Erreur interne du serveur.' }, 500);
  }
}

export async function readJson<T = Record<string, unknown>>(req: Request): Promise<T> {
  try {
    const body = (await req.json()) as unknown;
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error('bad');
    return body as T;
  } catch {
    throw new HttpError(400, 'Corps de requête JSON invalide.');
  }
}

export function str(v: unknown, max = 500): string {
  return typeof v === 'string' ? v.trim().slice(0, max) : '';
}

export function isUniqueViolation(err: unknown, constraint?: string): boolean {
  const e = err as { code?: string; constraint?: string };
  if (e?.code !== '23505') return false;
  return constraint ? e.constraint === constraint : true;
}
