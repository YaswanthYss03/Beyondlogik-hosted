/**
 * What the scheduler does every few minutes (POST /api/cron/mail, or "Run now" in the admin): decide the winner of a
 * month that just ended, then look for what is due and queue it, then send. One run at a time. Nothing happens while
 * emails are switched off, so switching them on never releases a backlog.
 *   votes     the first vote within minutes, milestones, otherwise one bundle a day after 18:00; close race
 *   winner    the automatic winner (a winner picked by hand is emailed with the button in the admin)
 *   calendar  new month (1st–3rd, from 9:00), last day: "posting closes" (8:00) or "voting ends" (18:00)
 *   lifecycle (hourly) no post or vote 2 days after signing up; 7, 30 and 90 days inactive
 * Problems keep what was already told about them in `mailed`, so each vote is reported once.
 */
import { ObjectId } from 'mongodb';
import { cld } from '@/lib/markdown';
import { getDb, hasDb } from '../db';
import type { UserDoc } from '../users';
import { dayKey } from '../sirpi-metrics';
import { addMonths, closesAt, finalizeMonths, monthLabel, monthNow, participantState, postingClosesAt, prizeFor, publicPrize, refCodeFor, sirpiSettings, type PublicPrize } from '../sirpi';
import type { Kind } from './kinds';
import { canSendNow, dispatch, enqueue, hourIn, outbox } from './outbox';
import { usersCol } from './prefs';
import { mailSettings, settingsCol, type MailSettings } from './settings';
import type { Problem } from './templates';

interface Mailed { votes: number; first?: boolean; top1?: boolean; top5?: boolean; milestones?: number[]; race?: boolean }
interface ProblemRow { _id: ObjectId; month: string; text: string; uid: string; authorName: string; votes: number; status: string; createdAt: Date; mailed?: Mailed }

const problems = async () => (await getDb()).collection<ProblemRow>('sirpi_problems');
const DAY = 86400_000;
const MILESTONES = [25, 10, 5];

export const prizeText = (p: PublicPrize) => (!p ? null : p.type === 'cash' ? p.label : `the ${p.name}`);
/** a goody's photo for the email (cash and unannounced prizes have none) */
export const prizeImage = (p: PublicPrize) => (p?.type === 'goody' ? cld(p.image, 520) : null);
const prizeInfo = (p: PublicPrize) => ({ prize: prizeText(p), prizeImage: prizeImage(p) });
const shortName = (name: string) => { const [a, b] = String(name).trim().split(/\s+/); return b ? `${a} ${b[0]}.` : a; };
const asProblem = (p: ProblemRow, extra: Partial<Problem> = {}): Problem => ({ id: String(p._id), text: p.text, votes: p.votes, author: shortName(p.authorName), ...extra });

/** a month's visible problems, best first (as on the site: ties go to the earlier post) */
const ranked = async (month: string) => (await problems()).find({ month, status: 'visible' }).sort({ votes: -1, createdAt: 1 }).limit(5000).toArray();
const topOf = async (month: string, k: number) => (await ranked(month)).filter((p) => p.votes > 0).slice(0, k).map((p) => asProblem(p));

/** the date and hour in the contest's time zone */
function contestClock(now: Date) {
  const f = new Intl.DateTimeFormat('en-CA', { timeZone: process.env.CONTEST_TZ || 'Asia/Kolkata', day: '2-digit', hour: '2-digit', hourCycle: 'h23' });
  const p = Object.fromEntries(f.formatToParts(now).map((x) => [x.type, x.value]));
  const month = monthNow(now);
  const [y, m] = month.split('-').map(Number);
  return { month, day: Number(p.day), hour: Number(p.hour), lastDay: new Date(Date.UTC(y, m, 0)).getUTCDate() };
}

/** at the first switch-on: today's votes count as already told, so nothing old is emailed */
export async function baselineProblems(now = new Date()) {
  const rows = await ranked(monthNow(now));
  if (!rows.length) return;
  await (await problems()).bulkWrite(rows.map((p, i) => ({
    updateOne: { filter: { _id: p._id }, update: { $set: { mailed: { votes: p.votes, first: p.votes > 0, milestones: MILESTONES.filter((m) => p.votes >= m), top1: i === 0 && rows.length >= 3 && p.votes >= 3, top5: i < 5 && rows.length > 5 && p.votes >= 2 } } } },
  })));
}

/** people from before "last active" was kept: worked out once from their sign-ins, visits, posts and votes */
async function backfillActive() {
  const users = await usersCol(), db = await getDb();
  const missing = await users.find({ lastActiveAt: { $exists: false } }, { projection: { lastLoginAt: 1, createdAt: 1 } }).limit(500).toArray();
  for (const u of missing) {
    const [visit, post, vote] = await Promise.all([
      db.collection<{ at: Date; uid?: string }>('sirpi_visits').find({ uid: u._id }).sort({ at: -1 }).limit(1).next(),
      db.collection<{ createdAt: Date; uid: string }>('sirpi_problems').find({ uid: u._id }).sort({ createdAt: -1 }).limit(1).next(),
      db.collection<{ createdAt: Date; uid: string }>('sirpi_votes').find({ uid: u._id }).sort({ createdAt: -1 }).limit(1).next(),
    ]);
    const last = Math.max(...[u.lastLoginAt, u.createdAt, visit?.at, post?.createdAt, vote?.createdAt].map((d) => (d ? +d : 0)));
    await users.updateOne({ _id: u._id }, { $set: { lastActiveAt: new Date(last || Date.now()) } });
  }
}

// ── winner ──
export async function queueWinner(month: string, problemId: string, now = new Date()) {
  const p = ObjectId.isValid(problemId) ? await (await problems()).findOne({ _id: new ObjectId(problemId), month }) : null;
  if (!p) return false;
  const s = await sirpiSettings();
  const prize = s.winnerLog?.[month]?.prize ?? prizeFor(month, s);
  return enqueue(p.uid, 'winner', `winner:${month}:${problemId}`, { monthLabel: monthLabel(month), problem: asProblem(p), ...prizeInfo(prize), cash: prize?.type === 'cash' }, { now, expiresAt: new Date(+now + 14 * DAY) });
}
async function scanWinners(now: Date, mail: MailSettings) {
  const s = await sirpiSettings();
  for (const [month, log] of Object.entries(s.winnerLog || {})) {
    if (!log.auto || s.winners[month] !== log.problemId) continue;
    if (!mail.launchedAt || +new Date(log.at) < +mail.launchedAt || +now - +new Date(log.at) > 7 * DAY) continue;
    await queueWinner(month, log.problemId, now);
  }
}

// ── votes ──
async function scanVotes(now: Date, mail: MailSettings) {
  const month = monthNow(now);
  const rows = await ranked(month);
  const total = rows.length;
  const rankOf = new Map(rows.map((p, i) => [String(p._id), i + 1]));
  const users = await usersCol(), pc = await problems();
  const load = (uid: string) => users.findOne({ _id: uid }, { projection: { email: 1, mail: 1 } }) as Promise<UserDoc | null>;

  // what is new, by author
  type News = { p: ProblemRow; rank: number; delta: number; first: boolean; milestone: null | { type: 'votes'; n: number } | { type: 'top1' } | { type: 'top5' }; next: Mailed };
  const byAuthor = new Map<string, News[]>();
  for (const p of rows) {
    const m: Mailed = p.mailed || { votes: 0 };
    const delta = p.votes - m.votes;
    if (delta <= 0) continue;
    const rank = rankOf.get(String(p._id))!;
    const top1 = rank === 1 && total >= 3 && p.votes >= 3 && !m.top1;
    const crossed = MILESTONES.find((x) => p.votes >= x && m.votes < x && !m.milestones?.includes(x));
    const top5 = rank <= 5 && total > 5 && p.votes >= 2 && !m.top5;
    const next: Mailed = { ...m, votes: p.votes, first: true, top1: m.top1 || top1, top5: m.top5 || top5, milestones: [...new Set([...(m.milestones || []), ...MILESTONES.filter((x) => p.votes >= x)])] };
    const list = byAuthor.get(p.uid) || [];
    list.push({ p, rank, delta, first: !m.first, next, milestone: top1 ? { type: 'top1' } : crossed ? { type: 'votes', n: crossed } : top5 ? { type: 'top5' } : null });
    byAuthor.set(p.uid, list);
  }

  const mark = (list: News[]) => pc.bulkWrite(list.map((x) => ({ updateOne: { filter: { _id: x.p._id }, update: { $set: { mailed: x.next } } } })));
  for (const [uid, list] of byAuthor) {
    list.sort((a, b) => Number(!!b.milestone) - Number(!!a.milestone) || Number(b.first) - Number(a.first) || b.p.votes - a.p.votes);
    const head = list[0];
    const kind: Kind = head.milestone ? 'milestone' : head.first ? 'votes_first' : 'votes_digest';
    const user = await load(uid);
    const check = await canSendNow(user, kind, now, mail);
    if (!check.ok) { if (!check.later) await mark(list); continue; } // switched off: don't save it up
    if (kind === 'votes_digest' && hourIn(user?.mail?.tz, now) < 18) continue; // bundle the day's votes
    const items = list.map((x) => asProblem(x.p, { delta: x.delta, rank: x.rank, total }));
    const ref = await refCodeFor(uid);
    const standing = { leader: rows[0]?.votes || 0, daysLeft: Math.max(0, Math.ceil((+closesAt(month) - +now) / DAY)) };
    const key = `votes:${month}:${Math.floor(+now / 60_000)}`, opts = { now, expiresAt: new Date(+now + 20 * 3600_000) };
    if (kind === 'milestone') await enqueue(uid, kind, key, { items, milestone: head.milestone!, ref, ...standing }, opts);
    else await enqueue(uid, kind, key, { items, ref, ...standing }, opts);
    await mark(list);
  }

  // the last three days: a few votes behind first place
  const end = closesAt(month);
  const daysLeft = Math.ceil((+end - +now) / DAY);
  if (daysLeft > 3 || daysLeft < 1 || rows.length < 2 || !rows[0].votes) return;
  for (let i = 1; i < Math.min(3, rows.length); i++) {
    const p = rows[i], gap = rows[0].votes - p.votes;
    if (!p.votes || gap < 1 || gap > 3 || p.mailed?.race || p.uid === rows[0].uid) continue;
    const check = await canSendNow(await load(p.uid), 'close_race', now, mail);
    if (!check.ok) continue;
    await enqueue(p.uid, 'close_race', `race:${month}:${p._id}`, { problem: asProblem(p, { rank: i + 1, total }), gap, daysLeft, ref: await refCodeFor(p.uid) }, { now, expiresAt: end });
    await pc.updateOne({ _id: p._id }, { $set: { 'mailed.race': true, 'mailed.votes': p.votes } });
  }
}

// ── calendar ──
const optedIn = async () => (await usersCol()).find({ 'mail.news': true, 'mail.stopped': { $exists: false } }, { projection: { _id: 1 } }).limit(20000).toArray();
/** each calendar email is queued once; `calendar` in the settings remembers which */
async function once(key: string, fn: () => Promise<void>) {
  const col = await settingsCol();
  const field = `calendar.${key.replace(/\./g, '_')}`;
  if (await col.findOne({ _id: 'sirpi_mail', [field]: { $exists: true } } as never)) return;
  await fn();
  await col.updateOne({ _id: 'sirpi_mail' }, { $set: { [field]: new Date() } });
}

async function scanCalendar(now: Date) {
  const { month, day, hour, lastDay } = contestClock(now);
  const s = await sirpiSettings();
  if (day <= 3 && hour >= 9) {
    await once(`month:${month}`, async () => {
      const last = addMonths(month, -1);
      const winnerId = s.winners[last];
      const w = winnerId && ObjectId.isValid(winnerId) ? await (await problems()).findOne({ _id: new ObjectId(winnerId) }) : null;
      const data = { monthLabel: monthLabel(month), ...prizeInfo(publicPrize(s)), lastLabel: monthLabel(last), winner: w ? asProblem(w) : null, top: await topOf(last, 5), postLimit: s.postLimit, voteLimit: s.voteLimit };
      const expiresAt = new Date(+now + (4 - day) * DAY);
      for (const u of await optedIn()) await enqueue(u._id, 'month_open', `month:${month}`, data, { now, expiresAt });
    });
  }
  if (day !== lastDay) return;
  const posted = async (uid: string) => (await problems()).countDocuments({ uid, month }, { limit: 1 });
  if (hour >= 8 && +now < +postingClosesAt(month)) {
    await once(`lastpost:${month}`, async () => {
      const top = await topOf(month, 3), prize = prizeInfo(publicPrize(s));
      for (const u of await optedIn()) {
        if (await posted(u._id)) continue;
        const q = await participantState(u._id, month, s);
        await enqueue(u._id, 'last_day_post', `lastpost:${month}`, { monthLabel: monthLabel(month), ...prize, votesLeft: Math.max(0, q.voteAllowance - q.votesUsed), top }, { now, expiresAt: postingClosesAt(month) });
      }
    });
  }
  if (hour >= 18) {
    await once(`lastvote:${month}`, async () => {
      const top = await topOf(month, 3);
      for (const u of await optedIn()) {
        if (!(await posted(u._id))) continue;
        const q = await participantState(u._id, month, s);
        const left = q.voteAllowance - q.votesUsed;
        if (left > 0) await enqueue(u._id, 'last_day_vote', `lastvote:${month}`, { monthLabel: monthLabel(month), votesLeft: left, top }, { now, expiresAt: closesAt(month) });
      }
    });
  }
}

// ── lifecycle ──
async function scanLifecycle(now: Date) {
  const month = monthNow(now), s = await sirpiSettings(), db = await getDb(), users = await usersCol();
  const top = await topOf(month, 3), prize = prizeInfo(publicPrize(s)), expiresAt = new Date(+now + 3 * DAY);
  const base = { 'mail.news': true, 'mail.stopped': { $exists: false } };

  // signed up 2–6 days ago, no post and no vote yet
  if (top.length) {
    const fresh = await users.find({ ...base, createdAt: { $gte: new Date(+now - 6 * DAY), $lte: new Date(+now - 2 * DAY) } }, { projection: { _id: 1 } }).limit(5000).toArray();
    for (const u of fresh) {
      if (await db.collection('sirpi_problems').countDocuments({ uid: u._id }, { limit: 1 }) || await db.collection('sirpi_votes').countDocuments({ uid: u._id }, { limit: 1 })) continue;
      await enqueue(u._id, 'nudge_new', 'nudge', { monthLabel: monthLabel(month), top }, { now, expiresAt });
    }
  }

  // 7, 30 and 90 days without a visit, post or vote (each once per quiet spell)
  const quiet = await users.find({ ...base, lastActiveAt: { $lte: new Date(+now - 7 * DAY), $gte: new Date(+now - 120 * DAY) } }, { projection: { lastActiveAt: 1 } }).limit(5000).toArray();
  for (const u of quiet) {
    const days = (+now - +u.lastActiveAt!) / DAY, since = dayKey(u.lastActiveAt!);
    if (days >= 90) await enqueue(u._id, 'inactive_90', `in90:${since}`, {}, { now, expiresAt });
    else if (days >= 30 && days < 45) await enqueue(u._id, 'inactive_30', `in30:${since}`, { monthLabel: monthLabel(month), ...prize, top }, { now, expiresAt });
    else if (days >= 7 && days < 14) {
      const key = `in7:${since}`;
      if (await (await outbox()).countDocuments({ _id: `${u._id}:${key}` }, { limit: 1 })) continue;
      const mine = (await (await problems()).find({ uid: u._id, month, status: 'visible' }).sort({ votes: -1 }).limit(3).toArray()).map((p) => asProblem(p));
      const newCount = await (await problems()).countDocuments({ status: 'visible', createdAt: { $gt: u.lastActiveAt! } });
      if (!top.length && !mine.length && !newCount) continue;
      await enqueue(u._id, 'inactive_7', key, { newCount, top, mine }, { now, expiresAt });
    }
  }
}

/** one run of the scheduler (`now` can be given for tests) */
export async function runMailTick(now = new Date()) {
  if (!hasDb()) return { paused: 'no database' as const };
  const mail = await mailSettings();
  if (!mail.enabled) return { paused: 'emails are switched off' as const };
  const col = await settingsCol();
  const lock = await col.updateOne({ _id: 'sirpi_mail', $or: [{ lockedUntil: { $exists: false } }, { lockedUntil: { $lt: now } }] }, { $set: { lockedUntil: new Date(+now + 4 * 60_000) } });
  if (!lock.modifiedCount) return { busy: true as const };
  try {
    await backfillActive();
    await finalizeMonths();
    await scanWinners(now, mail);
    await scanVotes(now, mail);
    await scanCalendar(now);
    if (!mail.lastLifecycle || +now - +mail.lastLifecycle > 55 * 60_000) {
      await scanLifecycle(now);
      await col.updateOne({ _id: 'sirpi_mail' }, { $set: { lastLifecycle: now } });
    }
    const result = await dispatch(now);
    await col.updateOne({ _id: 'sirpi_mail' }, { $set: { lastTick: now, lastResult: result } });
    return result;
  } catch (e) {
    await col.updateOne({ _id: 'sirpi_mail' }, { $set: { lastTick: now, lastResult: { sent: 0, failed: 0, skipped: 0, queued: 0, error: (e as Error).message.slice(0, 300) } } });
    throw e;
  } finally {
    await col.updateOne({ _id: 'sirpi_mail' }, { $unset: { lockedUntil: '' } });
  }
}
