import type { Metadata } from 'next';
import { AppShell } from '@/components/AppShell';
import { getPublicCatalog } from '@/lib/catalog';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Commander un boost — CardSocial' };

export default async function Page({ searchParams }: { searchParams: Promise<{ service?: string }> }) {
  const { service } = await searchParams;
  const { services, settings } = await getPublicCatalog();
  return (
    <AppShell route="order" initialServices={services} initialSettings={settings} serviceId={(service ?? '').trim()} />
  );
}
