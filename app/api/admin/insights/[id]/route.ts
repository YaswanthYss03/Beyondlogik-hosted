// Admin · one insight: GET, PUT (save), DELETE (with its comments and reactions).
import { checkWrite, json, readJson, requireAdmin, route } from '@/lib/server/http';
import { adminGetInsight, deleteInsight, updateInsight } from '@/lib/server/insights';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req: Request, { params }: Ctx) => { await requireAdmin('insights'); return json({ insight: await adminGetInsight((await params).id) }); });

export const PUT = route(async (req: Request, { params }: Ctx) => {
  checkWrite(req);
  const s = await requireAdmin('insights');
  return json({ insight: await updateInsight((await params).id, await readJson(req), s) });
});

export const DELETE = route(async (req: Request, { params }: Ctx) => {
  checkWrite(req);
  await requireAdmin('insights');
  await deleteInsight((await params).id);
  return json({ ok: true });
});
