import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, DM_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const display = Bricolage_Grotesque({ subsets: ['latin'], variable: '--font-display-src', display: 'swap' });
const sans = DM_Sans({ subsets: ['latin'], variable: '--font-sans-src', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-mono-src', display: 'swap' });

export const metadata: Metadata = {
  title: 'CardSocial — Boost de visibilité réseaux sociaux · Orange Money & MTN MoMo',
  description:
    'Plateforme francophone de boost de visibilité sur Facebook, TikTok, Instagram et YouTube. Paiement direct Orange Money et MTN Mobile Money avec suivi en temps réel.',
  openGraph: {
    title: 'CardSocial — Boost de visibilité réseaux sociaux',
    description:
      'Commandez des vues, abonnés et interactions sur Facebook, TikTok, Instagram et YouTube en FCFA via Orange Money et MTN MoMo.',
    type: 'website',
    locale: 'fr_FR',
  },
  twitter: { card: 'summary_large_image' },
};

export const viewport: Viewport = { width: 'device-width', initialScale: 1 };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fr" className={`${display.variable} ${sans.variable} ${mono.variable}`}>
      <body className="bg-white text-[#09090B] antialiased selection:bg-[#F97316] selection:text-white">
        {children}
      </body>
    </html>
  );
}
