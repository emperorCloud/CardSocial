import { AppShell } from '@/components/AppShell';
import { getPublicCatalog } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export default async function Page() {
  const { services, settings } = await getPublicCatalog();
  return <AppShell route="home" initialServices={services} initialSettings={settings} />;
}
