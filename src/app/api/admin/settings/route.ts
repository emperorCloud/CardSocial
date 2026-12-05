import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';
import { env, maskedSmmKey } from '@/lib/env';
import { HttpError, json, readJson, safe, str } from '@/lib/http';
import { getPublicSettings, getStoredSettings } from '@/lib/orders';

export async function POST(req: Request) {
  return safe(async () => {
    await requireAdmin(req);
    const b = await readJson(req);
    const current = await getStoredSettings();
    const next = {
      omMerchantNumber: str(b.omMerchantNumber, 30) || current.omMerchantNumber,
      omMerchantName: str(b.omMerchantName, 80) || current.omMerchantName,
      momoMerchantNumber: str(b.momoMerchantNumber, 30) || current.momoMerchantNumber,
      momoMerchantName: str(b.momoMerchantName, 80) || current.momoMerchantName,
      adminWhatsapp: str(b.adminWhatsapp, 30) || current.adminWhatsapp,
    };
    for (const n of [next.omMerchantNumber, next.momoMerchantNumber]) {
      if (!/^[+0-9 ()-]{6,20}$/.test(n)) throw new HttpError(400, 'Numéro marchand invalide.');
    }
    await query(
      `INSERT INTO settings (key, value) VALUES ('public', $1::jsonb)
       ON CONFLICT (key) DO UPDATE SET value = $1::jsonb`,
      [JSON.stringify(next)],
    );
    return json({ settings: await getPublicSettings(), maskedSmmApiKey: maskedSmmKey(), hasSmmApiKey: Boolean(env.smmApiKey) });
  });
}
