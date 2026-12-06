import { rawQuery } from './neon';
import { encryptSecret } from './crypto';
import { DEFAULT_PUBLIC_SETTINGS, DEFAULT_SERVICES } from './seed';

const DDL: string[] = [
  `CREATE TABLE IF NOT EXISTS services (
     id text PRIMARY KEY,
     name text NOT NULL,
     platform text NOT NULL,
     category text NOT NULL,
     tier text NOT NULL,
     description text NOT NULL DEFAULT '',
     provider_url text,
     provider_id text,
     provider_service_id integer NOT NULL,
     provider_cost_fcfa integer NOT NULL DEFAULT 0,
     rate_per_1000_fcfa integer NOT NULL,
     min_quantity integer NOT NULL,
     max_quantity integer NOT NULL,
     delivery_estimate text NOT NULL DEFAULT '',
     is_active boolean NOT NULL DEFAULT true,
     created_at timestamptz NOT NULL DEFAULT now(),
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS providers (
     id text PRIMARY KEY,
     name text NOT NULL,
     api_url text NOT NULL,
     api_key_enc text NOT NULL,
     fcfa_per_unit numeric(14,4) NOT NULL DEFAULT 600,
     is_active boolean NOT NULL DEFAULT true,
     created_at timestamptz NOT NULL DEFAULT now(),
     updated_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS settings (
     key text PRIMARY KEY,
     value jsonb NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS receipts (
     url text PRIMARY KEY,
     sha256 text NOT NULL,
     created_at timestamptz NOT NULL DEFAULT now()
   )`,
  `CREATE TABLE IF NOT EXISTS orders (
     id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
     order_number text NOT NULL UNIQUE,
     service_id text NOT NULL,
     service_name text NOT NULL,
     platform text NOT NULL,
     category text NOT NULL,
     tier text NOT NULL,
     target_link text NOT NULL,
     quantity integer NOT NULL,
     amount_fcfa integer NOT NULL,
     payment_method text NOT NULL,
     transaction_ref text NOT NULL,
     receipt_url text NOT NULL,
     receipt_sha256 text NOT NULL,
     customer_whatsapp text,
     status text NOT NULL DEFAULT 'PENDING_PAYMENT',
     external_order_id text,
     start_count integer,
     remains integer,
     progress_percent integer NOT NULL DEFAULT 0,
     admin_note text,
     created_at timestamptz NOT NULL DEFAULT now(),
     updated_at timestamptz NOT NULL DEFAULT now(),
     dispatched_at timestamptz,
     last_synced_at timestamptz,
     provider_id text
   )`,
  // Mises à niveau d'une base créée avant le multi-fournisseurs.
  `ALTER TABLE services ADD COLUMN IF NOT EXISTS provider_id text`,
  `ALTER TABLE services ALTER COLUMN provider_url DROP NOT NULL`,
  `ALTER TABLE orders ADD COLUMN IF NOT EXISTS provider_id text`,
  // Une même référence SMS / une même capture ne peut servir qu'à une commande non rejetée.
  `CREATE UNIQUE INDEX IF NOT EXISTS orders_ref_active_uq
     ON orders (upper(transaction_ref)) WHERE status <> 'REJECTED'`,
  `CREATE UNIQUE INDEX IF NOT EXISTS orders_receipt_active_uq
     ON orders (receipt_sha256) WHERE status <> 'REJECTED'`,
  `CREATE INDEX IF NOT EXISTS orders_status_idx ON orders (status)`,
  `CREATE INDEX IF NOT EXISTS orders_created_idx ON orders (created_at DESC)`,
  `CREATE TABLE IF NOT EXISTS rate_limits (
     key text PRIMARY KEY,
     count integer NOT NULL,
     reset_at timestamptz NOT NULL
   )`,
];

// Codes Postgres produits quand deux instances créent le schéma en même temps.
const RACE_CODES = new Set(['23505', '42P07', '42710', '42P06']);

export async function ensureSchema(): Promise<void> {
  for (const stmt of DDL) {
    try {
      await rawQuery(stmt);
    } catch (err) {
      const code = (err as { code?: string }).code;
      if (!code || !RACE_CODES.has(code)) throw err;
    }
  }

  await rawQuery(
    `INSERT INTO settings (key, value) VALUES ('public', $1::jsonb) ON CONFLICT (key) DO NOTHING`,
    [JSON.stringify(DEFAULT_PUBLIC_SETTINGS)],
  );

  // Les services de démonstration ne sont injectés qu'une seule fois (même si l'admin vide ensuite la liste).
  const seeded = await rawQuery(`SELECT 1 FROM settings WHERE key = 'seeded'`);
  if (seeded.length === 0) {
    for (const s of DEFAULT_SERVICES) {
      await rawQuery(
        `INSERT INTO services (id, name, platform, category, tier, description, provider_id,
           provider_service_id, provider_cost_fcfa, rate_per_1000_fcfa, min_quantity, max_quantity,
           delivery_estimate, is_active)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
         ON CONFLICT (id) DO NOTHING`,
        [
          s.id, s.name, s.platform, s.category, s.tier, s.description, s.providerId,
          s.providerServiceId, s.providerCostFcfa, s.ratePer1000Fcfa, s.minQuantity, s.maxQuantity,
          s.deliveryEstimate, s.isActive,
        ],
      );
    }
    await rawQuery(`INSERT INTO settings (key, value) VALUES ('seeded', 'true'::jsonb) ON CONFLICT (key) DO NOTHING`);
  }

  await bootstrapProviderFromEnv();
}

/**
 * Compatibilité : si SMM_API_KEY et SMM_API_URL sont définies et qu'aucun fournisseur n'existe,
 * un fournisseur « principal » est créé (clé chiffrée) et rattaché aux services sans fournisseur.
 */
export async function bootstrapProviderFromEnv(): Promise<void> {
  const key = (process.env.SMM_API_KEY ?? '').trim();
  const url = (process.env.SMM_API_URL ?? '').trim();
  if (!key || !url) return;
  const count = await rawQuery<{ n: string }>(`SELECT count(*)::text AS n FROM providers`);
  if (Number(count[0]?.n ?? 0) > 0) return;
  let name = 'Fournisseur principal';
  try {
    name = new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return;
  }
  try {
    await rawQuery(
      `INSERT INTO providers (id, name, api_url, api_key_enc) VALUES ('prov-main', $1, $2, $3) ON CONFLICT (id) DO NOTHING`,
      [name, url, encryptSecret(key)],
    );
    await rawQuery(`UPDATE services SET provider_id = 'prov-main' WHERE provider_id IS NULL`);
  } catch (err) {
    console.error('[bootstrap-provider]', err);
  }
}
