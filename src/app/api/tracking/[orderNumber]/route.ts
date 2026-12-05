import { HttpError, json, safe } from '@/lib/http';
import { getOrderRow, syncOrder, toPublicTracking, touchSynced } from '@/lib/orders';
import { rateLimit } from '@/lib/rate-limit';

export const dynamic = 'force-dynamic';
export const maxDuration = 20;

export async function GET(req: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  return safe(async () => {
    await rateLimit(req, 'track', 90, 60);
    const { orderNumber } = await params;
    const code = decodeURIComponent(orderNumber).trim().toUpperCase();
    if (!/^CS-[A-Z0-9]{8}$/.test(code)) throw new HttpError(404, `Aucune commande trouvée pour ${code.slice(0, 20)}.`);

    let row = await getOrderRow(code);
    if (!row) throw new HttpError(404, `Aucune commande trouvée pour ${code}.`);

    // Rafraîchissement paresseux (max 1 appel fournisseur / 20 s / commande), sans bloquer en cas d'échec.
    const stale = !row.last_synced_at || Date.now() - new Date(row.last_synced_at).getTime() > 20000;
    if (row.status === 'PROCESSING' && stale) {
      try {
        if (await syncOrder(row, 6000)) row = (await getOrderRow(code)) ?? row;
        else await touchSynced(row.id);
      } catch (err) {
        console.error('[tracking-sync]', code, err);
        await touchSynced(row.id).catch(() => undefined);
      }
    }
    return json({ tracking: toPublicTracking(row) });
  });
}
