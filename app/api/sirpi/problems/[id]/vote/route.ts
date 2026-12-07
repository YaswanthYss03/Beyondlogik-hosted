// Sirpi contest: vote for a problem, or take the vote back (signed in; not your own problem).
import { after } from 'next/server';
import { checkWrite, json, rateLimit, requireUser, route } from '@/lib/server/http';
import { touchActive } from '@/lib/server/users';
import { toggleVote } from '@/lib/server/sirpi';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  checkWrite(req);
  const s = await requireUser();
  rateLimit('sirpi-vote:' + s.uid, 60, 20);
  const r = await toggleVote(s, (await params).id);
  after(() => touchActive(s.uid));
  return json(r);
});
