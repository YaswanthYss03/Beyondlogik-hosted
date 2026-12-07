/** The admin's Emails page (/admin/sirpi/emails): status, switches, send log, preview, test and the winner email. */
import { HttpError } from '../http';
import type { Session } from '../session';
import { sirpiSettings, isMonth, monthLabel, publicPrize } from '../sirpi';
import { KINDS, isKind, kindInfo, type Kind } from './kinds';
import { inlineLogos } from './logo';
import { dispatch, outbox } from './outbox';
import { usersCol } from './prefs';
import { baselineProblems, prizeImage, queueWinner } from './scheduler';
import { mailSettings, settingsCol } from './settings';
import { renderMail, sampleData } from './templates';
import { mailConfig, sendMail } from './transport';

export async function mailStatus() {
  const cfg = mailConfig(), s = await mailSettings(), c = await outbox(), users = await usersCol();
  const day = new Date(Date.now() - 86400_000);
  const [log, sentDay, queued, total, optedIn, activityOff, stopped] = await Promise.all([
    c.find({}, { projection: { data: 0 } }).sort({ createdAt: -1 }).limit(100).toArray(),
    c.countDocuments({ status: 'sent', sentAt: { $gt: day } }),
    c.countDocuments({ status: 'queued' }),
    users.countDocuments(),
    users.countDocuments({ 'mail.news': true }),
    users.countDocuments({ 'mail.activity': false }),
    users.countDocuments({ 'mail.stopped': { $exists: true } }),
  ]);
  return {
    config: { mode: cfg.mode, host: cfg.host, port: cfg.port, from: cfg.from, dailyCap: cfg.dailyCap, cronReady: (process.env.CRON_SECRET || '').length >= 16, webhookReady: (process.env.MAIL_WEBHOOK_SECRET || '').length >= 16 },
    enabled: s.enabled, launchedAt: s.launchedAt?.toISOString() || null, lastTick: s.lastTick?.toISOString() || null, lastResult: s.lastResult || null,
    sentDay, queued,
    people: { total, optedIn, activityOff, stopped },
    kinds: (Object.keys(KINDS) as Kind[]).map((k) => ({ kind: k, ...kindInfo(k), on: !s.off[k] })),
    log: log.map((j) => ({ id: j._id, kind: j.kind, label: kindInfo(j.kind)?.label || j.kind, to: j.to || '', subject: j.subject || '', status: j.status, reason: j.reason || '', at: (j.sentAt || j.createdAt).toISOString() })),
  };
}

export async function updateMailSettings(patch: { enabled?: unknown; kind?: unknown; on?: unknown }) {
  const col = await settingsCol();
  if (typeof patch.enabled === 'boolean') {
    if (patch.enabled) {
      if (mailConfig().mode === 'unset') throw new HttpError(400, 'add the SMTP settings first (SMTP_USER and SMTP_PASS)');
      const s = await mailSettings();
      if (!s.launchedAt) {
        await baselineProblems(); // today's votes count as already told: nothing old goes out
        await col.updateOne({ _id: 'sirpi_mail' }, { $set: { launchedAt: new Date() } }, { upsert: true });
      }
    }
    await col.updateOne({ _id: 'sirpi_mail' }, { $set: { enabled: patch.enabled } }, { upsert: true });
  }
  if (patch.kind !== undefined) {
    if (!isKind(patch.kind) || typeof patch.on !== 'boolean') throw new HttpError(400, 'unknown email type');
    await col.updateOne({ _id: 'sirpi_mail' }, patch.on ? { $unset: { [`off.${patch.kind}`]: '' } } : { $set: { [`off.${patch.kind}`]: true } }, { upsert: true });
  }
  return mailStatus();
}

/** sample content, with this month's real prize photo */
const sample = async (kind: Kind, admin: Session) => renderMail(kind, sampleData(kind, prizeImage(publicPrize(await sirpiSettings()))) as never, { uid: admin.uid, firstName: admin.name.split(/\s+/)[0] });

export async function previewMail(kind: unknown, admin: Session) {
  if (!isKind(kind)) throw new HttpError(400, 'unknown email type');
  const m = await sample(kind, admin);
  return { subject: m.subject, html: inlineLogos(m.html) };
}
/** a sample of one kind to the signed-in admin only */
export async function testMail(kind: unknown, admin: Session) {
  if (!isKind(kind)) throw new HttpError(400, 'unknown email type');
  if (mailConfig().mode === 'unset') throw new HttpError(400, 'add the SMTP settings first (SMTP_USER and SMTP_PASS)');
  const m = await sample(kind, admin);
  try { await sendMail({ to: admin.email, ...m, subject: `[Test] ${m.subject}` }); }
  catch (e) { throw new HttpError(502, `the mail service refused it: ${(e as Error).message.slice(0, 200)}`); }
  return { to: admin.email };
}

/** the winner email for a winner picked or confirmed by hand (the automatic winner gets it by itself) */
export async function emailWinner(month: unknown) {
  if (!isMonth(month)) throw new HttpError(400, 'month must look like 2026-11');
  if (!(await mailSettings()).enabled) throw new HttpError(400, 'emails are switched off (Emails page)');
  const id = (await sirpiSettings()).winners[month];
  if (!id) throw new HttpError(404, `no winner is marked for ${monthLabel(month)}`);
  const queued = await queueWinner(month, id);
  if (!queued) throw new HttpError(409, 'this winner was already emailed (see the Emails page)');
  const r = await dispatch(new Date(), 10);
  return { sent: r.sent > 0 };
}
