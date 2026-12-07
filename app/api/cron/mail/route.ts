// The Sirpi email scheduler: call every 5 minutes with  Authorization: Bearer <CRON_SECRET>  (cron-job.org, Render
// cron or Hostinger cron; EMAIL-SETUP.md). Safe to call twice: one run at a time, and no email goes twice.
// For testing the calendar emails only (outside production, or with MAIL_TEST_CLOCK=1): ?now=<ISO date>.
import { timingSafeEqual } from 'node:crypto';
import { json, route, HttpError } from '@/lib/server/http';
import { runMailTick } from '@/lib/server/mail/scheduler';

export const dynamic = 'force-dynamic';
export const maxDuration = 120;

const allowed = (req: Request) => {
  const secret = process.env.CRON_SECRET || '';
  const got = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (secret.length < 16) return false;
  const a = Buffer.from(secret), b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
};

export const POST = route(async (req: Request) => {
  if (!allowed(req)) throw new HttpError(401, 'not allowed');
  const test = process.env.NODE_ENV !== 'production' || process.env.MAIL_TEST_CLOCK === '1' ? new URL(req.url).searchParams.get('now') : null;
  return json(await runMailTick(test ? new Date(test) : new Date()));
});
