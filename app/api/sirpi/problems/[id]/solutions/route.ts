// Sirpi contest: send in a solution built for a problem (signed in): { title, summary, url, credit? }.
// It is reviewed by the team; the best are staged on the contest page with credit (lib/server/sirpi-solutions.ts).
import { after } from 'next/server';
import { checkWrite, json, rateLimit, readJson, requireUser, route } from '@/lib/server/http';
import { touchActive } from '@/lib/server/users';
import { submitSolution } from '@/lib/server/sirpi-solutions';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: Request, { params }: { params: Promise<{ id: string }> }) => {
  checkWrite(req);
  const s = await requireUser();
  rateLimit('sirpi-solution:' + s.uid, 6, 3);
  const r = await submitSolution(s, (await params).id, await readJson(req, 8192));
  after(() => touchActive(s.uid));
  return json(r, 201);
});
