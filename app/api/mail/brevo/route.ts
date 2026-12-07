// Brevo webhook (Brevo → Transactional → Settings → Webhooks):  https://…/api/mail/brevo?key=<MAIL_WEBHOOK_SECRET>
// with the events Hard bounce, Invalid email, Blocked, Spam and Unsubscribed. Two bounces or a spam report stop all
// email to that person; Brevo's own "unsubscribe" turns their emails off here too.
import { timingSafeEqual } from 'node:crypto';
import { json, readJson, route, HttpError } from '@/lib/server/http';
import { bounced } from '@/lib/server/mail/outbox';
import { setPrefs, usersCol } from '@/lib/server/mail/prefs';
import { hasDb } from '@/lib/server/db';

export const dynamic = 'force-dynamic';

const allowed = (req: Request) => {
  const secret = process.env.MAIL_WEBHOOK_SECRET || '';
  const got = new URL(req.url).searchParams.get('key') || '';
  if (secret.length < 16) return false;
  const a = Buffer.from(secret), b = Buffer.from(got);
  return a.length === b.length && timingSafeEqual(a, b);
};

export const POST = route(async (req: Request) => {
  if (!allowed(req)) throw new HttpError(401, 'not allowed');
  if (!hasDb()) return json({ ok: true });
  const body = await readJson<unknown>(req, 64 * 1024);
  const events = (Array.isArray(body) ? body : [body]) as { event?: string; email?: string }[];
  const users = await usersCol();
  for (const e of events.slice(0, 100)) {
    const event = String(e?.event || '').toLowerCase().replace(/[_\s]/g, ''), email = String(e?.email || '').trim().toLowerCase();
    if (!email) continue;
    const u = await users.findOne({ email: { $in: [email, e.email!.trim()] } }, { projection: { _id: 1 } });
    if (!u) continue;
    if (event === 'hardbounce' || event === 'invalidemail' || event === 'invalid' || event === 'blocked') await bounced(u._id, 'bounce');
    else if (event === 'spam' || event === 'complaint') await bounced(u._id, 'complaint');
    else if (event === 'unsubscribed' || event === 'unsubscribe') await setPrefs(u._id, { activity: false, news: false });
  }
  return json({ ok: true });
});
