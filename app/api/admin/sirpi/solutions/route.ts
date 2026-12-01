// Admin · solutions sent in for contest problems (pending, staged, declined).
import { json, requireAdmin, route } from '@/lib/server/http';
import { adminSolutions } from '@/lib/server/sirpi-solutions';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  await requireAdmin('sirpi');
  return json({ solutions: await adminSolutions() });
});
