import dns from 'node:dns/promises';
import net from 'node:net';
import { env, resolveSmmMode, type SmmMode } from './env';
import { HttpError } from './http';

// ───────────── Protection SSRF ─────────────
const blocked = new net.BlockList();
for (const [addr, bits] of [
  ['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16],
  ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15],
  ['224.0.0.0', 4], ['240.0.0.0', 4],
] as const) blocked.addSubnet(addr, bits, 'ipv4');
for (const [addr, bits] of [['::', 128], ['::1', 128], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]] as const) {
  blocked.addSubnet(addr, bits, 'ipv6');
}

function isBlockedIp(ip: string): boolean {
  const lower = ip.toLowerCase();
  if (lower.startsWith('::ffff:') && net.isIPv4(lower.slice(7))) return blocked.check(lower.slice(7), 'ipv4');
  const family = net.isIPv6(ip) ? 'ipv6' : 'ipv4';
  return blocked.check(ip, family);
}

/** Valide syntaxiquement l'URL d'un panneau (utilisé à l'enregistrement d'un service). */
export function parseProviderUrl(raw: string): URL {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new HttpError(400, 'URL du fournisseur invalide.');
  }
  if (url.protocol !== 'https:') throw new HttpError(400, 'L’URL du fournisseur doit utiliser https://');
  if (url.username || url.password) throw new HttpError(400, 'L’URL du fournisseur ne doit pas contenir d’identifiants.');
  if (url.port && url.port !== '443') throw new HttpError(400, 'Port non autorisé pour l’URL du fournisseur.');
  const host = url.hostname.toLowerCase();
  if (host === 'localhost' || host.endsWith('.local') || host.endsWith('.internal')) {
    throw new HttpError(400, 'Hôte non autorisé pour l’URL du fournisseur.');
  }
  const bare = host.replace(/^\[|\]$/g, '');
  if (net.isIP(bare) && isBlockedIp(bare)) throw new HttpError(400, 'Adresse IP non autorisée.');
  return url;
}

/** Validation complète avant appel : résout le DNS et refuse toute IP privée/réservée. */
export async function assertSafeProviderUrl(raw: string): Promise<URL> {
  const url = parseProviderUrl(raw);
  const bare = url.hostname.replace(/^\[|\]$/g, '');
  if (net.isIP(bare)) return url;
  let addrs: { address: string }[];
  try {
    addrs = await dns.lookup(bare, { all: true });
  } catch {
    throw new HttpError(502, `Hôte du fournisseur introuvable (${bare}). Vérifiez l’URL du service.`);
  }
  if (addrs.length === 0 || addrs.some((a) => isBlockedIp(a.address))) {
    throw new HttpError(400, 'L’URL du fournisseur résout vers une adresse interne : refusée.');
  }
  return url;
}

// ───────────── Appels fournisseur (API SMM standard « /api/v2 ») ─────────────
export class ProviderTimeout extends Error {}

export interface ApiCreds {
  url: string;
  key: string;
}

async function providerCall(creds: ApiCreds, params: Record<string, string>, timeoutMs = 15000): Promise<unknown> {
  const url = await assertSafeProviderUrl(creds.url);
  const body = new URLSearchParams({ key: creds.key, ...params });
  let res: Response;
  try {
    res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
      redirect: 'error',
      signal: AbortSignal.timeout(timeoutMs),
      cache: 'no-store',
    });
  } catch (err) {
    if (err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError')) {
      throw new ProviderTimeout('Délai dépassé');
    }
    throw new Error('Connexion au fournisseur impossible.');
  }
  const text = await res.text();
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error(`Réponse fournisseur illisible (HTTP ${res.status}).`);
  }
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    const err = (data as Record<string, unknown>).error;
    if (typeof err === 'string') throw new Error(`Fournisseur : ${err}`);
  }
  if (!res.ok) throw new Error(`Fournisseur : HTTP ${res.status}`);
  return data;
}

function asRecord(v: unknown): Record<string, unknown> {
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new Error('Réponse fournisseur inattendue.');
  return v as Record<string, unknown>;
}

export interface DispatchInput {
  providerServiceId: number;
  link: string;
  quantity: number;
}

export interface DispatchResult {
  externalOrderId: string;
  startCount: number;
  remains: number;
  progressPercent: number;
  mode: SmmMode;
}

export function currentMode(): SmmMode {
  try {
    return resolveSmmMode();
  } catch (err) {
    if ((err as { mockInProd?: boolean }).mockInProd) {
      throw new HttpError(
        503,
        'SMM_MOCK_MODE=true est interdit en production : retirez cette variable. Aucune commande modifiée.',
      );
    }
    throw err;
  }
}

export async function dispatchToProvider(mode: SmmMode, creds: ApiCreds | null, input: DispatchInput): Promise<DispatchResult> {
  if (mode === 'MOCK' || !creds) {
    return {
      externalOrderId: `MOCK-${Math.floor(100000 + Math.random() * 900000)}`,
      startCount: 0,
      remains: input.quantity,
      progressPercent: 10,
      mode: 'MOCK',
    };
  }
  const data = asRecord(
    await providerCall(creds, {
      action: 'add',
      service: String(input.providerServiceId),
      link: input.link,
      quantity: String(input.quantity),
    }),
  );
  const id = data.order;
  if (id === undefined || id === null || String(id) === '') throw new Error('Le fournisseur n’a pas renvoyé de numéro de commande.');
  return { externalOrderId: String(id), startCount: 0, remains: input.quantity, progressPercent: 10, mode };
}

export interface SyncSnapshot {
  status: 'PROCESSING' | 'COMPLETED' | 'PARTIAL' | 'FAILED';
  startCount: number | null;
  remains: number | null;
  progressPercent: number;
  adminNote: string | null;
}

interface SyncInput {
  externalOrderId: string;
  quantity: number;
  dispatchedAt: Date | null;
}

export async function fetchProviderStatus(creds: ApiCreds | null, o: SyncInput, timeoutMs = 10000): Promise<SyncSnapshot> {
  if (!creds || o.externalOrderId.startsWith('MOCK-')) {
    const elapsed = o.dispatchedAt ? (Date.now() - o.dispatchedAt.getTime()) / 1000 : 0;
    const pct = Math.min(100, Math.round(10 + elapsed * 1.5));
    if (pct >= 100) return { status: 'COMPLETED', startCount: 0, remains: 0, progressPercent: 100, adminNote: null };
    return {
      status: 'PROCESSING',
      startCount: 0,
      remains: Math.round(o.quantity * (1 - pct / 100)),
      progressPercent: pct,
      adminNote: null,
    };
  }
  const data = asRecord(await providerCall(creds, { action: 'status', order: o.externalOrderId }, timeoutMs));
  const status = String(data.status ?? '').toLowerCase();
  const start = Number(data.start_count);
  const remains = Number(data.remains);
  const startCount = Number.isFinite(start) ? start : null;
  const rem = Number.isFinite(remains) ? Math.max(0, remains) : null;
  const delivered = rem === null ? null : Math.max(0, o.quantity - rem);
  const pct = delivered === null ? 10 : Math.min(100, Math.round((delivered / o.quantity) * 100));

  switch (status) {
    case 'completed':
      return { status: 'COMPLETED', startCount, remains: 0, progressPercent: 100, adminNote: null };
    case 'partial':
      return {
        status: 'PARTIAL', startCount, remains: rem, progressPercent: pct,
        adminNote: 'Livraison partielle : le fournisseur n’a pas pu tout livrer. Un geste commercial ou un remboursement partiel peut être nécessaire.',
      };
    case 'canceled':
    case 'cancelled':
    case 'refunded':
      return {
        status: 'FAILED', startCount, remains: rem, progressPercent: 0,
        adminNote: 'Annulée/remboursée par le fournisseur : remboursement du client (Mobile Money) à traiter manuellement.',
      };
    default: // pending, in progress, processing…
      return { status: 'PROCESSING', startCount, remains: rem, progressPercent: Math.max(pct, 10), adminNote: null };
  }
}

// ───────────── Outils d'administration : solde et catalogue du fournisseur ─────────────
export async function fetchBalance(creds: ApiCreds): Promise<{ balance: number; currency: string }> {
  const data = asRecord(await providerCall(creds, { action: 'balance' }, 12000));
  const balance = Number(data.balance);
  if (!Number.isFinite(balance)) throw new Error('Solde illisible dans la réponse du fournisseur.');
  return { balance, currency: typeof data.currency === 'string' ? data.currency : '' };
}

export interface CatalogItem {
  id: number;
  name: string;
  category: string;
  rate: number;
  min: number;
  max: number;
  refill: boolean;
}

export async function fetchProviderCatalog(creds: ApiCreds, q: string, limit = 150): Promise<CatalogItem[]> {
  const data = await providerCall(creds, { action: 'services' }, 25000);
  if (!Array.isArray(data)) throw new Error('Catalogue fournisseur illisible.');
  const needle = q.trim().toLowerCase();
  const out: CatalogItem[] = [];
  for (const raw of data) {
    if (!raw || typeof raw !== 'object') continue;
    const r = raw as Record<string, unknown>;
    const id = Number(r.service);
    const rate = Number(r.rate);
    if (!Number.isFinite(id) || !Number.isFinite(rate)) continue;
    const name = String(r.name ?? '');
    const category = String(r.category ?? '');
    if (needle && !`${name} ${category}`.toLowerCase().includes(needle)) continue;
    out.push({
      id, name: name.slice(0, 200), category: category.slice(0, 120), rate,
      min: Number(r.min) || 1, max: Number(r.max) || 1,
      refill: r.refill === true || r.refill === 'true' || r.refill === 1,
    });
  }
  return out.sort((a, b) => a.rate - b.rate).slice(0, limit);
}
