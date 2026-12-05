import type { Metadata } from 'next';
import { AppShell } from '@/components/AppShell';
import { getPublicCatalog } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Suivi de commande — CardSocial' };

export default async function Page({ searchParams }: { searchParams: Promise<{ code?: string }> }) {
  const { code } = await searchParams;
  const { services, settings } = await getPublicCatalog();
  return (
    <AppShell
      route="tracking"
      initialServices={services}
      initialSettings={settings}
      trackingCode={(code ?? '').trim().toUpperCase().slice(0, 20)}
    />
  );
}
