// Sirpi contest: vote for a problem, or take the vote back (signed in; not your own problem).
import { checkWrite, json, rateLimit, requireUser, route } from '@/lib/server/http';
import { toggleVote } from '@/lib/server/sirpi';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  checkWrite(req);
  const s = await requireUser();
  rateLimit('sirpi-vote:' + s.uid, 60, 20);
  return json(await toggleVote(s, (await params).id));
});
