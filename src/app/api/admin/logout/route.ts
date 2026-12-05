import { clearAdminCookie } from '@/lib/auth';
import { json, safe } from '@/lib/http';

export async function POST() {
  return safe(async () => {
    await clearAdminCookie();
    return json({ ok: true });
  });
}
