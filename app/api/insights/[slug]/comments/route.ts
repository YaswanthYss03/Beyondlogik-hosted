// Comments on one insight: GET lists the visible ones, POST adds one (signed in).
import { checkWrite, json, rateLimit, readJson, requireUser, route } from '@/lib/server/http';
import { canAdmin, getSession } from '@/lib/server/session';
import { addComment, listComments } from '@/lib/server/insights';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ slug: string }> };

export const GET = route(async (_req: Request, { params }: Ctx) => {
  const s = await getSession();
  return json({ comments: await listComments((await params).slug, s?.uid) });
});

export const POST = route(async (req: Request, { params }: Ctx) => {
  checkWrite(req);
  const s = await requireUser();
  rateLimit('comment:' + s.uid, 6, 4);
  const { text } = await readJson<{ text?: string }>(req, 16 * 1024);
  return json({ comment: await addComment((await params).slug, s, text, await canAdmin(s, 'insights')) }, 201);
});
