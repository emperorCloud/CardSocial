import { requireAdmin } from '@/lib/auth';
import { json, safe } from '@/lib/http';
import { getPublicSettings, listOrderRecords, listServiceRows, toAdminService } from '@/lib/orders';
import { listProviderRows, toProviderInfo } from '@/lib/providers';

export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  return safe(async () => {
    await requireAdmin(req);
    const [orders, services, settings, providers] = await Promise.all([
      listOrderRecords(500),
      listServiceRows(false),
      getPublicSettings(),
      listProviderRows(),
    ]);
    return json({
      orders,
      services: services.map(toAdminService),
      settings,
      providers: providers.map(toProviderInfo),
    });
  });
}
