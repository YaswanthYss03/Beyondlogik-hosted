// Reactions on one insight: GET counts (+ mine), POST { type } toggles mine (signed in; type null removes it).
import { checkWrite, json, rateLimit, readJson, requireUser, route } from '@/lib/server/http';
import { getSession } from '@/lib/server/session';
import { react, reactionState } from '@/lib/server/insights';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ slug: string }> };

export const GET = route(async (_req: Request, { params }: Ctx) => json(await reactionState((await params).slug, (await getSession())?.uid)));

export const POST = route(async (req: Request, { params }: Ctx) => {
  checkWrite(req);
  const s = await requireUser();
  rateLimit('react:' + s.uid, 30, 10);
  const { type = null } = await readJson<{ type?: string | null }>(req, 1024);
  return json(await react((await params).slug, s, type));
});
