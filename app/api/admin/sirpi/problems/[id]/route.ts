// Admin · one contest problem: GET (with everyone who voted for it), PATCH { status: 'visible' | 'hidden' }, DELETE (with its votes).
import { checkWrite, json, readJson, requireAdmin, route } from '@/lib/server/http';
import { adminProblemDetail, deleteProblem, setProblemStatus } from '@/lib/server/sirpi';

export const dynamic = 'force-dynamic';
type Ctx = { params: Promise<{ id: string }> };

export const GET = route(async (_req: Request, { params }: Ctx) => {
  await requireAdmin('sirpi');
  return json(await adminProblemDetail((await params).id));
});

export const PATCH = route(async (req: Request, { params }: Ctx) => {
  checkWrite(req);
  await requireAdmin('sirpi');
  await setProblemStatus((await params).id, (await readJson<{ status?: string }>(req, 1024)).status);
  return json({ ok: true });
});

export const DELETE = route(async (req: Request, { params }: Ctx) => {
  checkWrite(req);
  await requireAdmin('sirpi');
  await deleteProblem((await params).id);
  return json({ ok: true });
});
