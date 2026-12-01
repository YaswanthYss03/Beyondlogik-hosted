// Sirpi contest: this month, its calendar (posting closes at noon on the last day, the winner is announced at midnight),
// the prize, the limits, the latest winner and staged solutions. Each call is one visit to the Sirpi page for the
// admin's visitor numbers (counted after the response; see lib/server/sirpi-metrics.ts).
import { after } from 'next/server';
import { json, route } from '@/lib/server/http';
import { getSession } from '@/lib/server/session';
import { closesAt, finalizeMonths, latestWinner, monthLabel, monthNow, phaseOf, postingClosesAt, publicPrize, sirpiSettings } from '@/lib/server/sirpi';
import { stagedSolutions } from '@/lib/server/sirpi-solutions';
import { recordVisit, visitHeaders } from '@/lib/server/sirpi-metrics';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request) => {
  await finalizeMonths().catch((e) => console.error('[sirpi] finalize', e));
  const month = monthNow();
  const [s, me, winner, solutions] = await Promise.all([sirpiSettings(), getSession(), latestWinner().catch(() => null), stagedSolutions({ limit: 6 }).catch(() => [])]);
  const h = visitHeaders(req);
  after(() => recordVisit(h, me?.uid));
  const signIn = !!(process.env.NEXT_PUBLIC_FIREBASE_API_KEY && (process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID));
  return json({
    signIn, prize: publicPrize(s), month, monthLabel: monthLabel(month), phase: phaseOf(month),
    postingClosesAt: postingClosesAt(month).toISOString(), closesAt: closesAt(month).toISOString(),
    postLimit: s.postLimit, voteLimit: s.voteLimit, shareBonus: s.shareBonus, lastWinner: winner, solutions,
  });
});
