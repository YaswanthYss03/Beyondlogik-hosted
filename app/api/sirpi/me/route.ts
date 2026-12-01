// Sirpi contest: who is signed in (the site-wide Google sign-in, /api/auth/session), whether they made an avatar, what
// they have left this month (problems, votes, the extra vote for sharing) and their share code.
// A signed-in check also marks today's visit as signed in, for the admin's numbers.
import { after } from 'next/server';
import { json, route } from '@/lib/server/http';
import { getSession } from '@/lib/server/session';
import { findUser } from '@/lib/server/users';
import { participantState, refCodeFor } from '@/lib/server/sirpi';
import { recordVisit, visitHeaders } from '@/lib/server/sirpi-metrics';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request) => {
  const s = await getSession();
  if (!s) return json({ user: null });
  const h = visitHeaders(req);
  after(() => recordVisit(h, s.uid));
  const [u, quota, refCode] = await Promise.all([findUser(s.uid).catch(() => null), participantState(s.uid).catch(() => null), refCodeFor(s.uid).catch(() => null)]);
  return json({ user: { id: s.uid, name: s.name, firstName: s.name.split(/\s+/)[0], picture: s.picture, hasAvatar: !!u?.avatar, quota, refCode } });
});
