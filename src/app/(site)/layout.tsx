import { Footer } from '@/components/Footer';
import { Navbar } from '@/components/Navbar';
import { WhatsAppFab } from '@/components/WhatsAppFab';
import { getPublicCatalog } from '@/lib/catalog';
import { PLACEHOLDER_WHATSAPP } from '@/lib/seed';

export const dynamic = 'force-dynamic';

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const { settings } = await getPublicCatalog();
  const phone = settings.adminWhatsapp;
  // Pas de bouton WhatsApp tant que le numéro est celui de démonstration.
  const whatsapp = phone && phone !== PLACEHOLDER_WHATSAPP ? phone : undefined;
  return (
    <>
      <a
        href="#contenu"
        className="sr-only z-[60] rounded-lg bg-white px-4 py-2 text-sm font-semibold text-black focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Aller au contenu
      </a>
      <Navbar />
      <main id="contenu">{children}</main>
      <Footer whatsapp={whatsapp} />
      {whatsapp && <WhatsAppFab phone={whatsapp} />}
    </>
  );
}
