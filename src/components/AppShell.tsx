'use client';

import { useCallback, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ErrorBoundary } from './ErrorBoundary';
import { AppRoute, Navbar } from './Navbar';
import { HomePage } from './HomePage';
import { OrderPage } from './OrderPage';
import { PricingPage } from './PricingPage';
import { TrackingPage } from './TrackingPage';
import { AdminPage } from './AdminPage';
import type { PublicService, PublicSettings } from '@/types/cardsocial';

interface AppShellProps {
  route: AppRoute;
  initialServices: PublicService[];
  initialSettings: PublicSettings;
  trackingCode?: string;
  serviceId?: string;
}

function routeUrl(route: AppRoute, options?: { code?: string; serviceId?: string }): string {
  switch (route) {
    case 'order':
      return options?.serviceId ? `/commander?service=${encodeURIComponent(options.serviceId)}` : '/commander';
    case 'pricing':
      return '/tarifs';
    case 'tracking':
      return options?.code ? `/suivi?code=${encodeURIComponent(options.code)}` : '/suivi';
    case 'admin':
      return '/admin';
    default:
      return '/';
  }
}

export function AppShell({
  route,
  initialServices,
  initialSettings,
  trackingCode = '',
  serviceId = '',
}: AppShellProps) {
  const router = useRouter();
  const [services, setServices] = useState<PublicService[]>(initialServices);
  const [settings, setSettings] = useState<PublicSettings>(initialSettings);

  const fetchPublicData = useCallback(async () => {
    try {
      const [svcRes, setRes] = await Promise.all([fetch('/api/services'), fetch('/api/settings')]);
      if (svcRes.ok) {
        const d = (await svcRes.json()) as { services?: PublicService[] };
        if (Array.isArray(d.services)) setServices(d.services);
      }
      if (setRes.ok) {
        const d = (await setRes.json()) as { settings?: PublicSettings };
        if (d.settings) setSettings(d.settings);
      }
    } catch {
      // on garde l'état courant
    }
  }, []);

  const navigate = (next: AppRoute, options?: { code?: string; serviceId?: string }) => {
    router.push(routeUrl(next, options));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen flex flex-col bg-white text-[#09090B]">
        <Navbar currentRoute={route} onNavigate={(r) => navigate(r)} />

        <main className="flex-1">
          {route === 'home' && (
            <HomePage
              services={services}
              onNavigate={(r) => navigate(r)}
              onSelectService={(id) => navigate('order', { serviceId: id })}
            />
          )}
          {route === 'order' && (
            <OrderPage
              services={services}
              settings={settings}
              preselectedServiceId={serviceId}
              onOpenTracking={(code) => navigate('tracking', { code })}
            />
          )}
          {route === 'pricing' && (
            <PricingPage services={services} onSelectService={(id) => navigate('order', { serviceId: id })} />
          )}
          {route === 'tracking' && <TrackingPage initialCode={trackingCode} settings={settings} />}
          {route === 'admin' && <AdminPage onPublicDataRefresh={() => void fetchPublicData()} />}
        </main>

        <footer className="border-t border-zinc-200 bg-white">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-zinc-500">
            <div className="flex items-center gap-3">
              <span className="font-display font-bold text-sm text-[#09090B]">
                Card<span className="text-[#F97316]">Social</span>
              </span>
              <span aria-hidden="true">·</span>
              <span>Boost réseaux sociaux en FCFA · Orange Money &amp; MTN Mobile Money</span>
            </div>
            <div className="flex flex-wrap items-center gap-5">
              {(
                [
                  ['home', 'Accueil'],
                  ['order', 'Commander'],
                  ['pricing', 'Tarifs FCFA'],
                  ['tracking', 'Suivi'],
                ] as const
              ).map(([r, label]) => (
                <button key={r} type="button" onClick={() => navigate(r)} className="hover:text-[#09090B] cursor-pointer">
                  {label}
                </button>
              ))}
            </div>
          </div>
        </footer>
      </div>
    </ErrorBoundary>
  );
}
