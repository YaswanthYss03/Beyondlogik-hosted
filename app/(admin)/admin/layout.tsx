// Every /admin page: signed-in Beyondlogik admins only. Others see the sign-in screen (Google via Firebase).
import { adminModules, getSession } from '@/lib/server/session';
import { hasDb } from '@/lib/server/db';
import AdminShell from '@/components/admin/AdminShell';
import AdminSignIn from '@/components/admin/AdminSignIn';

export const dynamic = 'force-dynamic';

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const s = await getSession();
  const modules = await adminModules(s);
  if (!s || !modules.length) return <AdminSignIn email={s?.email || null} />;
  return <AdminShell user={{ name: s.name, email: s.email, picture: s.picture }} modules={modules} dbReady={hasDb()}>{children}</AdminShell>;
}
