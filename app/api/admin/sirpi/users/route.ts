// Admin · everyone who has taken part in the Sirpi contest, with their totals.
import { json, requireAdmin, route } from '@/lib/server/http';
import { sirpiUsers } from '@/lib/server/sirpi-metrics';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  await requireAdmin('sirpi');
  return json({ users: await sirpiUsers() });
});
