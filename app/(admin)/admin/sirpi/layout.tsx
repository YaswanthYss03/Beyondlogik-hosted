import { canAdmin, getSession } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

export default async function SirpiAdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await canAdmin(await getSession(), 'sirpi'))) return <div className="adm-empty"><h1>No access</h1><p>Your account cannot manage the Sirpi contest.</p></div>;
  return children;
}
