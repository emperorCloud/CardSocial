import { randomBytes } from 'node:crypto';
import { decryptSecret, encryptSecret, maskSecret } from './crypto';
import { query } from './db';
import { HttpError } from './http';
import type { ProviderInfo } from '@/types/cardsocial';

export interface ProviderRow {
  id: string;
  name: string;
  api_url: string;
  api_key_enc: string;
  fcfa_per_unit: string | number;
  is_active: boolean;
}

export interface ProviderCreds {
  id: string;
  name: string;
  url: string;
  key: string;
  fcfaPerUnit: number;
}

export function toProviderInfo(r: ProviderRow): ProviderInfo {
  let maskedKey = '';
  try {
    maskedKey = maskSecret(decryptSecret(r.api_key_enc));
  } catch {
    maskedKey = 'illisible (ressaisir la clé)';
  }
  return {
    id: r.id,
    name: r.name,
    apiUrl: r.api_url,
    fcfaPerUnit: Number(r.fcfa_per_unit),
    isActive: r.is_active,
    maskedKey,
  };
}

export async function listProviderRows(): Promise<ProviderRow[]> {
  return query<ProviderRow>(`SELECT id, name, api_url, api_key_enc, fcfa_per_unit, is_active FROM providers ORDER BY created_at`);
}

export async function getProviderRow(id: string): Promise<ProviderRow | null> {
  const rows = await query<ProviderRow>(
    `SELECT id, name, api_url, api_key_enc, fcfa_per_unit, is_active FROM providers WHERE id = $1`,
    [id],
  );
  return rows[0] ?? null;
}

/** Identifiants déchiffrés, prêts pour un appel API. */
export async function getProviderCreds(id: string | null | undefined, opts: { allowInactive?: boolean } = {}): Promise<ProviderCreds> {
  if (!id) throw new HttpError(400, 'Aucun fournisseur n’est associé à ce service : choisissez-en un dans l’onglet Services.');
  const row = await getProviderRow(id);
  if (!row) throw new HttpError(400, 'Le fournisseur associé à ce service n’existe plus.');
  if (!row.is_active && !opts.allowInactive) throw new HttpError(400, `Le fournisseur « ${row.name} » est désactivé.`);
  let key: string;
  try {
    key = decryptSecret(row.api_key_enc);
  } catch {
    throw new HttpError(500, `La clé API de « ${row.name} » est illisible : ressaisissez-la dans l’onglet Fournisseurs.`);
  }
  return { id: row.id, name: row.name, url: row.api_url, key, fcfaPerUnit: Number(row.fcfa_per_unit) };
}

export interface ProviderInput {
  id?: string;
  name: string;
  apiUrl: string;
  apiKey?: string;
  fcfaPerUnit: number;
  isActive: boolean;
}

export async function saveProvider(input: ProviderInput): Promise<void> {
  const existing = input.id ? await getProviderRow(input.id) : null;
  if (!existing && !input.apiKey) throw new HttpError(400, 'La clé API est requise pour un nouveau fournisseur.');
  const enc = input.apiKey ? encryptSecret(input.apiKey) : existing!.api_key_enc;
  const id = existing?.id ?? `prov-${randomBytes(5).toString('hex')}`;
  await query(
    `INSERT INTO providers (id, name, api_url, api_key_enc, fcfa_per_unit, is_active)
     VALUES ($1,$2,$3,$4,$5,$6)
     ON CONFLICT (id) DO UPDATE SET name=$2, api_url=$3, api_key_enc=$4, fcfa_per_unit=$5, is_active=$6, updated_at=now()`,
    [id, input.name, input.apiUrl, enc, input.fcfaPerUnit, input.isActive],
  );
}

export async function deleteProvider(id: string): Promise<void> {
  const used = await query(`SELECT 1 FROM services WHERE provider_id = $1 LIMIT 1`, [id]);
  if (used.length > 0) throw new HttpError(409, 'Des services utilisent ce fournisseur : réaffectez-les ou désactivez-le plutôt.');
  const open = await query(
    `SELECT 1 FROM orders WHERE provider_id = $1 AND status IN ('DISPATCHING','PROCESSING') LIMIT 1`,
    [id],
  );
  if (open.length > 0) throw new HttpError(409, 'Des commandes en cours dépendent de ce fournisseur.');
  await query(`DELETE FROM providers WHERE id = $1`, [id]);
}
