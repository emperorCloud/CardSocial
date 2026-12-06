import type { Metadata } from 'next';
import { JsonLd } from '@/components/JsonLd';
import { PricingExplorer } from '@/components/PricingExplorer';
import { getPublicCatalog } from '@/lib/catalog';
import { siteUrl } from '@/lib/site';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Tarifs en FCFA — abonnés, vues, likes TikTok, Instagram, Facebook, YouTube',
  description:
    'Tous nos tarifs en FCFA pour 1 000 abonnés, vues, likes et commentaires. Gammes Économique, Standard (garantie 30 jours) et Premium. Paiement Orange Money et MTN MoMo.',
  alternates: { canonical: '/tarifs' },
};

export default async function TarifsPage() {
  const { services } = await getPublicCatalog();
  const base = siteUrl();
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Tarifs CardSocial',
          itemListElement: services.map((s, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: {
              '@type': 'Service',
              name: s.name,
              description: s.description,
              provider: { '@type': 'Organization', name: 'CardSocial', url: base },
              offers: {
                '@type': 'Offer',
                price: s.ratePer1000Fcfa,
                priceCurrency: 'XAF',
                url: `${base}/commander?service=${encodeURIComponent(s.id)}`,
                availability: 'https://schema.org/InStock',
              },
            },
          })),
        }}
      />
      <section className="container-x pb-8 pt-14 lg:pt-20">
        <p className="eyebrow">Tarifs</p>
        <h1 className="section-title mt-3 max-w-3xl">Des prix clairs, en FCFA.</h1>
        <p className="section-lead">
          Tarifs affichés pour 1 000 unités. Le montant exact de votre commande est calculé avant le paiement.
        </p>
        <div className="mt-10">
          <PricingExplorer services={services} />
        </div>
      </section>
    </>
  );
}
