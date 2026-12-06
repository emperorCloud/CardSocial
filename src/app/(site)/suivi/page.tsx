import type { Metadata } from 'next';
import { TrackingView } from '@/components/TrackingView';
import { getPublicCatalog } from '@/lib/catalog';
import { PLACEHOLDER_WHATSAPP } from '@/lib/seed';

export const dynamic = 'force-dynamic';

export const metadata: Metadata = {
  title: 'Suivre ma commande',
  description: 'Suivez en direct l’avancement de votre commande CardSocial avec votre code de suivi.',
  alternates: { canonical: '/suivi' },
  robots: { index: false, follow: true },
};

export default async function SuiviPage({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  const { settings } = await getPublicCatalog();
  const whatsapp = settings.adminWhatsapp && settings.adminWhatsapp !== PLACEHOLDER_WHATSAPP ? settings.adminWhatsapp : undefined;
  return (
    <section className="container-x py-12 lg:py-16">
      <div className="mx-auto mb-8 max-w-3xl">
        <p className="eyebrow">Suivi</p>
        <h1 className="section-title mt-3">Où en est ma commande ?</h1>
        <p className="section-lead">Entrez le code reçu après votre commande (CS-XXXXXXXX).</p>
      </div>
      <TrackingView initialCode={(code ?? '').trim().toUpperCase().slice(0, 20)} whatsapp={whatsapp} />
    </section>
  );
}
