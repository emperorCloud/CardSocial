import { requireAdmin } from '@/lib/auth';
import { env, maskedSmmKey } from '@/lib/env';
import { json, safe } from '@/lib/http';
import { getPublicSettings, listOrderRecords, listServiceRows, toAdminService } from '@/lib/orders';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return safe(async () => {
    await requireAdmin(req);
    const [orders, services, settings] = await Promise.all([
      listOrderRecords(500),
      listServiceRows(false),
      getPublicSettings(),
    ]);
    return json({
      orders,
      services: services.map(toAdminService),
      settings,
      maskedSmmApiKey: maskedSmmKey(),
      hasSmmApiKey: Boolean(env.smmApiKey),
    });
  });
}
