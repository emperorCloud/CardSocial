import type { Metadata } from 'next';
import { AdminApp } from '@/components/AdminApp';

export const dynamic = 'force-dynamic';

// Page accessible uniquement via l'URL secrète définie par ADMIN_PATH (voir src/proxy.ts).
export const metadata: Metadata = {
  title: 'Espace privé',
  robots: { index: false, follow: false, nocache: true, googleBot: { index: false, follow: false } },
};

export default function AdminPage() {
  return <AdminApp />;
}
