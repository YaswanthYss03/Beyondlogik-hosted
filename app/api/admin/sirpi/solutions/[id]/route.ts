// Admin · one solution: PATCH { status: 'pending' | 'staged' | 'declined', note? }, DELETE.
import { checkWrite, json, readJson, requireAdmin, route } from '@/lib/server/http';
import { deleteSolution, setSolutionStatus } from '@/lib/server/sirpi-solutions';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req: Request, { params }: Ctx) => {
  checkWrite(req);
  await requireAdmin('sirpi');
  const b = await readJson<{ status?: string; note?: string }>(req, 2048);
  await setSolutionStatus((await params).id, b.status, b.note);
  return json({ ok: true });
});

export const DELETE = route(async (req: Request, { params }: Ctx) => {
  checkWrite(req);
  await requireAdmin('sirpi');
  await deleteSolution((await params).id);
  return json({ ok: true });
});
