/**
 * Sirpi contest analytics for the admin (server only). Every number is derived from what is already stored:
 *   sirpi_problems / sirpi_votes  → participation (a person is "active" on a day they post or vote)
 *   sirpi_visits                  → visitors of the Sirpi page: one record per visitor per day, identified by a hash of
 *                                   the day, IP address and browser with a secret, so nobody can be followed across days
 *                                   and no cookie is needed. Signed-in visits also carry the uid. Kept 400 days.
 *   users                         → names, emails, avatars, sign-up dates
 * Days, weeks (Monday to Sunday) and hours are in the contest time zone (CONTEST_TZ, default Asia/Kolkata).
 */
import { createHash } from 'node:crypto';
import { ObjectId } from 'mongodb';
import { getDb, hasDb } from './db';
import { HttpError } from './http';
import { closesAt, monthLabel, monthNow, winnersList } from './sirpi';
import { pictureOf, touchActive, type UserDoc } from './users';
import { pendingSolutions, solutionCounts } from './sirpi-solutions';

const TZ = () => process.env.CONTEST_TZ || 'Asia/Kolkata';
const DAY = 86400000;

// ── calendar helpers (contest time zone) ──
const WD: Record<string, number> = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };
const G = globalThis as unknown as { __blSpFmt?: Intl.DateTimeFormat; __blSpFmtTz?: string; __blSpParts?: Map<number, Local> };
type Local = { day: string; wd: number; hour: number };
function local(d: Date): Local {
  if (!G.__blSpFmt || G.__blSpFmtTz !== TZ()) {
    G.__blSpFmt = new Intl.DateTimeFormat('en-US', { timeZone: TZ(), year: 'numeric', month: '2-digit', day: '2-digit', weekday: 'short', hour: '2-digit', hourCycle: 'h23' });
    G.__blSpFmtTz = TZ(); G.__blSpParts = new Map();
  }
  const parts = G.__blSpParts!;
  const k = Math.floor(d.getTime() / 900000); // time zones move in quarter hours
  let v = parts.get(k);
  if (!v) {
    const p = Object.fromEntries(G.__blSpFmt.formatToParts(new Date(k * 900000)).map((x) => [x.type, x.value]));
    v = { day: `${p.year}-${p.month}-${p.day}`, wd: WD[p.weekday] ?? 0, hour: Number(p.hour) % 24 };
    if (parts.size > 300000) parts.clear();
    parts.set(k, v);
  }
  return v;
}
export const dayKey = (d: Date) => local(d).day;
const addDays = (day: string, n: number) => new Date(Date.parse(day + 'T00:00:00Z') + n * DAY).toISOString().slice(0, 10);
const weekOf = (day: string) => addDays(day, -((new Date(day + 'T00:00:00Z').getUTCDay() + 6) % 7)); // that week's Monday
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
const addMonths = (m: string, n: number) => { const [y, mo] = m.split('-').map(Number); const t = y * 12 + mo - 1 + n; return `${Math.floor(t / 12)}-${String((t % 12) + 1).padStart(2, '0')}`; };

// ── visits ──
const BOTS = /bot|crawl|spider|slurp|preview|headless|lighthouse|pagespeed|monitor|uptime|curl|wget|python|node-fetch|axios|go-http|java\//i;
const secret = () => process.env.AUTH_SECRET || 'dev-only';
let visitIdx: Promise<unknown> | null = null;
/** today's anonymous id for a browser (a hash of the day, address and browser with a secret); null for bots */
export function visitorHash(h: { ip: string; ua: string }) {
  if (!h.ua || BOTS.test(h.ua)) return null;
  const day = dayKey(new Date());
  return { day, id: createHash('sha256').update(`${day}|${h.ip}|${h.ua}|${secret()}`).digest('base64url').slice(0, 22) };
}
/** count a visit to the Sirpi page (call after the response; never throws) */
export async function recordVisit(h: { ip: string; ua: string }, uid?: string | null) {
  try {
    const v = visitorHash(h);
    if (!hasDb() || !v) return;
    const d = await getDb();
    const c = d.collection<{ _id: string; day: string; uid?: string; at: Date }>('sirpi_visits');
    visitIdx ??= c.createIndexes([{ key: { day: 1 }, name: 'day' }, { key: { at: 1 }, name: 'ttl', expireAfterSeconds: 400 * 86400 }]).catch(() => { visitIdx = null; });
    const { day, id } = v;
    await c.updateOne({ _id: `${day}:${id}` }, { $setOnInsert: { day, at: new Date() }, ...(uid ? { $set: { uid } } : {}) }, { upsert: true });
    if (uid) await touchActive(uid);
  } catch (e) { console.error('[sirpi] visit not recorded', (e as Error).message); }
}
export const visitHeaders = (req: Request) => ({
  ip: (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local',
  ua: req.headers.get('user-agent') || '',
});

// ── raw data ──
type P = { _id: ObjectId; month: string; uid: string; votes: number; status: 'visible' | 'hidden'; place: string; text: string; authorName: string; authorPicture: string | null; createdAt: Date };
type V = { _id: string; problemId: string; uid: string; month: string; createdAt: Date };
type Visit = { _id: string; day: string; uid?: string };

async function load() {
  if (!hasDb()) throw new HttpError(503, 'the database is not connected');
  const d = await getDb();
  const [ps, vs, visits, refs] = await Promise.all([
    d.collection<P>('sirpi_problems').find({}, { projection: { month: 1, uid: 1, votes: 1, status: 1, place: 1, text: 1, authorName: 1, authorPicture: 1, createdAt: 1 } }).toArray(),
    d.collection<V>('sirpi_votes').find({}, { projection: { problemId: 1, uid: 1, month: 1, createdAt: 1 } }).toArray(),
    d.collection<Visit>('sirpi_visits').find({}, { projection: { day: 1, uid: 1 } }).toArray(),
    d.collection<{ _id: string; sharer: string; month: string; at: Date }>('sirpi_referrals').find({}, { projection: { sharer: 1, month: 1, at: 1 } }).toArray(),
  ]);
  return { ps, vs, visits, refs, d };
}

async function people(uids: string[]) {
  if (!uids.length) return new Map<string, UserDoc>();
  const rows = await (await getDb()).collection<UserDoc>('users').find({ _id: { $in: uids } }, { projection: { email: 1, name: 1, picture: 1, avatar: 1, createdAt: 1, lastLoginAt: 1 } }).toArray();
  return new Map(rows.map((u) => [u._id, u]));
}

const median = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const titleCase = (s: string) => s.trim().toLowerCase().replace(/\s+/g, ' ').replace(/(^|[\s,/-])(\p{L})/gu, (_, a, b) => a + b.toUpperCase());

export type Range = 7 | 30 | 90 | 365 | 0;
export const RANGES: Range[] = [7, 30, 90, 365, 0];

// ── the dashboard ──
export async function sirpiMetrics(range: Range) {
  const { ps, vs, visits, refs } = await load();
  const today = dayKey(new Date());

  // every action as (uid, day, month, weekday, hour)
  type Ev = { uid: string; day: string; month: string; wd: number; hour: number; kind: 'p' | 'v' };
  const evs: Ev[] = [];
  for (const p of ps) { const l = local(p.createdAt); evs.push({ uid: p.uid, day: l.day, month: l.day.slice(0, 7), wd: l.wd, hour: l.hour, kind: 'p' }); }
  for (const v of vs) { const l = local(v.createdAt); evs.push({ uid: v.uid, day: l.day, month: l.day.slice(0, 7), wd: l.wd, hour: l.hour, kind: 'v' }); }
  const firstDay = new Map<string, string>(); // each person's first action
  for (const e of evs) { const f = firstDay.get(e.uid); if (!f || e.day < f) firstDay.set(e.uid, e.day); }

  const earliest = [...evs.map((e) => e.day), ...visits.map((v) => v.day)].reduce((a, b) => (b < a ? b : a), today);
  const days = range || Math.min(730, Math.max(7, daysBetween(earliest, today) + 1));
  const from = addDays(today, -(days - 1)), prevFrom = addDays(from, -days), prevTo = addDays(from, -1);
  const inR = (day: string) => day >= from && day <= today;
  const inPrev = (day: string) => day >= prevFrom && day <= prevTo;

  // per day
  type Row = { day: string; visitors: number; signedIn: Set<string>; active: Set<string>; fresh: Set<string>; problems: number; votes: number };
  const byDay = new Map<string, Row>();
  const row = (day: string) => { let r = byDay.get(day); if (!r) { r = { day, visitors: 0, signedIn: new Set(), active: new Set(), fresh: new Set(), problems: 0, votes: 0 }; byDay.set(day, r); } return r; };
  for (const e of evs) {
    const r = row(e.day);
    r.active.add(e.uid);
    if (firstDay.get(e.uid) === e.day) r.fresh.add(e.uid);
    if (e.kind === 'p') r.problems++; else r.votes++;
  }
  for (const v of visits) { const r = row(v.day); r.visitors++; if (v.uid) r.signedIn.add(v.uid); }

  const daily = [];
  for (let i = 0; i < days; i++) {
    const day = addDays(from, i), r = byDay.get(day);
    daily.push({ day, visitors: r?.visitors || 0, signedIn: r?.signedIn.size || 0, active: r?.active.size || 0, newP: r?.fresh.size || 0, returning: (r?.active.size || 0) - (r?.fresh.size || 0), problems: r?.problems || 0, votes: r?.votes || 0 });
  }
  // per week, Monday to Sunday (people are counted once per week, not once per day); starts on the Monday on or before
  // the period's first day, so only the week running now is incomplete
  const weeks = new Map<string, { week: string; visitors: number; active: Set<string>; fresh: Set<string>; problems: number; votes: number }>();
  const wkFrom = weekOf(from), wkDays = daysBetween(wkFrom, today) + 1;
  for (let i = 0; i < wkDays; i++) {
    const day = addDays(wkFrom, i), wk = weekOf(day);
    if (!weeks.has(wk)) weeks.set(wk, { week: wk, visitors: 0, active: new Set(), fresh: new Set(), problems: 0, votes: 0 });
    const w = weeks.get(wk)!, r = byDay.get(day);
    if (!r) continue;
    w.visitors += r.visitors; w.problems += r.problems; w.votes += r.votes;
    r.active.forEach((u) => w.active.add(u)); r.fresh.forEach((u) => w.fresh.add(u));
  }
  const weekly = [...weeks.values()].map((w) => ({ week: w.week, partial: addDays(w.week, 6) > today, visitors: w.visitors, active: w.active.size, newP: w.fresh.size, returning: w.active.size - w.fresh.size, problems: w.problems, votes: w.votes }));

  // this period against the one before
  const period = (test: (d: string) => boolean, start: string) => {
    const active = new Set<string>(), posters = new Set<string>(), voters = new Set<string>();
    let problems = 0, votes = 0;
    for (const e of evs) if (test(e.day)) { active.add(e.uid); if (e.kind === 'p') { problems++; posters.add(e.uid); } else { votes++; voters.add(e.uid); } }
    let fresh = 0; active.forEach((u) => { if (firstDay.get(u)! >= start) fresh++; });
    let visitors = 0; const signedIn = new Set<string>();
    for (const v of visits) if (test(v.day)) { visitors++; if (v.uid) signedIn.add(v.uid); }
    active.forEach((u) => signedIn.add(u)); // everyone who took part was signed in
    return { visitors, signedIn: signedIn.size, active: active.size, newP: fresh, returning: active.size - fresh, problems, votes, posters: posters.size, voters: voters.size, both: [...posters].filter((u) => voters.has(u)).length };
  };
  const cur = period(inR, from), prev = period(inPrev, prevFrom);

  // stickiness over the last 30 days
  const last = (n: number) => { const s = new Set<string>(); const f = addDays(today, -(n - 1)); for (const e of evs) if (e.day >= f) s.add(e.uid); return s.size; };
  let dauSum = 0; for (let i = 0; i < 30; i++) dauSum += byDay.get(addDays(today, -i))?.active.size || 0;
  const mau = last(30), wau = last(7), dau = byDay.get(today)?.active.size || 0;
  const stickiness = { dau, wau, mau, avgDau: dauSum / 30, ratio: mau ? dauSum / 30 / mau : 0 };

  // when people take part (weekday × hour), in the period
  const heat = Array.from({ length: 7 }, () => Array<number>(24).fill(0));
  for (const e of evs) if (inR(e.day)) heat[e.wd][e.hour]++;

  // monthly cohorts: of the people who first took part in month M, the share active again k months later
  const monthsActive = new Map<string, Set<string>>();
  for (const e of evs) { let s = monthsActive.get(e.uid); if (!s) monthsActive.set(e.uid, (s = new Set())); s.add(e.month); }
  const cm = monthNow();
  const cohortMonths = Array.from({ length: 6 }, (_, i) => addMonths(cm, -5 + i));
  const cohorts = cohortMonths.map((m) => {
    const members = [...firstDay.entries()].filter(([, d]) => d.slice(0, 7) === m).map(([u]) => u);
    const span = Math.max(0, (Number(cm.slice(0, 4)) * 12 + Number(cm.slice(5))) - (Number(m.slice(0, 4)) * 12 + Number(m.slice(5))));
    return {
      month: m, label: monthLabel(m), size: members.length,
      ret: Array.from({ length: 6 }, (_, k) => (k > span ? null : members.length ? members.filter((u) => monthsActive.get(u)!.has(addMonths(m, k))).length / members.length : null)),
    };
  });
  const repeaters = [...monthsActive.values()].filter((s) => s.size >= 2).length;

  // month by month
  const winners = await winnersList();
  const winnerBy = new Map(winners.map((w) => [w.month, w]));
  const allMonths = [...new Set([cm, ...ps.map((p) => p.month), ...vs.map((v) => v.month)])].sort().reverse();
  const months = allMonths.map((m) => {
    const mp = ps.filter((p) => p.month === m), mv = vs.filter((v) => v.month === m);
    const posters = new Set(mp.map((p) => p.uid)), voters = new Set(mv.map((v) => v.uid)), all = new Set([...posters, ...voters]);
    let fresh = 0; all.forEach((u) => { if (firstDay.get(u)?.slice(0, 7) === m) fresh++; });
    const w = winnerBy.get(m);
    return { month: m, label: monthLabel(m), problems: mp.filter((p) => p.status === 'visible').length, hidden: mp.filter((p) => p.status === 'hidden').length, votes: mv.length, participants: all.size, posters: posters.size, voters: voters.size, newP: fresh, winner: w ? { text: w.text, author: w.author, votes: w.votes, prize: w.prize } : null };
  });

  // this month's contest
  const live = ps.filter((p) => p.month === cm && p.status === 'visible').sort((a, b) => b.votes - a.votes || +a.createdAt - +b.createdAt);
  const liveVotes = live.map((p) => p.votes);
  const ends = closesAt(cm);
  const current = {
    month: cm, label: monthLabel(cm), closesAt: ends.toISOString(), daysLeft: Math.max(0, Math.ceil((+ends - Date.now()) / DAY)),
    problems: live.length, hidden: ps.filter((p) => p.month === cm && p.status === 'hidden').length, votes: liveVotes.reduce((a, b) => a + b, 0),
    zeroVotes: live.filter((p) => !p.votes).length, median: median(liveVotes), avg: live.length ? liveVotes.reduce((a, b) => a + b, 0) / live.length : 0,
    leader: live[0] ? { id: String(live[0]._id), text: live[0].text, author: live[0].authorName, picture: live[0].authorPicture, votes: live[0].votes, lead: live[0].votes - (live[1]?.votes || 0) } : null,
    top: live.slice(0, 5).map((p) => ({ id: String(p._id), text: p.text, author: p.authorName, votes: p.votes })),
  };

  // places, people
  // places: the same place however it was typed ("coimbatore", "Coimbatore "), shown as most people wrote it
  const placeCount = new Map<string, { count: number; forms: Map<string, number> }>();
  for (const p of ps) {
    const raw = p.place.trim().replace(/\s+/g, ' ');
    if (!raw || !inR(local(p.createdAt).day)) continue;
    const k = raw.toLowerCase(), e = placeCount.get(k) || { count: 0, forms: new Map() };
    e.count++; e.forms.set(raw, (e.forms.get(raw) || 0) + 1); placeCount.set(k, e);
  }
  const places = [...placeCount.values()].sort((a, b) => b.count - a.count).slice(0, 8).map((e) => {
    const best = [...e.forms.entries()].sort((a, b) => b[1] - a[1] || Number(/\p{Lu}/u.test(b[0])) - Number(/\p{Lu}/u.test(a[0])))[0][0];
    return { place: /\p{Lu}/u.test(best) ? best : titleCase(best), count: e.count };
  });

  const posterStats = new Map<string, { problems: number; upvotes: number }>();
  for (const p of ps) if (inR(local(p.createdAt).day)) { const s = posterStats.get(p.uid) || { problems: 0, upvotes: 0 }; s.problems++; s.upvotes += p.votes; posterStats.set(p.uid, s); }
  const voterStats = new Map<string, number>();
  for (const v of vs) if (inR(local(v.createdAt).day)) voterStats.set(v.uid, (voterStats.get(v.uid) || 0) + 1);
  const topPostersRaw = [...posterStats.entries()].sort((a, b) => b[1].upvotes - a[1].upvotes || b[1].problems - a[1].problems).slice(0, 8);
  const topVotersRaw = [...voterStats.entries()].sort((a, b) => b[1] - a[1]).slice(0, 8);
  const who = await people([...new Set([...topPostersRaw.map(([u]) => u), ...topVotersRaw.map(([u]) => u)])]);
  const card = (uid: string) => { const u = who.get(uid); return { uid, name: u?.name || 'Unknown', email: u?.email || '', picture: u ? pictureOf(u) : null }; };

  // sharing: friends who opened a share link in the period, and the people who brought them
  const refsIn = refs.filter((r) => inR(local(r.at).day));
  const sharing = { friends: refsIn.length, sharers: new Set(refsIn.map((r) => r.sharer)).size, prevFriends: refs.filter((r) => inPrev(local(r.at).day)).length };

  return {
    range: { days, from, to: today, prevFrom, prevTo, all: range === 0 },
    sharing, pendingSolutions: await pendingSolutions().catch(() => 0),
    tiles: { cur, prev },
    daily, weekly, stickiness, heat, cohorts, months, current, places,
    topPosters: topPostersRaw.map(([uid, s]) => ({ ...card(uid), ...s })),
    topVoters: topVotersRaw.map(([uid, n]) => ({ ...card(uid), votes: n })),
    winners: winners.slice(0, 12),
    totals: { participants: firstDay.size, problems: ps.length, votes: vs.length, repeaters, repeatRate: firstDay.size ? repeaters / firstDay.size : 0, visitsTracked: visits.length },
  };
}
export type SirpiMetrics = Awaited<ReturnType<typeof sirpiMetrics>>;

// ── people ──
export async function sirpiUsers() {
  const { ps, vs, visits, refs } = await load();
  const cm = monthNow();
  const winners = await winnersList();
  type U = { problems: number; hidden: number; upvotes: number; votes: number; months: Set<string>; first: Date | null; last: Date | null; wins: number; goody: number; cash: number; seen: number; friends: number };
  const map = new Map<string, U>();
  const get = (uid: string) => { let u = map.get(uid); if (!u) map.set(uid, (u = { problems: 0, hidden: 0, upvotes: 0, votes: 0, months: new Set(), first: null, last: null, wins: 0, goody: 0, cash: 0, seen: 0, friends: 0 })); return u; };
  const touch = (u: U, at: Date, month: string) => { u.months.add(month); if (!u.first || at < u.first) u.first = at; if (!u.last || at > u.last) u.last = at; };
  for (const p of ps) { const u = get(p.uid); if (p.status === 'visible') { u.problems++; u.upvotes += p.votes; } else u.hidden++; touch(u, p.createdAt, p.month); }
  for (const v of vs) { const u = get(v.uid); u.votes++; touch(u, v.createdAt, v.month); }
  for (const v of visits) if (v.uid) get(v.uid).seen++;
  for (const r of refs) if (map.has(r.sharer)) map.get(r.sharer)!.friends++;
  for (const w of winners) { const u = get(w.uid); u.wins++; if (w.prizeType === 'goody') u.goody++; else if (w.prizeType === 'cash') u.cash++; }
  const who = await people([...map.keys()]);
  return [...map.entries()].map(([uid, s]) => {
    const u = who.get(uid);
    const firstMonth = s.first ? dayKey(s.first).slice(0, 7) : null;
    return {
      uid, name: u?.name || 'Unknown', email: u?.email || '', picture: u ? pictureOf(u) : null, hasAvatar: !!u?.avatar,
      problems: s.problems, hidden: s.hidden, upvotes: s.upvotes, votes: s.votes, wins: s.wins, goody: s.goody, cash: s.cash, visitDays: s.seen, friends: s.friends,
      months: s.months.size, activeThisMonth: s.months.has(cm), newThisMonth: firstMonth === cm,
      firstAt: s.first?.toISOString() || null, lastAt: s.last?.toISOString() || null,
      joinedAt: u?.createdAt?.toISOString() || null, lastLoginAt: u?.lastLoginAt?.toISOString() || null,
    };
  }).sort((a, b) => (b.lastAt || '').localeCompare(a.lastAt || ''));
}

export async function sirpiUser(uid: string) {
  if (!hasDb()) throw new HttpError(503, 'the database is not connected');
  const d = await getDb();
  const u = await d.collection<UserDoc>('users').findOne({ _id: uid });
  const [mine, myVotes, seen, friends, sols] = await Promise.all([
    d.collection<P>('sirpi_problems').find({ uid }).sort({ createdAt: -1 }).toArray(),
    d.collection<V>('sirpi_votes').find({ uid }).sort({ createdAt: -1 }).limit(3000).toArray(),
    d.collection<Visit>('sirpi_visits').countDocuments({ uid }),
    d.collection('sirpi_referrals').countDocuments({ sharer: uid }),
    solutionCounts(uid).catch(() => ({ sent: 0, staged: 0 })),
  ]);
  if (!u && !mine.length && !myVotes.length) throw new HttpError(404, 'no such person');

  // rank of each of their problems within its month
  const months = [...new Set(mine.map((p) => p.month))];
  const field = months.length ? await d.collection<P>('sirpi_problems').find({ month: { $in: months }, status: 'visible' }, { projection: { month: 1, votes: 1, createdAt: 1 } }).toArray() : [];
  const rankIn = new Map<string, number>(), sizeOf = new Map<string, number>();
  for (const m of months) {
    const list = field.filter((p) => p.month === m).sort((a, b) => b.votes - a.votes || +a.createdAt - +b.createdAt);
    sizeOf.set(m, list.length);
    list.forEach((p, i) => rankIn.set(String(p._id), i + 1));
  }
  const wins = (await winnersList()).filter((w) => w.uid === uid);
  const wonIds = new Set(wins.map((w) => w.problemId));

  // what they voted for
  const votedIds = [...new Set(myVotes.map((v) => v.problemId))];
  const votedDocs = new Map((votedIds.length ? await d.collection<P>('sirpi_problems').find({ _id: { $in: votedIds.filter((x) => ObjectId.isValid(x)).map((x) => new ObjectId(x)) } }, { projection: { text: 1, authorName: 1, votes: 1, month: 1 } }).toArray() : []).map((p) => [String(p._id), p]));

  const problems = mine.map((p) => ({ id: String(p._id), text: p.text, place: p.place, month: p.month, monthLabel: monthLabel(p.month), votes: p.votes, status: p.status, rank: p.status === 'visible' ? rankIn.get(String(p._id)) || null : null, of: sizeOf.get(p.month) || 0, won: wonIds.has(String(p._id)), createdAt: p.createdAt.toISOString() }));
  const voted = myVotes.map((v) => { const p = votedDocs.get(v.problemId); return { problemId: v.problemId, text: p?.text || '(deleted problem)', author: p?.authorName || '', votes: p?.votes ?? 0, month: v.month, at: v.createdAt.toISOString() }; });

  // month by month
  const allMonths = [...new Set([...mine.map((p) => p.month), ...myVotes.map((v) => v.month)])].sort();
  const monthly = allMonths.length ? (() => {
    const out = [];
    for (let m = allMonths[0]; m <= monthNow(); m = addMonths(m, 1)) {
      out.push({ month: m, label: monthLabel(m), problems: mine.filter((p) => p.month === m).length, upvotes: mine.filter((p) => p.month === m).reduce((a, p) => a + p.votes, 0), votes: myVotes.filter((v) => v.month === m).length });
      if (out.length > 36) break;
    }
    return out;
  })() : [];

  const timeline = [
    ...problems.map((p) => ({ kind: 'post' as const, at: p.createdAt, text: p.text, id: p.id, votes: p.votes, status: p.status, rank: p.rank, month: p.monthLabel })),
    ...voted.slice(0, 300).map((v) => ({ kind: 'vote' as const, at: v.at, text: v.text, id: v.problemId, author: v.author })),
    ...wins.map((w) => ({ kind: 'win' as const, at: w.at, text: w.text, id: w.problemId, month: w.monthLabel, prize: w.prize })),
  ].sort((a, b) => b.at.localeCompare(a.at));

  const visible = problems.filter((p) => p.status === 'visible');
  const ranks = visible.map((p) => p.rank).filter((r): r is number => !!r);
  const activity = [...mine.map((p) => p.createdAt), ...myVotes.map((v) => v.createdAt)].sort((a, b) => +a - +b);
  return {
    user: { uid, name: u?.name || mine[0]?.authorName || 'Unknown', email: u?.email || '', picture: u ? pictureOf(u) : mine[0]?.authorPicture || null, google: u?.picture || null, hasAvatar: !!u?.avatar, joinedAt: u?.createdAt?.toISOString() || null, lastLoginAt: u?.lastLoginAt?.toISOString() || null },
    totals: {
      problems: visible.length, hidden: problems.length - visible.length, upvotes: visible.reduce((a, p) => a + p.votes, 0), votes: myVotes.length,
      wins: wins.length, goody: wins.filter((w) => w.prizeType === 'goody').length, cash: wins.filter((w) => w.prizeType === 'cash').length,
      bestRank: ranks.length ? Math.min(...ranks) : null, avgVotes: visible.length ? visible.reduce((a, p) => a + p.votes, 0) / visible.length : 0,
      months: allMonths.length, visitDays: seen, friends, solutions: sols.sent, solutionsStaged: sols.staged,
      firstAt: activity[0]?.toISOString() || null, lastAt: activity[activity.length - 1]?.toISOString() || null,
    },
    problems, voted: voted.slice(0, 200), wins, monthly, timeline: timeline.slice(0, 400),
  };
}
