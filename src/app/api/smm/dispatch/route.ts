import { requireAdmin } from '@/lib/auth';
import { HttpError, json, readJson, safe, str } from '@/lib/http';
import {
  claimForDispatch, getOrderRow, getServiceRow, markFailed, markProcessing, toOrderRecord,
} from '@/lib/orders';
import { getProviderCreds } from '@/lib/providers';
import { assertSafeProviderUrl, currentMode, dispatchToProvider, ProviderTimeout, type ApiCreds } from '@/lib/smm';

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
    const service = await getServiceRow(existing.service_id);
    if (!service) throw new HttpError(400, 'Le service de cette commande a été supprimé : recréez-le avant de relancer.');

    let creds: ApiCreds | null = null;
    let providerId: string | null = service.provider_id;
    if (mode === 'LIVE') {
      const c = await getProviderCreds(service.provider_id);
      providerId = c.id;
      creds = { url: c.url, key: c.key };
      await assertSafeProviderUrl(c.url);
    }

    // Transition atomique : une seule requête peut passer en DISPATCHING.
    const claimed = await claimForDispatch(orderNumber);
    if (!claimed) {
      const fresh = await getOrderRow(orderNumber);
      throw new HttpError(409, `Commande ${orderNumber} déjà traitée (statut : ${fresh?.status ?? 'inconnu'}).`);
    }

    try {
      const result = await dispatchToProvider(mode, creds, {
        providerServiceId: service.provider_service_id,
        link: claimed.target_link,
        quantity: claimed.quantity,
      });
      await markProcessing(
        claimed.id, result.externalOrderId, result.startCount, result.remains, result.progressPercent, null, providerId,
      );
      const full = await getOrderRow(orderNumber);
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
