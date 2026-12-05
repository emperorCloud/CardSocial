import { requireAdmin } from '@/lib/auth';
import { env } from '@/lib/env';
import { HttpError, json, readJson, safe, str } from '@/lib/http';
import {
  claimForDispatch, getOrderRow, getServiceRow, markFailed, markProcessing, toOrderRecord,
} from '@/lib/orders';
import { assertSafeProviderUrl, currentMode, dispatchToProvider, ProviderTimeout } from '@/lib/smm';

export const maxDuration = 30;

export async function POST(req: Request) {
  return safe(async () => {
    await requireAdmin(req);
    const body = await readJson(req);
    const orderNumber = str(body.orderNumber, 30).toUpperCase();
    if (!orderNumber) throw new HttpError(400, 'Numéro de commande requis.');

    const existing = await getOrderRow(orderNumber);
    if (!existing) throw new HttpError(404, 'Commande introuvable.');

    // Toutes les vérifications de configuration AVANT de toucher au statut.
    const mode = currentMode();
    if (mode === 'LIVE' && !env.smmApiKey) {
      throw new HttpError(400, 'SMM_API_KEY manquante : configurez-la dans Vercel (ou activez SMM_MOCK_MODE hors production).');
    }
    const service = await getServiceRow(existing.service_id);
    if (!service) throw new HttpError(400, 'Le service de cette commande a été supprimé : recréez-le avant de relancer.');
    if (mode === 'LIVE') await assertSafeProviderUrl(service.provider_url);

    // Transition atomique : une seule requête peut passer en DISPATCHING.
    const claimed = await claimForDispatch(orderNumber);
    if (!claimed) {
      const fresh = await getOrderRow(orderNumber);
      throw new HttpError(409, `Commande ${orderNumber} déjà traitée (statut : ${fresh?.status ?? 'inconnu'}).`);
    }

    try {
      const result = await dispatchToProvider(mode, {
        providerUrl: service.provider_url,
        providerServiceId: service.provider_service_id,
        link: claimed.target_link,
        quantity: claimed.quantity,
      });
      const updated = await markProcessing(
        claimed.id, result.externalOrderId, result.startCount, result.remains, result.progressPercent, null,
      );
      const full = (await getOrderRow(orderNumber)) ?? updated;
      return json({ order: toOrderRecord(full!), mode: result.mode });
    } catch (err) {
      const timeout = err instanceof ProviderTimeout;
      const note = timeout
        ? 'Délai dépassé : la commande a peut-être été créée chez le fournisseur. Vérifiez son panneau AVANT de relancer.'
        : err instanceof Error ? err.message : 'Erreur fournisseur inconnue.';
      await markFailed(claimed.id, note);
      const full = await getOrderRow(orderNumber);
      return json({ error: note, order: full ? toOrderRecord(full) : undefined }, 502);
    }
  });
}
