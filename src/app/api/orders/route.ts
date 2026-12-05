import { query } from '@/lib/db';
import { HttpError, isUniqueViolation, json, readJson, safe, str } from '@/lib/http';
import { generateOrderNumber, getServiceRow, getStoredSettings } from '@/lib/orders';
import { rateLimit } from '@/lib/rate-limit';
import { PLACEHOLDER_NUMBERS } from '@/lib/seed';
import { intInRange, validateTargetLink, validateTransactionRef, validateWhatsapp } from '@/lib/validators';
import { calculatePriceFcfa, type PaymentMethod } from '@/types/cardsocial';

export async function POST(req: Request) {
  return safe(async () => {
    await rateLimit(req, 'order', 10, 3600);
    const body = await readJson(req);

    const method = str(body.paymentMethod, 20) as PaymentMethod;
    if (method !== 'ORANGE_MONEY' && method !== 'MTN_MOMO') throw new HttpError(400, 'Moyen de paiement invalide.');

    const service = await getServiceRow(str(body.serviceId, 80));
    if (!service || !service.is_active) throw new HttpError(400, 'Service indisponible.');

    const quantity = intInRange(body.quantity, service.min_quantity, service.max_quantity, 'La quantité');
    const targetLink = validateTargetLink(str(body.targetLink), service.platform);
    const transactionRef = validateTransactionRef(str(body.transactionRef, 80));
    const whatsapp = validateWhatsapp(str(body.customerWhatsapp, 30));
    const receiptUrl = str(body.receiptUrl, 500);

    // Tant que les numéros marchands sont ceux de démonstration, on refuse les commandes.
    const settings = await getStoredSettings();
    const merchant = method === 'ORANGE_MONEY' ? settings.omMerchantNumber : settings.momoMerchantNumber;
    if (!merchant || PLACEHOLDER_NUMBERS.includes(merchant)) {
      throw new HttpError(503, 'Le paiement par ce moyen n’est pas encore ouvert. Contactez-nous sur WhatsApp.');
    }

    // Le reçu doit avoir été téléversé via /api/upload (pas d'URL arbitraire).
    const receipt = await query<{ sha256: string }>(`SELECT sha256 FROM receipts WHERE url = $1`, [receiptUrl]);
    if (receipt.length === 0) throw new HttpError(400, 'Capture de paiement invalide : téléversez-la à nouveau.');

    const amount = calculatePriceFcfa(quantity, service.rate_per_1000_fcfa);

    for (let attempt = 0; attempt < 5; attempt++) {
      const orderNumber = generateOrderNumber();
      try {
        await query(
          `INSERT INTO orders (order_number, service_id, service_name, platform, category, tier, target_link,
             quantity, amount_fcfa, payment_method, transaction_ref, receipt_url, receipt_sha256, customer_whatsapp)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
          [orderNumber, service.id, service.name, service.platform, service.category, service.tier, targetLink,
           quantity, amount, method, transactionRef, receiptUrl, receipt[0].sha256, whatsapp],
        );
        return json({ orderNumber, amountFcfa: amount }, 201);
      } catch (err) {
        if (isUniqueViolation(err, 'orders_ref_active_uq')) {
          throw new HttpError(409, 'Cette référence de transaction est déjà associée à une commande.');
        }
        if (isUniqueViolation(err, 'orders_receipt_active_uq')) {
          throw new HttpError(409, 'Cette capture de paiement a déjà été utilisée pour une commande.');
        }
        if (isUniqueViolation(err, 'orders_order_number_key')) continue; // collision de code : on retente
        throw err;
      }
    }
    throw new HttpError(500, 'Impossible de générer un code de suivi. Réessayez.');
  });
}
