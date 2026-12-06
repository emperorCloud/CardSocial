'use client';

import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useState } from 'react';
import { Menu, X } from 'lucide-react';
import { PlatformIcon } from './PlatformIcon';
import { cn } from './ui';
import { PLATFORM_PAGES } from '@/lib/site';
import { PLATFORM_LABELS, type Platform } from '@/types/cardsocial';

const LINKS = [
  { href: '/tarifs', label: 'Tarifs' },
  { href: '/#fonctionnement', label: 'Comment ça marche' },
  { href: '/suivi', label: 'Suivre ma commande' },
];

export function Navbar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header
      className={cn(
        'sticky top-0 z-50 transition-all duration-300',
        scrolled || open ? 'border-b border-white/8 bg-ink-950/80 backdrop-blur-xl' : 'border-b border-transparent',
      )}
    >
      <div className="container-x flex h-[68px] items-center justify-between gap-6">
        <Link href="/" aria-label="CardSocial — accueil" className="shrink-0">
          <Image src="/brand/logo.png" alt="CardSocial" width={142} height={40} priority className="h-10 w-auto" />
        </Link>

        <nav aria-label="Navigation principale" className="hidden items-center gap-1 lg:flex">
          {LINKS.map((l) => {
            const active = pathname === l.href;
            return (
              <Link
                key={l.href}
                href={l.href}
                className={cn(
                  'rounded-lg px-3.5 py-2 text-sm font-medium transition',
                  active ? 'text-white' : 'text-zinc-400 hover:text-white',
                )}
              >
                {l.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <Link href="/commander" className="btn btn-primary btn-sm">
            Commander
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="menu-mobile"
          aria-label={open ? 'Fermer le menu' : 'Ouvrir le menu'}
          className="flex h-11 w-11 items-center justify-center rounded-xl border border-white/10 bg-white/5 text-white lg:hidden"
        >
          {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {open && (
        <div id="menu-mobile" className="fixed inset-x-0 top-[68px] bottom-0 overflow-y-auto bg-ink-950/98 backdrop-blur-xl lg:hidden">
          <div className="container-x flex flex-col gap-8 py-8">
            <nav aria-label="Menu mobile" className="flex flex-col">
              {LINKS.map((l) => (
                <Link
                  key={l.href}
                  href={l.href}
                  className="border-b border-white/8 py-4 font-display text-2xl font-semibold text-white"
                >
                  {l.label}
                </Link>
              ))}
            </nav>
            <div>
              <p className="eyebrow mb-4">Plateformes</p>
              <div className="grid grid-cols-2 gap-3">
                {(Object.keys(PLATFORM_PAGES) as Platform[]).map((p) => (
                  <Link key={p} href={`/${PLATFORM_PAGES[p].slug}`} className="card flex items-center gap-3 p-4 text-sm font-semibold">
                    <PlatformIcon platform={p} className="h-5 w-5 text-brand-400" />
                    {PLATFORM_LABELS[p]}
                  </Link>
                ))}
              </div>
            </div>
            <Link href="/commander" className="btn btn-primary btn-lg w-full">
              Commander maintenant
            </Link>
          </div>
        </div>
      )}
    </header>
  );
}
