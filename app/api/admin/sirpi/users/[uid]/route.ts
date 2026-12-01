// Admin · one participant: totals, problems with their rank, votes cast, wins, month by month, and a timeline.
import { json, requireAdmin, route } from '@/lib/server/http';
import { sirpiUser } from '@/lib/server/sirpi-metrics';

export const dynamic = 'force-dynamic';

export const GET = route(async (_req: Request, { params }: { params: Promise<{ uid: string }> }) => {
  await requireAdmin('sirpi');
  return json(await sirpiUser(decodeURIComponent((await params).uid)));
});
