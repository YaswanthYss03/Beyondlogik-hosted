// Admin · one comment: PATCH { status: 'visible' | 'hidden' }, DELETE.
import { checkWrite, json, readJson, requireAdmin, route } from '@/lib/server/http';
import { deleteComment, setCommentStatus } from '@/lib/server/insights';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req: Request, { params }: Ctx) => {
  checkWrite(req);
  await requireAdmin('insights');
  const { status } = await readJson<{ status?: string }>(req, 1024);
  await setCommentStatus((await params).id, status);
  return json({ ok: true });
});

export const DELETE = route(async (req: Request, { params }: Ctx) => {
  checkWrite(req);
  const s = await requireAdmin('insights');
  await deleteComment((await params).id, s, true);
  return json({ ok: true });
});
