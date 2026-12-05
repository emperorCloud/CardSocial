import { json, safe } from '@/lib/http';
import { listServiceRows, toPublicService } from '@/lib/orders';

export const dynamic = 'force-dynamic';

export async function GET() {
  return safe(async () => {
    const rows = await listServiceRows(true);
    return json({ services: rows.map(toPublicService) });
  });
}
