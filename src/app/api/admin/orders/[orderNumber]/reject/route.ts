import { requireAdmin } from '@/lib/auth';
import { HttpError, json, readJson, safe, str } from '@/lib/http';
import { getOrderRow, rejectOrder, toOrderRecord } from '@/lib/orders';

export async function POST(req: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  return safe(async () => {
    await requireAdmin(req);
    const { orderNumber } = await params;
    const code = decodeURIComponent(orderNumber).trim().toUpperCase();
    const body = await readJson(req).catch(() => ({}) as Record<string, unknown>);
    const note = str(body.adminNote, 300) || 'Paiement non confirmé';

    const row = await rejectOrder(code, note);
    if (!row) {
      const existing = await getOrderRow(code);
      if (!existing) throw new HttpError(404, 'Commande introuvable.');
      throw new HttpError(409, `Impossible de rejeter : la commande est déjà au statut ${existing.status}.`);
    }
    const full = (await getOrderRow(code)) ?? row;
    return json({ order: toOrderRecord(full) });
  });
}
