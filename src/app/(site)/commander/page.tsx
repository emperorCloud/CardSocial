import type { Metadata } from 'next';
import { OrderWizard } from '@/components/OrderWizard';
import { getPublicCatalog } from '@/lib/catalog';
import { PLACEHOLDER_NUMBERS, PLACEHOLDER_WHATSAPP } from '@/lib/seed';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Commander — abonnés, vues, likes en FCFA',
  description: 'Passez votre commande en quelques minutes : choisissez le service, payez par Orange Money ou MTN MoMo et suivez la livraison.',
  alternates: { canonical: '/commander' },
};

export default async function CommanderPage({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { service } = await searchParams;
  const { services, settings } = await getPublicCatalog();
  const ok = (n: string) => !!n && !PLACEHOLDER_NUMBERS.includes(n);
  const whatsapp = settings.adminWhatsapp && settings.adminWhatsapp !== PLACEHOLDER_WHATSAPP ? settings.adminWhatsapp : undefined;

  return (
    <section className="container-x py-10 lg:py-14">
      <div className="mb-8">
        <p className="eyebrow">Commande</p>
        <h1 className="section-title mt-3">Passez votre commande.</h1>
      </div>
      <OrderWizard
        services={services}
        settings={settings}
        initialServiceId={(service ?? '').trim()}
        paymentReady={{ ORANGE_MONEY: ok(settings.omMerchantNumber), MTN_MOMO: ok(settings.momoMerchantNumber) }}
        whatsapp={whatsapp}
      />
    </section>
  );
}
