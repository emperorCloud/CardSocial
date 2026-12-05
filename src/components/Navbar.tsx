'use client';

import React from 'react';
import { ArrowUpRight } from 'lucide-react';

export type AppRoute = 'home' | 'order' | 'pricing' | 'tracking' | 'admin';

interface NavbarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
}

export const Navbar: React.FC<NavbarProps> = ({ currentRoute, onNavigate }) => {
  const linkClass = (route: AppRoute) =>
    `whitespace-nowrap shrink-0 transition-colors cursor-pointer pb-0.5 border-b-2 ${
      currentRoute === route
        ? 'text-[#09090B] font-semibold border-[#F97316]'
        : 'text-zinc-600 hover:text-[#09090B] border-transparent'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-zinc-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => onNavigate('home')}
          className="text-xl font-extrabold tracking-tight text-[#09090B] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#F97316] rounded"
        >
          Card<span className="text-[#F97316]">Social</span>
        </button>

        {/* Zone 2: 5 concise single-line page navigation links */}
        <nav
          aria-label="Navigation principale"
          className="hidden md:flex items-center gap-7 text-sm font-medium"
        >
          <button type="button" onClick={() => onNavigate('home')} className={linkClass('home')}>
            Accueil
          </button>
          <button type="button" onClick={() => onNavigate('order')} className={linkClass('order')}>
            Commander
          </button>
          <button type="button" onClick={() => onNavigate('pricing')} className={linkClass('pricing')}>
            Tarifs FCFA
          </button>
          <button type="button" onClick={() => onNavigate('tracking')} className={linkClass('tracking')}>
            Suivi commande
          </button>
          <button type="button" onClick={() => onNavigate('admin')} className={linkClass('admin')}>
            Administration
          </button>
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          {currentRoute === 'order' ? (
            <button
              type="button"
              onClick={() => onNavigate('tracking')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#09090B] text-white text-sm font-semibold hover:bg-zinc-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Suivre un code
              <ArrowUpRight className="w-4 h-4 text-[#FACC15]" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('order')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#F97316] text-white text-sm font-semibold hover:bg-orange-600 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Lancer un boost
              <ArrowUpRight className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Compact mobile navigation row */}
      <div className="md:hidden border-t border-zinc-100 px-3 py-2 flex items-center justify-between gap-2 overflow-x-auto">
        {(
          [
            { id: 'home', label: 'Accueil' },
            { id: 'order', label: 'Commander' },
            { id: 'pricing', label: 'Tarifs' },
            { id: 'tracking', label: 'Suivi' },
            { id: 'admin', label: 'Admin' },
          ] as const
        ).map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onNavigate(item.id)}
            className={`text-xs font-semibold whitespace-nowrap shrink-0 px-2.5 py-1 rounded-md ${
              currentRoute === item.id
                ? 'bg-[#09090B] text-white'
                : 'text-zinc-600 hover:text-[#09090B]'
            }`}
          >
            {item.label}
          </button>
        ))}
      </div>
    </header>
  );
};
