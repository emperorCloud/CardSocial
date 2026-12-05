import { json, safe } from '@/lib/http';
import { getPublicSettings } from '@/lib/orders';

export const dynamic = 'force-dynamic';

export async function GET() {
  return safe(async () => json({ settings: await getPublicSettings() }));
}
