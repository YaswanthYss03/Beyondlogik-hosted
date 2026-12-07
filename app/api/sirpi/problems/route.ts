// Sirpi contest: GET a month's problems (?month=2026-11 (default: this month)&sort=top|new&q=&limit=&offset=),
// POST { text, place } posts one to this month's contest (signed in).
import { after } from 'next/server';
import { checkWrite, json, rateLimit, readJson, requireUser, route } from '@/lib/server/http';
import { touchActive } from '@/lib/server/users';
import { getSession } from '@/lib/server/session';
import { cleanText, isMonth, listProblems, monthNow, postProblem } from '@/lib/server/sirpi';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request) => {
  const p = new URL(req.url).searchParams;
  const s = await getSession();
  const m = p.get('month');
  return json(await listProblems({
    month: isMonth(m) && m <= monthNow() ? m : monthNow(),
    sort: p.get('sort') === 'new' ? 'new' : 'top', q: cleanText(p.get('q'), 60),
    limit: Math.min(50, Math.max(1, Number(p.get('limit')) || 30)), offset: Math.max(0, Number(p.get('offset')) || 0), uid: s?.uid,
  }));
});

export const POST = route(async (req: Request) => {
  checkWrite(req);
  const s = await requireUser();
  rateLimit('sirpi-post:' + s.uid, 10, 5);
  const item = await postProblem(s, await readJson(req, 4096));
  after(() => touchActive(s.uid));
  return json({ item }, 201);
});
