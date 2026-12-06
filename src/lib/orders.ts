import { randomInt } from 'node:crypto';
import { query } from './db';
import { currentMode, fetchProviderStatus, type ApiCreds } from './smm';
import { getProviderCreds } from './providers';
import type {
  AdminService, OrderRecord, OrderStatus, PaymentMethod, Platform, PublicService,
  PublicSettings, PublicTrackingRecord, ServiceCategory, ServiceTier,
} from '@/types/cardsocial';
import { smmModeLabel } from './env';

// ───────────── Services & réglages ─────────────
export interface ServiceRow {
  id: string; name: string; platform: Platform; category: ServiceCategory; tier: ServiceTier;
  description: string; provider_id: string | null; provider_service_id: number; provider_cost_fcfa: number;
  rate_per_1000_fcfa: number; min_quantity: number; max_quantity: number; delivery_estimate: string;
  is_active: boolean;
}

export function toPublicService(r: ServiceRow): PublicService {
  return {
    id: r.id, name: r.name, platform: r.platform, category: r.category, tier: r.tier,
    description: r.description, ratePer1000Fcfa: r.rate_per_1000_fcfa, minQuantity: r.min_quantity,
    maxQuantity: r.max_quantity, deliveryEstimate: r.delivery_estimate, isActive: r.is_active,
  };
}

export function toAdminService(r: ServiceRow): AdminService {
  return {
    ...toPublicService(r),
    providerId: r.provider_id,
    providerServiceId: r.provider_service_id,
    providerCostFcfa: r.provider_cost_fcfa,
  };
}

export async function listServiceRows(onlyActive: boolean): Promise<ServiceRow[]> {
  return query<ServiceRow>(
    `SELECT * FROM services ${onlyActive ? 'WHERE is_active' : ''} ORDER BY platform, category, rate_per_1000_fcfa`,
  );
}

export async function getServiceRow(id: string): Promise<ServiceRow | null> {
  const rows = await query<ServiceRow>(`SELECT * FROM services WHERE id = $1`, [id]);
  return rows[0] ?? null;
}

type StoredSettings = Omit<PublicSettings, 'smmMockMode'>;

export async function getStoredSettings(): Promise<StoredSettings> {
  const rows = await query<{ value: StoredSettings }>(`SELECT value FROM settings WHERE key = 'public'`);
  return rows[0]?.value ?? {
    omMerchantNumber: '', omMerchantName: '', momoMerchantNumber: '', momoMerchantName: '', adminWhatsapp: '',
  };
}

export async function getPublicSettings(): Promise<PublicSettings> {
  return { ...(await getStoredSettings()), smmMockMode: smmModeLabel() === 'MOCK' };
}

// ───────────── Commandes ─────────────
export interface OrderRow {
  id: string; order_number: string; service_id: string; service_name: string; platform: Platform;
  category: ServiceCategory; tier: ServiceTier; target_link: string; quantity: number; amount_fcfa: number;
  payment_method: PaymentMethod; transaction_ref: string; receipt_url: string; customer_whatsapp: string | null;
  status: OrderStatus; external_order_id: string | null; start_count: number | null; remains: number | null;
  progress_percent: number; admin_note: string | null; created_at: Date | string; updated_at: Date | string;
  dispatched_at: Date | string | null; last_synced_at: Date | string | null;
  provider_id: string | null; service_provider_id?: string | null;
}

const iso = (v: Date | string) => new Date(v).toISOString();

export function toOrderRecord(r: OrderRow): OrderRecord {
  return {
    id: r.id, orderNumber: r.order_number, serviceId: r.service_id, serviceName: r.service_name,
    platform: r.platform, category: r.category, tier: r.tier, targetLink: r.target_link,
    quantity: r.quantity, amountFcfa: r.amount_fcfa, paymentMethod: r.payment_method,
    transactionRef: r.transaction_ref, receiptUrl: r.receipt_url,
    customerWhatsapp: r.customer_whatsapp ?? undefined, status: r.status,
    externalOrderId: r.external_order_id ?? undefined, startCount: r.start_count ?? undefined,
    remains: r.remains ?? undefined, progressPercent: r.progress_percent,
    adminNote: r.admin_note ?? undefined, createdAt: iso(r.created_at), updatedAt: iso(r.updated_at),
  };
}

export function toPublicTracking(r: OrderRow): PublicTrackingRecord {
  return {
    orderNumber: r.order_number, serviceName: r.service_name, platform: r.platform, category: r.category,
    tier: r.tier, quantity: r.quantity, amountFcfa: r.amount_fcfa, paymentMethod: r.payment_method,
    status: r.status, externalOrderId: r.external_order_id ?? undefined, startCount: r.start_count ?? undefined,
    remains: r.remains ?? undefined, progressPercent: r.progress_percent,
    adminNote: r.admin_note ?? undefined, createdAt: iso(r.created_at), updatedAt: iso(r.updated_at),
  };
}

const ORDER_SELECT = `SELECT o.*, s.provider_id AS service_provider_id FROM orders o LEFT JOIN services s ON s.id = o.service_id`;

export async function getOrderRow(orderNumber: string): Promise<OrderRow | null> {
  const rows = await query<OrderRow>(`${ORDER_SELECT} WHERE o.order_number = $1`, [orderNumber]);
  return rows[0] ?? null;
}

export async function listOrderRecords(limit = 500): Promise<OrderRecord[]> {
  const rows = await query<OrderRow>(`${ORDER_SELECT} ORDER BY o.created_at DESC LIMIT $1`, [limit]);
  return rows.map(toOrderRecord);
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export function generateOrderNumber(): string {
  let s = '';
  for (let i = 0; i < 8; i++) s += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)];
  return `CS-${s}`;
}

/** PENDING_PAYMENT/FAILED → DISPATCHING, de façon atomique (empêche tout double envoi). */
export async function claimForDispatch(orderNumber: string): Promise<OrderRow | null> {
  const rows = await query<OrderRow>(
    `UPDATE orders SET status = 'DISPATCHING', admin_note = NULL, updated_at = now()
     WHERE order_number = $1 AND status IN ('PENDING_PAYMENT','FAILED') RETURNING *`,
    [orderNumber],
  );
  return rows[0] ?? null;
}

export async function markProcessing(
  id: string, ext: string, startCount: number, remains: number, pct: number, note: string | null,
  providerId: string | null,
): Promise<OrderRow | null> {
  const rows = await query<OrderRow>(
    `UPDATE orders SET status = 'PROCESSING', external_order_id = $2, start_count = $3, remains = $4,
       progress_percent = $5, admin_note = $6, provider_id = $7, dispatched_at = now(), updated_at = now()
     WHERE id = $1 AND status = 'DISPATCHING' RETURNING *`,
    [id, ext, startCount, remains, pct, note, providerId],
  );
  return rows[0] ?? null;
}

export async function markFailed(id: string, note: string): Promise<OrderRow | null> {
  const rows = await query<OrderRow>(
    `UPDATE orders SET status = 'FAILED', admin_note = $2, progress_percent = 0, updated_at = now()
     WHERE id = $1 AND status = 'DISPATCHING' RETURNING *`,
    [id, note.slice(0, 300)],
  );
  return rows[0] ?? null;
}

export async function rejectOrder(orderNumber: string, note: string): Promise<OrderRow | null> {
  const rows = await query<OrderRow>(
    `UPDATE orders SET status = 'REJECTED', admin_note = $2, progress_percent = 0, updated_at = now()
     WHERE order_number = $1 AND status IN ('PENDING_PAYMENT','FAILED') RETURNING *`,
    [orderNumber, note],
  );
  return rows[0] ?? null;
}

// ───────────── Synchronisation de statut ─────────────
/** Fournisseur effectif d'une commande : celui utilisé à l'envoi, sinon celui du service. */
function providerIdOf(row: OrderRow): string | null {
  return row.provider_id ?? row.service_provider_id ?? null;
}

/** Synchronise une commande PROCESSING. Retourne true si une mise à jour a été écrite. */
export async function syncOrder(row: OrderRow, timeoutMs = 10000, creds?: ApiCreds | null): Promise<boolean> {
  if (row.status !== 'PROCESSING' || !row.external_order_id) return false;
  const mode = currentMode();
  let apiCreds: ApiCreds | null = creds ?? null;
  if (mode === 'LIVE' && !row.external_order_id.startsWith('MOCK-') && !apiCreds) {
    const c = await getProviderCreds(providerIdOf(row), { allowInactive: true });
    apiCreds = { url: c.url, key: c.key };
  }
  const snap = await fetchProviderStatus(
    apiCreds,
    {
      externalOrderId: row.external_order_id,
      quantity: row.quantity,
      dispatchedAt: row.dispatched_at ? new Date(row.dispatched_at) : null,
    },
    timeoutMs,
  );
  const res = await query<{ id: string }>(
    `UPDATE orders SET status = $2, start_count = COALESCE($3, start_count), remains = $4,
       progress_percent = $5, admin_note = COALESCE($6, admin_note), last_synced_at = now(), updated_at = now()
     WHERE id = $1 AND status = 'PROCESSING' RETURNING id`,
    [row.id, snap.status, snap.startCount, snap.remains, snap.progressPercent, snap.adminNote],
  );
  return res.length > 0;
}

export async function touchSynced(id: string): Promise<void> {
  await query(`UPDATE orders SET last_synced_at = now() WHERE id = $1`, [id]);
}

export async function syncProcessingOrders(maxOrders = 50): Promise<{ updatedCount: number; errors: number }> {
  // Filet de sécurité : un envoi interrompu (timeout de fonction…) ne doit pas rester bloqué en DISPATCHING.
  await query(
    `UPDATE orders SET status = 'FAILED', updated_at = now(),
       admin_note = 'Envoi interrompu : vérifiez le panneau fournisseur AVANT de relancer.'
     WHERE status = 'DISPATCHING' AND updated_at < now() - interval '10 minutes'`,
  );
  const rows = await query<OrderRow>(
    `${ORDER_SELECT}
     WHERE o.status = 'PROCESSING' AND o.external_order_id IS NOT NULL
       AND (o.last_synced_at IS NULL OR o.last_synced_at < now() - interval '15 seconds')
     ORDER BY o.last_synced_at NULLS FIRST LIMIT $1`,
    [maxOrders],
  );
  let updatedCount = 0;
  let errors = 0;

  const credsById = new Map<string, ApiCreds | null>();
  for (const id of new Set(rows.map(providerIdOf).filter((x): x is string => !!x))) {
    try {
      const c = await getProviderCreds(id, { allowInactive: true });
      credsById.set(id, { url: c.url, key: c.key });
    } catch (err) {
      console.error('[sync] fournisseur inutilisable', id, err);
      credsById.set(id, null);
    }
  }

  for (let i = 0; i < rows.length; i += 5) {
    const chunk = rows.slice(i, i + 5);
    const results = await Promise.allSettled(
      chunk.map((r) => {
        const pid = providerIdOf(r);
        const creds = pid ? credsById.get(pid) : undefined;
        if (pid && creds === null) return Promise.reject(new Error('Clé fournisseur indisponible'));
        return syncOrder(r, 10000, creds ?? undefined);
      }),
    );
    results.forEach((res, idx) => {
      if (res.status === 'fulfilled') {
        if (res.value) updatedCount++;
      } else {
        errors++;
        console.error('[sync]', chunk[idx].order_number, res.reason);
        void touchSynced(chunk[idx].id).catch(() => undefined);
      }
    });
  }
  return { updatedCount, errors };
}
