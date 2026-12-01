// Delete a comment: its author, or an Insights admin.
import { checkWrite, json, requireUser, route } from '@/lib/server/http';
import { canAdmin } from '@/lib/server/session';
import { deleteComment } from '@/lib/server/insights';

export const dynamic = 'force-dynamic';

export const DELETE = route(async (req: Request, { params }: { params: Promise<{ slug: string; id: string }> }) => {
  checkWrite(req);
  const s = await requireUser();
  await deleteComment((await params).id, s, await canAdmin(s, 'insights'));
  return json({ ok: true });
});
