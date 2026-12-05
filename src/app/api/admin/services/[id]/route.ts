import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';
import { HttpError, json, safe } from '@/lib/http';
import { listServiceRows, toAdminService } from '@/lib/orders';

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return safe(async () => {
    await requireAdmin(req);
    const { id } = await params;
    const open = await query(
      `SELECT 1 FROM orders WHERE service_id = $1 AND status IN ('PENDING_PAYMENT','DISPATCHING','PROCESSING','FAILED') LIMIT 1`,
      [id],
    );
    if (open.length > 0) {
      throw new HttpError(409, 'Des commandes en cours utilisent ce service : désactivez-le plutôt que de le supprimer.');
    }
    await query(`DELETE FROM services WHERE id = $1`, [id]);
    const rows = await listServiceRows(false);
    return json({ services: rows.map(toAdminService) });
  });
}
