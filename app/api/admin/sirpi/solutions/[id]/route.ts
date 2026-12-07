// Admin · one solution: PATCH { status: 'pending' | 'staged' | 'declined', note? }, DELETE.
import { after } from 'next/server';
import { checkWrite, json, readJson, requireAdmin, route } from '@/lib/server/http';
import { onSolutionStaged } from '@/lib/server/mail/events';
import { deleteSolution, setSolutionStatus } from '@/lib/server/sirpi-solutions';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export const PATCH = route(async (req: Request, { params }: Ctx) => {
  checkWrite(req);
  await requireAdmin('sirpi');
  const b = await readJson<{ status?: string; note?: string }>(req, 2048);
  const { id } = await params;
  await setSolutionStatus(id, b.status, b.note);
  if (b.status === 'staged') after(() => onSolutionStaged(id)); // emails the builder and the problem's author, once
  return json({ ok: true });
});

export const DELETE = route(async (req: Request, { params }: Ctx) => {
  checkWrite(req);
  await requireAdmin('sirpi');
  await deleteSolution((await params).id);
  return json({ ok: true });
});
