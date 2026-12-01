// Admin · all comments (filter: ?status=visible|hidden&insight=<slug>&q=<text>).
import { json, requireAdmin, route } from '@/lib/server/http';
import { adminListComments } from '@/lib/server/insights';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request) => {
  await requireAdmin('insights');
  const p = new URL(req.url).searchParams;
  return json({ comments: await adminListComments({ status: p.get('status') || undefined, insight: p.get('insight') || undefined, q: p.get('q') || undefined }) });
});
