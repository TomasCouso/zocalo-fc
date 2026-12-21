import type { Metadata } from 'next';
import { connection } from 'next/server';
import { getAdminSessionExpiry } from '@/lib/auth';
import { AdminDashboard } from '@/components/AdminDashboard';

export const instant = false;

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  // La validez de la sesión depende de la hora actual: siempre en request time.
  await connection();
  const expiresAt = await getAdminSessionExpiry();
  return <AdminDashboard initialExpiresAt={expiresAt} />;
}
