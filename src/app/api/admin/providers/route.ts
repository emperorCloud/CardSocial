import { requireAdmin } from '@/lib/auth';
import { HttpError, json, readJson, safe, str } from '@/lib/http';
import { listProviderRows, saveProvider, toProviderInfo } from '@/lib/providers';
import { parseProviderUrl } from '@/lib/smm';

export async function POST(req: Request) {
  return safe(async () => {
    await requireAdmin(req);
    const b = await readJson(req);

    const name = str(b.name, 80);
    if (name.length < 2) throw new HttpError(400, 'Nom du fournisseur trop court.');
    const apiUrl = parseProviderUrl(str(b.apiUrl, 300)).toString();
    const apiKey = str(b.apiKey, 300);
    const rate = Number(b.fcfaPerUnit);
    if (!Number.isFinite(rate) || rate <= 0 || rate > 1_000_000) {
      throw new HttpError(400, 'Valeur FCFA par unité invalide (ex. 600 si le panneau facture en USD, 1 si en FCFA).');
    }

    await saveProvider({
      id: str(b.id, 80) || undefined,
      name,
      apiUrl,
      apiKey: apiKey || undefined,
      fcfaPerUnit: rate,
      isActive: b.isActive !== false,
    });
    return json({ providers: (await listProviderRows()).map(toProviderInfo) });
  });
}
