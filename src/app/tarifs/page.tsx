import type { Metadata } from 'next';
import { AppShell } from '@/components/AppShell';
import { getPublicCatalog } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Tarifs FCFA — CardSocial' };

export default async function Page() {
  const { services, settings } = await getPublicCatalog();
  return <AppShell route="pricing" initialServices={services} initialSettings={settings} />;
}
