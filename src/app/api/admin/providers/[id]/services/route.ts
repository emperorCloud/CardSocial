import { requireAdmin } from '@/lib/auth';
import { HttpError, json, safe } from '@/lib/http';
import { getProviderCreds } from '@/lib/providers';
import { fetchProviderCatalog } from '@/lib/smm';

export const dynamic = 'force-dynamic';
export const maxDuration = 45;

/** Catalogue du fournisseur (filtré par mot-clé) pour pré-remplir un service CardSocial. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  return safe(async () => {
    await requireAdmin(req);
    const { id } = await params;
    const q = new URL(req.url).searchParams.get('q') ?? '';
    const creds = await getProviderCreds(id, { allowInactive: true });
    try {
      const items = await fetchProviderCatalog({ url: creds.url, key: creds.key }, q);
      return json({ items, fcfaPerUnit: creds.fcfaPerUnit });
    } catch (err) {
      if (err instanceof HttpError) throw err;
      return json({ error: err instanceof Error ? err.message : 'Catalogue indisponible.' }, 502);
    }
  });
}
