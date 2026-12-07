// Admin · Sirpi emails. GET: status, switches and the send log. PUT { enabled } or { kind, on }.
// POST { action: 'preview' | 'test', kind } | { action: 'run' } | { action: 'winner', month }.
import { checkWrite, json, rateLimit, readJson, requireAdmin, route, HttpError } from '@/lib/server/http';
import { emailWinner, mailStatus, previewMail, testMail, updateMailSettings } from '@/lib/server/mail/admin';
import { runMailTick } from '@/lib/server/mail/scheduler';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  await requireAdmin('sirpi');
  return json(await mailStatus());
});

export const PUT = route(async (req: Request) => {
  checkWrite(req);
  await requireAdmin('sirpi');
  return json(await updateMailSettings(await readJson(req, 1024)));
});

export const POST = route(async (req: Request) => {
  checkWrite(req);
  const admin = await requireAdmin('sirpi');
  const b = await readJson<{ action?: string; kind?: string; month?: string }>(req, 1024);
  if (b.action === 'preview') return json(await previewMail(b.kind, admin));
  if (b.action === 'test') { rateLimit('mail-test:' + admin.uid, 6, 4); return json(await testMail(b.kind, admin)); }
  if (b.action === 'run') return json({ result: await runMailTick() });
  if (b.action === 'winner') return json(await emailWinner(b.month));
  throw new HttpError(400, 'unknown action');
});
