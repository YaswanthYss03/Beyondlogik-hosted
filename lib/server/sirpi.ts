/**
 * Sirpi contest, the monthly Stupid Problem Prize (server only), on MongoDB with the site's own Google sign-in
 * (lib/server/session.ts). Replaces the separate backend/sirpi (Firestore) service.
 *
 * Collections
 *   sirpi_problems  { month, text, norm, place, uid, authorName, authorPicture, votes, status, createdAt }
 *                   unique (month, norm): the same problem twice in a month is refused (vote for it instead)
 *   sirpi_votes     { _id: "<problemId>:<uid>", problemId, uid, month, createdAt }: one vote per person per problem
 *   sirpi_quota     { _id: "<month>:<uid>", count }: problems posted this month (postLimit per person)
 *   sirpi_vote_quota { _id: "<month>:<uid>", used }: votes in use this month (voteLimit, + shareBonus once a friend opened their link)
 *   sirpi_referrals { _id: "<month>:<sharer>:<visitor>", month, sharer, visitor, at }: friends who opened someone's share link
 *   sirpi_solutions solutions people built for posted problems (lib/server/sirpi-solutions.ts)
 *   site_settings   { _id: 'sirpi', prizeType: 'cash' | 'goody', cashAmount, goody: { name, image }, postLimit, voteLimit, shareBonus,
 *                     winners: { "<month>": problemId }, winnerLog: { "<month>": { problemId, uid, prize, at, auto? } },
 *                     prizeLog: { "<month>": prize } (the prize as set during that month), finalized: { "<month>": at } }
 *   sirpi_visits    { _id: "<day>:<hash>", day, uid?, at }: one per visitor per day (lib/server/sirpi-metrics.ts)
 * The rules hold under concurrent requests through unique keys and conditional updates, without transactions.
 *
 * The calendar (CONTEST_TZ, default Asia/Kolkata): a contest runs for a calendar month. Posting closes at 12:00 noon on
 * the last day; voting goes on until midnight, when the problem with the most votes becomes the winner automatically
 * (months from AUTO_WINNERS_FROM on; the admin can overrule). Terms: app/(site)/sirpi/terms/page.tsx.
 */
import { ObjectId } from 'mongodb';
import { getDb, hasDb } from './db';
import { HttpError } from './http';
import type { Session } from './session';
import { PROBLEM_MAX } from '@/lib/sirpi/limits';

interface ProblemDoc { _id: ObjectId; month: string; text: string; norm: string; place: string; uid: string; authorName: string; authorPicture: string | null; votes: number; status: 'visible' | 'hidden'; createdAt: Date }
interface VoteDoc { _id: string; problemId: string; uid: string; month: string; createdAt: Date }
interface QuotaDoc { _id: string; count: number }
interface VoteQuotaDoc { _id: string; used: number }
interface ReferralDoc { _id: string; month: string; sharer: string; visitor: string; at: Date }
export interface SirpiSettings {
  _id: 'sirpi'; prizeType: 'cash' | 'goody'; cashAmount: number | null; goody: { name: string; image: string };
  /** problems a person may post a month */ postLimit: number;
  /** votes a person may cast a month (each on a different problem) */ voteLimit: number;
  /** extra votes that month once a friend opens their share link */ shareBonus: number;
  winners: Record<string, string>;
  winnerLog?: Record<string, WinnerLog>;
  prizeLog?: Record<string, PublicPrize>;
  finalized?: Record<string, Date>;
  /** the Sirpi popup on the home page (components/sirpi/SirpiPromo.tsx): on unless switched off */
  promo?: boolean;
  maxPerMonth?: number; // before December 2026: problems per person (now postLimit)
  prize?: string; // before cash/goody: free text, still read as the cash label
}
export interface WinnerLog { problemId: string; uid: string; prize: PublicPrize; at: Date; auto?: boolean }
/** from this month on, the winner is chosen automatically at midnight on the last day (earlier months were marked by hand) */
const AUTO_WINNERS_FROM = () => (isMonth(process.env.SIRPI_AUTO_WINNERS_FROM) ? process.env.SIRPI_AUTO_WINNERS_FROM : '2026-12');
/** the prize the Sirpi page shows (components/sirpi/PrizeCard.tsx) */
export type PublicPrize = null | { type: 'cash'; label: string } | { type: 'goody'; name: string; image: string };
const rupees = (n: number) => '₹' + n.toLocaleString('en-IN', { maximumFractionDigits: 0 });
export function publicPrize(s: SirpiSettings): PublicPrize {
  if (s.prizeType === 'goody') return s.goody.image ? { type: 'goody', name: s.goody.name || 'A special goody', image: s.goody.image } : null;
  if (s.cashAmount && s.cashAmount > 0) return { type: 'cash', label: rupees(s.cashAmount) };
  if (!s.prize) return null;
  const digits = s.prize.replace(/[,\s₹]/g, ''); // an old free-text amount like "10,000"
  return { type: 'cash', label: /^\d+$/.test(digits) ? rupees(Number(digits)) : s.prize };
}

const TZ = () => process.env.CONTEST_TZ || 'Asia/Kolkata';
const db = async () => {
  if (!hasDb()) throw new HttpError(503, 'the contest is not connected to its database yet');
  const d = await getDb();
  const g = globalThis as unknown as { __blSirpiIdx?: Promise<unknown> };
  g.__blSirpiIdx ??= Promise.all([
    d.collection('sirpi_problems').createIndexes([
      { key: { month: 1, norm: 1 }, unique: true, name: 'month_norm_unique' },
      { key: { month: 1, status: 1, votes: -1, createdAt: 1 }, name: 'month_top' },
      { key: { month: 1, status: 1, createdAt: -1 }, name: 'month_new' },
    ]),
    d.collection('sirpi_votes').createIndexes([{ key: { uid: 1, month: 1 }, name: 'by_user_month' }, { key: { problemId: 1 }, name: 'by_problem' }]),
    d.collection('sirpi_referrals').createIndexes([{ key: { sharer: 1, month: 1 }, name: 'by_sharer_month' }]),
    d.collection('users').createIndexes([{ key: { ref: 1 }, name: 'ref_unique', unique: true, partialFilterExpression: { ref: { $type: 'string' } } }]),
  ]).catch((e) => { g.__blSirpiIdx = undefined; console.error('[sirpi] index setup failed', e); });
  return d;
};
const problems = async () => (await db()).collection<ProblemDoc>('sirpi_problems');
const votes = async () => (await db()).collection<VoteDoc>('sirpi_votes');
const quota = async () => (await db()).collection<QuotaDoc>('sirpi_quota');
const voteQuota = async () => (await db()).collection<VoteQuotaDoc>('sirpi_vote_quota');
const referrals = async () => (await db()).collection<ReferralDoc>('sirpi_referrals');
const settingsCol = async () => (await db()).collection<SirpiSettings>('site_settings');
const isDup = (e: unknown) => (e as { code?: number }).code === 11000;

// ── the contest calendar ──
export function monthNow(d = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', { timeZone: TZ(), year: 'numeric', month: '2-digit' }).formatToParts(d).map((x) => [x.type, x.value]));
  return `${p.year}-${p.month}`;
}
/** when a month ends in the contest time zone */
export function closesAt(month: string) {
  const [y, m] = month.split('-').map(Number);
  const guess = Date.UTC(y, m, 1);
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ(), hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
    .formatToParts(guess).map((x) => [x.type, x.value]));
  const offset = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - guess;
  return new Date(guess - offset);
}
/** posting closes at 12:00 noon on the month's last day (12 hours before the month ends) */
export const postingClosesAt = (month: string) => new Date(+closesAt(month) - 12 * 3600_000);
/** posting: problems and votes · voting: noon to midnight on the last day, votes only · closed: a past month */
export type Phase = 'posting' | 'voting' | 'closed';
export function phaseOf(month: string, now = new Date()): Phase {
  if (month !== monthNow(now)) return 'closed';
  return +now >= +postingClosesAt(month) ? 'voting' : 'posting';
}
export const addMonths = (m: string, n: number) => { const [y, mo] = m.split('-').map(Number); const t = y * 12 + mo - 1 + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`; };
export const isMonth = (m: unknown): m is string => typeof m === 'string' && /^\d{4}-(0[1-9]|1[0-2])$/.test(m);
export const monthLabel = (month: string) => new Date(month + '-15T00:00:00Z').toLocaleString('en', { month: 'long', year: 'numeric', timeZone: 'UTC' });

// ── settings ──
export async function sirpiSettings(): Promise<SirpiSettings> {
  const base: SirpiSettings = { _id: 'sirpi', prizeType: 'cash', cashAmount: null, goody: { name: '', image: '' }, prize: process.env.PRIZE || '', postLimit: 20, voteLimit: 5, shareBonus: 1, winners: {} };
  if (!hasDb()) return base;
  const s = await (await settingsCol()).findOne({ _id: 'sirpi' });
  return {
    ...base, ...(s || {}), goody: { ...base.goody, ...(s?.goody || {}) },
    postLimit: s?.postLimit ?? base.postLimit, voteLimit: s?.voteLimit ?? base.voteLimit, shareBonus: s?.shareBonus ?? base.shareBonus,
    winners: s?.winners || {}, winnerLog: s?.winnerLog || {}, prizeLog: s?.prizeLog || {}, finalized: s?.finalized || {},
  };
}
/** the prize that was on offer in a month: the last one set during or before it (today's, if none was recorded) */
export function prizeFor(month: string, s: SirpiSettings): PublicPrize {
  const keys = Object.keys(s.prizeLog || {}).filter((k) => k <= month).sort();
  return keys.length ? s.prizeLog![keys[keys.length - 1]] : publicPrize(s);
}
const intIn = (v: unknown, lo: number, hi: number, what: string) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < lo || n > hi) throw new HttpError(400, `${what}: ${lo} to ${hi}`);
  return n;
};
export async function saveSirpiSettings(patch: { prizeType?: unknown; cashAmount?: unknown; goody?: { name?: unknown; image?: unknown }; postLimit?: unknown; voteLimit?: unknown; shareBonus?: unknown; promo?: unknown; winner?: { month?: unknown; problemId?: unknown } }) {
  const set: Record<string, unknown> = {}, unset: Record<string, ''> = {};
  if (typeof patch.promo === 'boolean') set.promo = patch.promo;
  if (patch.prizeType !== undefined) {
    if (patch.prizeType !== 'cash' && patch.prizeType !== 'goody') throw new HttpError(400, 'prize type must be cash or goody');
    set.prizeType = patch.prizeType;
    unset.prize = ''; // the old free-text prize
  }
  if (patch.cashAmount !== undefined) {
    const n = patch.cashAmount === null || patch.cashAmount === '' ? null : Number(patch.cashAmount);
    if (n !== null && (!Number.isFinite(n) || n < 1 || n > 100_00_00_000 || !Number.isInteger(n))) throw new HttpError(400, 'enter the amount in whole rupees');
    set.cashAmount = n;
  }
  if (patch.goody !== undefined) {
    const name = String(patch.goody.name ?? '').trim(), image = String(patch.goody.image ?? '').trim();
    if (name.length > 60) throw new HttpError(400, 'the goody name can be up to 60 characters');
    if (image && !/^https:\/\/res\.cloudinary\.com\//.test(image)) throw new HttpError(400, 'upload the goody image here (it is stored on Cloudinary)');
    set.goody = { name, image };
  }
  if ((set.prizeType ?? (await sirpiSettings()).prizeType) === 'goody' && set.goody && !(set.goody as { image: string }).image) {
    throw new HttpError(400, 'add the goody image');
  }
  if (patch.postLimit !== undefined) set.postLimit = intIn(patch.postLimit, 1, 50, 'problems per person a month');
  if (patch.voteLimit !== undefined) set.voteLimit = intIn(patch.voteLimit, 1, 50, 'votes per person a month');
  if (patch.shareBonus !== undefined) set.shareBonus = intIn(patch.shareBonus, 0, 5, 'extra votes for sharing');
  if (patch.winner) {
    const month = String(patch.winner.month || '');
    if (!isMonth(month)) throw new HttpError(400, 'month must look like 2026-11');
    const id = patch.winner.problemId ? String(patch.winner.problemId) : '';
    set[`finalized.${month}`] = new Date(); // decided by hand: the automatic choice no longer applies to this month
    if (id) {
      const p = ObjectId.isValid(id) ? await (await problems()).findOne({ _id: new ObjectId(id), month }, { projection: { uid: 1 } }) : null;
      if (!p) throw new HttpError(404, 'that problem is not in this month');
      set[`winners.${month}`] = id;
      // remember what they won: the prize on offer that month (it changes month to month)
      set[`winnerLog.${month}`] = { problemId: id, uid: p.uid, prize: prizeFor(month, await sirpiSettings()), at: new Date() } satisfies WinnerLog;
    } else { unset[`winners.${month}`] = ''; unset[`winnerLog.${month}`] = ''; }
  }
  const col = await settingsCol();
  await col.updateOne({ _id: 'sirpi' }, { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}) }, { upsert: true });
  const after = await sirpiSettings();
  if (patch.prizeType !== undefined || patch.cashAmount !== undefined || patch.goody !== undefined) {
    await col.updateOne({ _id: 'sirpi' }, { $set: { [`prizeLog.${monthNow()}`]: publicPrize(after) } }); // this month's prize, for its winner
    return sirpiSettings();
  }
  return after;
}

/**
 * Midnight on the last day: the problem with the most votes (at least one; ties: the earlier post) becomes the month's
 * winner, with the prize on offer that month. Runs lazily on the next request after a month closes, once per month.
 */
export async function finalizeMonths() {
  if (!hasDb()) return;
  const g = globalThis as unknown as { __blSirpiFinal?: string };
  const cur = monthNow();
  if (g.__blSirpiFinal === cur) return;
  const s = await sirpiSettings();
  for (let m = AUTO_WINNERS_FROM(); m < cur; m = addMonths(m, 1)) {
    if (s.finalized?.[m] || s.winners[m]) continue;
    const top = await (await problems()).find({ month: m, status: 'visible', votes: { $gt: 0 } }).sort({ votes: -1, createdAt: 1 }).limit(1).next();
    const set: Record<string, unknown> = { [`finalized.${m}`]: new Date() };
    if (top) {
      set[`winners.${m}`] = String(top._id);
      set[`winnerLog.${m}`] = { problemId: String(top._id), uid: top.uid, prize: prizeFor(m, s), at: new Date(), auto: true } satisfies WinnerLog;
    }
    try { await (await settingsCol()).updateOne({ _id: 'sirpi', [`finalized.${m}`]: { $exists: false } }, { $set: set }, { upsert: true }); }
    catch (e) { if (!isDup(e)) throw e; } // another request decided it first
  }
  g.__blSirpiFinal = cur;
}

/** the latest winner, for the contest page */
export async function latestWinner() {
  const [w] = await winnersList();
  if (!w) return null;
  return { month: w.month, monthLabel: w.monthLabel, id: w.problemId, text: w.text, author: shortName(w.author), picture: w.picture, votes: w.votes, prize: w.prize };
}

// ── public ──
const shortName = (name: string) => { const [a, b] = String(name).trim().split(/\s+/); return b ? `${a} ${b[0]}.` : a; };
export const cleanText = (s: unknown, max: number) => String(s ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toItem = (p: ProblemDoc, voted: Set<string>, uid?: string) => ({
  id: String(p._id), text: p.text, place: p.place, votes: p.votes, voted: voted.has(String(p._id)), mine: !!uid && p.uid === uid,
  author: { name: shortName(p.authorName), picture: p.authorPicture }, createdAt: p.createdAt.toISOString(),
});
export type ProblemItem = ReturnType<typeof toItem>;

export async function contestStats(month: string) {
  const [r] = await (await problems()).aggregate<{ problems: number; votes: number }>([
    { $match: { month, status: 'visible' } }, { $group: { _id: null, problems: { $sum: 1 }, votes: { $sum: '$votes' } } },
  ]).toArray();
  return { problems: r?.problems || 0, votes: r?.votes || 0 };
}

export async function listProblems({ sort, q, limit, offset, uid, month = monthNow() }: { sort: 'top' | 'new'; q: string; limit: number; offset: number; uid?: string; month?: string }) {
  const filter: Record<string, unknown> = { month, status: 'visible' };
  if (q) filter.$or = [{ text: { $regex: esc(q), $options: 'i' } }, { place: { $regex: esc(q), $options: 'i' } }];
  const [rows, mine, stats] = await Promise.all([
    (await problems()).find(filter).sort(sort === 'new' ? { createdAt: -1 } : { votes: -1, createdAt: 1 }).skip(offset).limit(limit + 1).toArray(),
    uid ? (await votes()).find({ uid, month }, { projection: { problemId: 1 } }).limit(5000).toArray() : Promise.resolve([]),
    contestStats(month),
  ]);
  const voted = new Set(mine.map((v) => v.problemId));
  return { items: rows.slice(0, limit).map((p) => toItem(p, voted, uid)), more: rows.length > limit, stats, month, open: month === monthNow() };
}

/** the months the public archive lists (with at least one visible problem), newest first, plus this month */
export async function publicMonths() {
  const ms = await (await problems()).distinct('month', { status: 'visible' });
  return [...new Set([monthNow(), ...ms])].sort().reverse();
}

/** visible problems for the sitemap (app/sitemap.ts), newest first */
export async function sitemapProblems(limit = 2000) {
  const rows = await (await problems()).find({ status: 'visible' }, { projection: { createdAt: 1 } }).sort({ createdAt: -1 }).limit(limit).toArray();
  return rows.map((p) => ({ id: String(p._id), lastModified: p.createdAt.toISOString() }));
}

/** where a problem stands in its month: 1 = most votes (ties: the earlier post ranks higher) */
async function rankOf(p: Pick<ProblemDoc, 'month' | 'votes' | 'createdAt'>) {
  return 1 + await (await problems()).countDocuments({ month: p.month, status: 'visible', $or: [{ votes: { $gt: p.votes } }, { votes: p.votes, createdAt: { $lt: p.createdAt } }] });
}

/** one problem for its own page: the problem, its rank, whether it won, and more from its month and its author */
export async function problemDetail(id: string, uid?: string) {
  if (!ObjectId.isValid(id)) return null;
  const pc = await problems();
  const p = await pc.findOne({ _id: new ObjectId(id), status: 'visible' });
  if (!p) return null;
  const [rank, stats, mine, settings, byAuthor, around] = await Promise.all([
    rankOf(p), contestStats(p.month),
    uid ? (await votes()).find({ uid, month: p.month }, { projection: { problemId: 1 } }).limit(5000).toArray() : Promise.resolve([]),
    sirpiSettings(),
    pc.find({ uid: p.uid, status: 'visible', _id: { $ne: p._id } }).sort({ createdAt: -1 }).limit(4).toArray(),
    pc.find({ month: p.month, status: 'visible', _id: { $ne: p._id } }).sort({ votes: -1, createdAt: 1 }).limit(5).toArray(),
  ]);
  const voted = new Set(mine.map((v) => v.problemId));
  const won = settings.winners[p.month] === id;
  const log = settings.winnerLog?.[p.month];
  return {
    item: toItem(p, voted, uid), month: p.month, monthLabel: monthLabel(p.month), open: p.month === monthNow(), closesAt: closesAt(p.month).toISOString(),
    rank, total: stats.problems, monthVotes: stats.votes, won, prize: won ? (log?.prize ?? prizeFor(p.month, settings)) : null,
    phase: phaseOf(p.month), postingClosesAt: postingClosesAt(p.month).toISOString(),
    byAuthor: byAuthor.map((x) => ({ ...toItem(x, voted, uid), month: x.month, monthLabel: monthLabel(x.month) })),
    around: around.map((x) => toItem(x, voted, uid)),
  };
}

/** every month's winner, newest first, with what they won */
export async function winnersList() {
  const s = await sirpiSettings();
  const ids = Object.values(s.winners).filter((x) => ObjectId.isValid(x)).map((x) => new ObjectId(x));
  if (!ids.length) return [];
  const rows = new Map((await (await problems()).find({ _id: { $in: ids } }).toArray()).map((p) => [String(p._id), p]));
  return Object.entries(s.winners).map(([month, id]) => {
    const p = rows.get(id);
    if (!p) return null;
    const log = s.winnerLog?.[month];
    const prize = log?.prize ?? prizeFor(month, s); // marked before prizes were recorded with winners: best known
    return { month, monthLabel: monthLabel(month), problemId: id, uid: p.uid, text: p.text, place: p.place, votes: p.votes, author: p.authorName, picture: p.authorPicture, prize, prizeType: prize?.type ?? null, at: (log?.at ?? p.createdAt).toISOString() };
  }).filter((x): x is NonNullable<typeof x> => !!x).sort((a, b) => b.month.localeCompare(a.month));
}

export async function postProblem(s: Session, input: { text?: unknown; place?: unknown }) {
  const text = cleanText(input.text, PROBLEM_MAX + 1), place = cleanText(input.place, 40);
  if (text.length < 8) throw new HttpError(400, 'tell us a little more (at least 8 characters)');
  if (text.length > PROBLEM_MAX) throw new HttpError(400, `please keep it to ${PROBLEM_MAX} characters`);
  const month = monthNow();
  if (phaseOf(month) !== 'posting') {
    throw new HttpError(403, `posting for ${monthLabel(month)} closed at 12:00 noon today. Voting is open until midnight, when the winner is announced, and posting opens again on 1 ${monthLabel(addMonths(month, 1))}`);
  }
  const { postLimit } = await sirpiSettings();
  const norm = text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  // take one from this month's quota; fails (duplicate _id on the upsert) once the person has used them all
  const q = await quota();
  try { await q.updateOne({ _id: `${month}:${s.uid}`, count: { $lt: postLimit } }, { $inc: { count: 1 } }, { upsert: true }); }
  catch (e) { if (isDup(e)) throw new HttpError(429, `you’ve posted all ${postLimit} of your problems this month, so vote for the others!`); throw e; }
  const doc: ProblemDoc = { _id: new ObjectId(), month, text, norm, place, uid: s.uid, authorName: s.name, authorPicture: s.picture, votes: 0, status: 'visible', createdAt: new Date() };
  try { await (await problems()).insertOne(doc); }
  catch (e) {
    await q.updateOne({ _id: `${month}:${s.uid}` }, { $inc: { count: -1 } }); // give the quota back
    if (isDup(e)) throw new HttpError(409, 'someone already posted this one, so vote for it instead');
    throw e;
  }
  return toItem(doc, new Set(), s.uid);
}

// ── votes: a monthly allowance ──
/** has a friend opened this person's share link this month? */
export async function shareEarned(uid: string, month = monthNow()) {
  return !!(await (await referrals()).findOne({ sharer: uid, month }, { projection: { _id: 1 } }));
}
/** votes in use this month; the counter starts from the votes already cast (before limits existed) */
async function votesUsed(uid: string, month: string) {
  const vq = await voteQuota(), _id = `${month}:${uid}`;
  const q = await vq.findOne({ _id });
  if (q) return q.used;
  const used = await (await votes()).countDocuments({ uid, month });
  try { await vq.insertOne({ _id, used }); } catch (e) { if (!isDup(e)) throw e; return (await vq.findOne({ _id }))?.used ?? used; }
  return used;
}
/** what a signed-in person has left this month */
export async function participantState(uid: string, month = monthNow(), settings?: SirpiSettings) {
  const s = settings || await sirpiSettings();
  const [posted, used, earned] = await Promise.all([(await quota()).findOne({ _id: `${month}:${uid}` }), votesUsed(uid, month), shareEarned(uid, month)]);
  const voteAllowance = s.voteLimit + (earned ? s.shareBonus : 0);
  return {
    postsUsed: posted?.count || 0, postLimit: s.postLimit,
    votesUsed: Math.min(used, voteAllowance + 50), voteLimit: s.voteLimit, voteAllowance, shareBonus: s.shareBonus, shareEarned: earned,
  };
}
export type ParticipantState = Awaited<ReturnType<typeof participantState>>;

/** vote (from this month's allowance), or take the vote back (it can then go to another problem) */
export async function toggleVote(s: Session, problemId: string) {
  if (!ObjectId.isValid(problemId)) throw new HttpError(404, 'that problem is not in this month’s contest');
  const month = monthNow();
  const pc = await problems();
  const p = await pc.findOne({ _id: new ObjectId(problemId), month, status: 'visible' }, { projection: { uid: 1, votes: 1 } });
  if (!p) throw new HttpError(404, 'voting for that month has closed');
  if (p.uid === s.uid) throw new HttpError(400, 'you can’t vote for your own problem');
  const settings = await sirpiSettings();
  const vc = await votes(), vq = await voteQuota();
  const _id = `${problemId}:${s.uid}`, key = `${month}:${s.uid}`;
  const done = async (voted: boolean, delta: number) => {
    const after = delta ? await pc.findOneAndUpdate({ _id: p._id }, { $inc: { votes: delta } }, { returnDocument: 'after', projection: { votes: 1 } }) : await pc.findOne({ _id: p._id }, { projection: { votes: 1 } });
    return { votes: Math.max(0, after?.votes ?? 0), voted, me: await participantState(s.uid, month, settings) };
  };
  // already voted for it: take the vote back
  if (await vc.findOne({ _id }, { projection: { _id: 1 } })) {
    if (!(await vc.deleteOne({ _id })).deletedCount) return done(false, 0);
    await vq.updateOne({ _id: key, used: { $gt: 0 } }, { $inc: { used: -1 } });
    return done(false, -1);
  }
  // a new vote: take one from the allowance (fails once it is used up, also under simultaneous clicks)
  await votesUsed(s.uid, month);
  const earned = settings.shareBonus > 0 && await shareEarned(s.uid, month);
  const allowance = settings.voteLimit + (earned ? settings.shareBonus : 0);
  const r = await vq.updateOne({ _id: key, used: { $lt: allowance } }, { $inc: { used: 1 } });
  if (!r.modifiedCount) {
    throw new HttpError(429, `you’ve used all ${allowance} of your votes this month. Take one back to move it here${!earned && settings.shareBonus ? `, or share the contest with a friend for ${settings.shareBonus === 1 ? 'one more' : `${settings.shareBonus} more`}` : ''}`);
  }
  try { await vc.insertOne({ _id, problemId, uid: s.uid, month, createdAt: new Date() }); }
  catch (e) {
    await vq.updateOne({ _id: key }, { $inc: { used: -1 } }); // give it back
    if (isDup(e)) return done(true, 0); // a second click got here first
    throw e;
  }
  return done(true, 1);
}

// ── admin ──
export async function adminProblems(month: string) {
  const rows = await (await problems()).find({ month }).sort({ votes: -1, createdAt: 1 }).limit(2000).toArray();
  const uids = [...new Set(rows.map((r) => r.uid))];
  const emails = new Map((await (await db()).collection<{ _id: string; email: string }>('users').find({ _id: { $in: uids } }, { projection: { email: 1 } }).toArray()).map((u) => [u._id, u.email]));
  return rows.map((r) => ({ id: String(r._id), uid: r.uid, text: r.text, place: r.place, votes: r.votes, status: r.status, author: r.authorName, picture: r.authorPicture, email: emails.get(r.uid) || '', createdAt: r.createdAt.toISOString() }));
}
/** admin: one problem with everyone who voted for it */
export async function adminProblemDetail(id: string) {
  if (!ObjectId.isValid(id)) throw new HttpError(404, 'not found');
  const p = await (await problems()).findOne({ _id: new ObjectId(id) });
  if (!p) throw new HttpError(404, 'not found');
  const vs = await (await votes()).find({ problemId: id }).sort({ createdAt: -1 }).limit(2000).toArray();
  const ids = [...new Set([p.uid, ...vs.map((v) => v.uid)])];
  const people = new Map((await (await db()).collection<{ _id: string; email: string; name: string; picture: string | null; avatar?: { v: number } }>('users')
    .find({ _id: { $in: ids } }, { projection: { email: 1, name: 1, picture: 1, avatar: 1 } }).toArray()).map((u) => [u._id, u]));
  const pic = (uid: string) => { const u = people.get(uid); return u?.avatar ? `/api/avatar/${encodeURIComponent(uid)}?v=${u.avatar.v}` : u?.picture || null; };
  const s = await sirpiSettings();
  return {
    id, month: p.month, monthLabel: monthLabel(p.month), text: p.text, place: p.place, votes: p.votes, status: p.status, createdAt: p.createdAt.toISOString(),
    rank: p.status === 'visible' ? await rankOf(p) : null, winner: s.winners[p.month] === id,
    author: { uid: p.uid, name: p.authorName, email: people.get(p.uid)?.email || '', picture: pic(p.uid) || p.authorPicture },
    voters: vs.map((v) => ({ uid: v.uid, name: people.get(v.uid)?.name || 'Unknown', email: people.get(v.uid)?.email || '', picture: pic(v.uid), at: v.createdAt.toISOString() })),
  };
}

export async function contestMonths() {
  const ms = await (await problems()).distinct('month');
  return [...new Set([monthNow(), ...ms])].sort().reverse();
}
export async function setProblemStatus(id: string, status: unknown) {
  if (status !== 'visible' && status !== 'hidden') throw new HttpError(400, 'status must be visible or hidden');
  if (!ObjectId.isValid(id)) throw new HttpError(404, 'not found');
  const r = await (await problems()).updateOne({ _id: new ObjectId(id) }, { $set: { status } });
  if (!r.matchedCount) throw new HttpError(404, 'not found');
}
export async function deleteProblem(id: string) {
  if (!ObjectId.isValid(id)) throw new HttpError(404, 'not found');
  const r = await (await problems()).deleteOne({ _id: new ObjectId(id) });
  if (!r.deletedCount) throw new HttpError(404, 'not found');
  const vc = await votes();
  const gone = await vc.find({ problemId: id }, { projection: { uid: 1, month: 1 } }).toArray();
  await vc.deleteMany({ problemId: id });
  // the people who voted for it get those votes back
  if (gone.length) await (await voteQuota()).bulkWrite(gone.map((v) => ({ updateOne: { filter: { _id: `${v.month}:${v.uid}`, used: { $gt: 0 } }, update: { $inc: { used: -1 } } } })));
}

// ── sharing: one extra vote a month once a friend opens your link ──
/** a person's share code (made the first time they need it) */
export async function refCodeFor(uid: string): Promise<string | null> {
  const users = (await db()).collection<{ _id: string; ref?: string }>('users');
  const u = await users.findOne({ _id: uid }, { projection: { ref: 1 } });
  if (!u) return null;
  if (u.ref) return u.ref;
  const { randomBytes } = await import('node:crypto');
  for (let i = 0; i < 5; i++) {
    const code = randomBytes(6).toString('base64url');
    try {
      const r = await users.updateOne({ _id: uid, ref: { $exists: false } }, { $set: { ref: code } });
      if (r.modifiedCount) return code;
      return (await users.findOne({ _id: uid }, { projection: { ref: 1 } }))?.ref || null;
    } catch (e) { if (!isDup(e)) throw e; } // that code is taken: try another
  }
  return null;
}
/**
 * Someone opened a share link. It counts once per friend per month, and never for the sharer: not when they are signed
 * in, and not from a device they used signed in today (same visitor hash in sirpi_visits).
 */
export async function recordReferral(code: string, visitor: { day: string; id: string } | null, viewerUid: string | null): Promise<string | null> {
  if (!visitor || !/^[\w-]{4,20}$/.test(code)) return null;
  const d = await db();
  const sharer = await d.collection<{ _id: string; ref?: string }>('users').findOne({ ref: code }, { projection: { _id: 1 } });
  if (!sharer || sharer._id === viewerUid) return null;
  if (await d.collection('sirpi_visits').findOne({ _id: `${visitor.day}:${visitor.id}` as unknown as never, uid: sharer._id })) return null;
  const month = monthNow(), who = viewerUid ? `u:${viewerUid}` : `v:${visitor.id}`;
  await (await referrals()).updateOne({ _id: `${month}:${sharer._id}:${who}` }, { $setOnInsert: { month, sharer: sharer._id, visitor: who, at: new Date() } }, { upsert: true });
  return sharer._id;
}
