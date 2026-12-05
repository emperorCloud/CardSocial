import { hasAdminSession, isCronRequest } from '@/lib/auth';
import { HttpError, json, safe } from '@/lib/http';
import { listOrderRecords, syncProcessingOrders } from '@/lib/orders';

export const dynamic = 'force-dynamic';
export const maxDuration = 60;

async function run(req: Request): Promise<Response> {
  const cron = isCronRequest(req);
  const admin = !cron && (await hasAdminSession());
  if (!cron && !admin) throw new HttpError(401, 'Non autorisé.');
  const { updatedCount, errors } = await syncProcessingOrders();
  return json({
    syncedAt: new Date().toISOString(),
    updatedCount,
    errors,
    ...(admin ? { orders: await listOrderRecords(500) } : {}),
  });
}

// Vercel Cron appelle en GET (Authorization: Bearer CRON_SECRET) ; le bouton admin appelle en POST.
export async function GET(req: Request) {
  return safe(() => run(req));
}
export async function POST(req: Request) {
  return safe(() => run(req));
}
