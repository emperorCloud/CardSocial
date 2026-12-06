import { requireAdmin } from '@/lib/auth';
import { HttpError, json, safe } from '@/lib/http';
import { getProviderCreds } from '@/lib/providers';
import { fetchBalance } from '@/lib/smm';

export const maxDuration = 30;

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return safe(async () => {
    await requireAdmin(req);
    const { id } = await params;
    const creds = await getProviderCreds(id, { allowInactive: true });
    try {
      const { balance, currency } = await fetchBalance({ url: creds.url, key: creds.key });
      return json({ ok: true, balance, currency });
    } catch (err) {
      if (err instanceof HttpError) throw err;
      return json({ ok: false, error: err instanceof Error ? err.message : 'Connexion impossible.' }, 502);
    }
  });
}
