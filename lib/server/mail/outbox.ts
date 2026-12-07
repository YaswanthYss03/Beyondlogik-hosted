/**
 * The email queue (mail_outbox): every email Sirpi ever sends is one record, keyed "<uid>:<key>", so the same email can
 * never go twice, even if the scheduler runs twice. dispatch() sends what is due, keeping to the rules:
 *   · only to people who want that kind (activity: unless turned off; news: only if they said yes), never after two
 *     bounces or a spam report
 *   · 8:00–21:00 where the person is, at most 1 a day and 3 a week (the welcome and "you won" are not counted)
 *   · stops at 90% of the mail service's daily cap and carries on the next day
 */
import { getDb } from '../db';
import type { UserDoc } from '../users';
import { KINDS, kindInfo, type Kind } from './kinds';
import { usersCol } from './prefs';
import { mailSettings, type MailSettings } from './settings';
import { renderMail, type MailData } from './templates';
import { isHardBounce, mailConfig, sendMail } from './transport';

export interface MailJob {
  _id: string; uid: string; kind: Kind; key: string; data: unknown; priority: number;
  createdAt: Date; sendAfter: Date; expiresAt?: Date;
  status: 'queued' | 'sending' | 'sent' | 'failed' | 'skipped'; reason?: string; attempts: number;
  lockedAt?: Date; sentAt?: Date; subject?: string; to?: string; messageId?: string;
}

const G = globalThis as unknown as { __blMailIdx?: Promise<unknown> };
export async function outbox() {
  const c = (await getDb()).collection<MailJob>('mail_outbox');
  G.__blMailIdx ??= c.createIndexes([
    { key: { status: 1, sendAfter: 1 }, name: 'due' },
    { key: { uid: 1, sentAt: -1 }, name: 'by_user' },
    { key: { sentAt: -1 }, name: 'sent' },
    { key: { createdAt: 1 }, name: 'ttl', expireAfterSeconds: 400 * 86400 },
  ]).catch(() => { G.__blMailIdx = undefined; });
  return c;
}

export async function enqueue<K extends Kind>(uid: string, kind: K, key: string, data: MailData[K], opts: { now?: Date; expiresAt?: Date } = {}) {
  const now = opts.now || new Date();
  try {
    await (await outbox()).insertOne({ _id: `${uid}:${key}`, uid, kind, key, data, priority: KINDS[kind].priority, createdAt: now, sendAfter: now, expiresAt: opts.expiresAt, status: 'queued', attempts: 0 });
    return true;
  } catch (e) { if ((e as { code?: number }).code === 11000) return false; throw e; }
}

const DEFAULT_TZ = () => process.env.CONTEST_TZ || 'Asia/Kolkata';
export function hourIn(tz: string | undefined, now: Date) {
  try { return Number(new Intl.DateTimeFormat('en-US', { timeZone: tz || DEFAULT_TZ(), hour: '2-digit', hourCycle: 'h23' }).format(now)); }
  catch { return Number(new Intl.DateTimeFormat('en-US', { timeZone: DEFAULT_TZ(), hour: '2-digit', hourCycle: 'h23' }).format(now)); }
}

export interface Check { ok: boolean; reason?: string; later?: boolean }
const UNCAPPED = (Object.keys(KINDS) as Kind[]).filter((k) => kindInfo(k).uncapped);

export async function canSendNow(user: Pick<UserDoc, '_id' | 'email' | 'mail'> | null, kind: Kind, now: Date, settings: MailSettings): Promise<Check> {
  const info = kindInfo(kind), no = (reason: string): Check => ({ ok: false, reason, later: false }), wait = (reason: string): Check => ({ ok: false, reason, later: true });
  if (!user?.email) return no('no account or email address');
  if (settings.off[kind]) return no('this email type is switched off');
  if (user.mail?.stopped) return no(user.mail.stopped === 'complaint' ? 'they reported an email as spam' : 'their address bounced');
  if (info.category === 'activity' && user.mail?.activity === false) return no('they turned off activity emails');
  if (info.category === 'news' && user.mail?.news !== true) return no('they have not opted in to reminders');
  if (!info.anytime) {
    const h = hourIn(user.mail?.tz, now);
    if (h < 8 || h >= 21) return wait('night where they are');
  }
  if (!info.uncapped) {
    const c = await outbox(), q = { uid: user._id, status: 'sent' as const, kind: { $nin: UNCAPPED } };
    if (await c.countDocuments({ ...q, sentAt: { $gt: new Date(+now - 22 * 3600_000) } })) return wait('already emailed today');
    if (await c.countDocuments({ ...q, sentAt: { $gt: new Date(+now - 7 * 86400_000) } }) >= 3) return wait('already three emails this week');
  }
  return { ok: true };
}

export type DispatchResult = { sent: number; failed: number; skipped: number; queued: number };

export async function dispatch(now = new Date(), max = 60): Promise<DispatchResult> {
  const out: DispatchResult = { sent: 0, failed: 0, skipped: 0, queued: 0 };
  const cfg = mailConfig(), settings = await mailSettings(), c = await outbox();
  if (settings.enabled && cfg.mode !== 'unset') {
    await c.updateMany({ status: 'sending', lockedAt: { $lt: new Date(+now - 10 * 60_000) } }, { $set: { status: 'queued' } }); // a run that died
    const today = await c.countDocuments({ status: 'sent', sentAt: { $gt: new Date(+now - 86400_000) } });
    let budget = Math.min(max, Math.floor(cfg.dailyCap * 0.9) - today);
    const users = await usersCol();
    while (budget > 0) {
      const job = await c.findOneAndUpdate({ status: 'queued', sendAfter: { $lte: now } }, { $set: { status: 'sending', lockedAt: now } }, { sort: { priority: -1, createdAt: 1 }, returnDocument: 'after' });
      if (!job) break;
      const done = (set: Partial<MailJob>) => c.updateOne({ _id: job._id }, { $set: set, $unset: { lockedAt: '' } });
      if (job.expiresAt && job.expiresAt < now) { await done({ status: 'skipped', reason: 'too late to be useful' }); out.skipped++; continue; }
      const user = await users.findOne({ _id: job.uid }, { projection: { email: 1, name: 1, mail: 1 } });
      const check = await canSendNow(user, job.kind, now, settings);
      if (!check.ok) {
        if (check.later) await done({ status: 'queued', sendAfter: new Date(+now + 30 * 60_000), reason: check.reason });
        else { await done({ status: 'skipped', reason: check.reason }); out.skipped++; }
        continue;
      }
      try {
        const m = renderMail(job.kind, job.data as never, { uid: job.uid, firstName: String(user!.name || '').trim().split(/\s+/)[0] || '' });
        const messageId = await sendMail({ to: user!.email, ...m });
        await done({ status: 'sent', sentAt: now, subject: m.subject, to: user!.email, messageId, reason: '' });
        // "keep emailing you?": reminders stop now, and come back only if they press yes
        if (job.kind === 'inactive_90') await users.updateOne({ _id: job.uid }, { $set: { 'mail.news': false, 'mail.newsAt': now } });
        out.sent++; budget--;
      } catch (e) {
        const attempts = job.attempts + 1, hard = isHardBounce(e), reason = (e as Error).message.slice(0, 300);
        if (hard) await bounced(job.uid, 'bounce');
        if (hard || attempts >= 3) { await done({ status: 'failed', attempts, reason }); out.failed++; }
        else await done({ status: 'queued', attempts, reason, sendAfter: new Date(+now + attempts * 15 * 60_000) });
        if (!hard && /ECONN|ETIMEDOUT|EAUTH|Invalid login|ENOTFOUND/i.test(`${(e as { code?: string }).code} ${reason}`)) break; // the service is down: try later
      }
    }
  }
  out.queued = await c.countDocuments({ status: 'queued' });
  return out;
}

/** a bounce (stop after the second) or a spam report (stop at once) */
export async function bounced(uid: string, kind: 'bounce' | 'complaint') {
  const users = await usersCol();
  if (kind === 'complaint') { await users.updateOne({ _id: uid }, { $set: { 'mail.stopped': 'complaint' } }); return; }
  const u = await users.findOneAndUpdate({ _id: uid }, { $inc: { 'mail.bounces': 1 } }, { returnDocument: 'after', projection: { mail: 1 } });
  if ((u?.mail?.bounces || 0) >= 2) await users.updateOne({ _id: uid }, { $set: { 'mail.stopped': 'bounce' } });
}
