import { isAdminAuthenticated } from '@/lib/auth';
import { AdminDashboard } from '@/components/AdminDashboard';

export const instant = false;

export default async function AdminPage() {
  const authenticated = await isAdminAuthenticated();
  return <AdminDashboard initialAuth={authenticated} />;
}
