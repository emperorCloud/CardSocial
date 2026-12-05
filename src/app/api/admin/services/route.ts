import { randomBytes } from 'node:crypto';
import { requireAdmin } from '@/lib/auth';
import { query } from '@/lib/db';
import { HttpError, json, readJson, safe, str } from '@/lib/http';
import { listServiceRows, toAdminService } from '@/lib/orders';
import { parseProviderUrl } from '@/lib/smm';
import { intInRange } from '@/lib/validators';
import { CATEGORIES, PLATFORMS, type ServiceCategory, type ServiceTier, type Platform } from '@/types/cardsocial';

const TIERS: ServiceTier[] = ['ECONOMIQUE', 'STANDARD', 'PREMIUM'];

export async function POST(req: Request) {
  return safe(async () => {
    await requireAdmin(req);
    const b = await readJson(req);

    const name = str(b.name, 120);
    if (name.length < 3) throw new HttpError(400, 'Nom de service trop court.');
    const platform = str(b.platform, 20) as Platform;
    const category = str(b.category, 20) as ServiceCategory;
    const tier = str(b.tier, 20) as ServiceTier;
    if (!PLATFORMS.includes(platform)) throw new HttpError(400, 'Plateforme invalide.');
    if (!CATEGORIES.includes(category)) throw new HttpError(400, 'Catégorie invalide.');
    if (!TIERS.includes(tier)) throw new HttpError(400, 'Gamme invalide.');

    const providerUrlRaw = str(b.providerUrl, 300) || process.env.SMM_API_URL?.trim() || '';
    if (!providerUrlRaw) throw new HttpError(400, 'URL du fournisseur requise (ou définissez SMM_API_URL).');
    const providerUrl = parseProviderUrl(providerUrlRaw).toString();

    const providerServiceId = intInRange(b.providerServiceId, 1, 2_000_000_000, 'L’ID de service fournisseur');
    const providerCost = intInRange(b.providerCostFcfa ?? 0, 0, 10_000_000, 'Le coût fournisseur');
    const rate = intInRange(b.ratePer1000Fcfa, 1, 10_000_000, 'Le tarif / 1000');
    const min = intInRange(b.minQuantity, 1, 100_000_000, 'La quantité minimale');
    const max = intInRange(b.maxQuantity, 1, 100_000_000, 'La quantité maximale');
    if (min > max) throw new HttpError(400, 'La quantité minimale dépasse la maximale.');
    if (providerCost > 0 && rate <= providerCost) {
      throw new HttpError(400, 'Le tarif de vente doit être supérieur au coût fournisseur (vente à perte).');
    }

    const id = str(b.id, 80) || `svc-${randomBytes(5).toString('hex')}`;
    await query(
      `INSERT INTO services (id, name, platform, category, tier, description, provider_url, provider_service_id,
         provider_cost_fcfa, rate_per_1000_fcfa, min_quantity, max_quantity, delivery_estimate, is_active)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
       ON CONFLICT (id) DO UPDATE SET name=$2, platform=$3, category=$4, tier=$5, description=$6, provider_url=$7,
         provider_service_id=$8, provider_cost_fcfa=$9, rate_per_1000_fcfa=$10, min_quantity=$11,
         max_quantity=$12, delivery_estimate=$13, is_active=$14, updated_at=now()`,
      [id, name, platform, category, tier, str(b.description, 400), providerUrl, providerServiceId, providerCost,
       rate, min, max, str(b.deliveryEstimate, 60) || 'Variable', b.isActive !== false],
    );
    const rows = await listServiceRows(false);
    return json({ services: rows.map(toAdminService) });
  });
}
