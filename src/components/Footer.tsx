import Image from 'next/image';
import Link from 'next/link';
import { PlatformIcon } from './PlatformIcon';
import { PLATFORM_PAGES } from '@/lib/site';
import { PLATFORM_LABELS, buildWhatsAppUrl, type Platform } from '@/types/cardsocial';

export function Footer({ whatsapp }: { whatsapp?: string }) {
  return (
    <footer className="mt-24 border-t border-white/8 bg-ink-900/60">
      <div className="container-x grid gap-12 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <Image src="/brand/logo.png" alt="CardSocial" width={156} height={44} className="h-11 w-auto" />
          <p className="mt-5 max-w-xs text-sm leading-relaxed text-zinc-400">
            Boost de visibilité pour vos réseaux sociaux. Tarifs en FCFA, paiement Orange Money et MTN MoMo, suivi en direct.
          </p>
          {whatsapp && (
            <a
              href={buildWhatsAppUrl(whatsapp, 'Bonjour CardSocial, j’ai une question.')}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-ghost btn-sm mt-6"
            >
              Nous écrire sur WhatsApp
            </a>
          )}
        </div>

        <div>
          <p className="eyebrow mb-4">Plateformes</p>
          <ul className="space-y-3 text-sm">
            {(Object.keys(PLATFORM_PAGES) as Platform[]).map((p) => (
              <li key={p}>
                <Link href={`/${PLATFORM_PAGES[p].slug}`} className="inline-flex items-center gap-2 text-zinc-400 transition hover:text-white">
                  <PlatformIcon platform={p} className="h-4 w-4" />
                  {PLATFORM_LABELS[p]}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <p className="eyebrow mb-4">Boutique</p>
          <ul className="space-y-3 text-sm text-zinc-400">
            <li><Link href="/commander" className="transition hover:text-white">Commander</Link></li>
            <li><Link href="/tarifs" className="transition hover:text-white">Tarifs FCFA</Link></li>
            <li><Link href="/suivi" className="transition hover:text-white">Suivre ma commande</Link></li>
          </ul>
        </div>

        <div>
          <p className="eyebrow mb-4">Informations</p>
          <ul className="space-y-3 text-sm text-zinc-400">
            <li><Link href="/conditions" className="transition hover:text-white">Conditions de service</Link></li>
            <li><Link href="/#faq" className="transition hover:text-white">Questions fréquentes</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/8">
        <div className="container-x flex flex-col gap-2 py-6 text-xs text-zinc-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} CardSocial. Tous droits réservés.</p>
          <p>Service indépendant, non affilié à TikTok, Meta ou YouTube.</p>
        </div>
      </div>
    </footer>
  );
}
