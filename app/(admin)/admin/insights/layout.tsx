import { canAdmin, getSession } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

export default async function InsightsAdminLayout({ children }: { children: React.ReactNode }) {
  if (!(await canAdmin(await getSession(), 'insights'))) return <div className="adm-empty"><h1>No access</h1><p>Your account cannot manage Insights.</p></div>;
  return children;
}
