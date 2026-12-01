/**
 * Solutions people build for problems posted to the Sirpi contest (server only). Anyone signed in can pick any visible
 * problem, build a fix and send it in (a title, a short summary and a link). The team reviews them in the admin;
 * the best are "staged": shown on the contest page and on the problem's page with the builder's credit.
 *   sirpi_solutions { problemId, problemText, month, uid, email, author, credit, picture, title, summary, url,
 *                     status: 'pending' | 'staged' | 'declined', note?, createdAt, reviewedAt? }
 */
import { ObjectId } from 'mongodb';
import { getDb, hasDb } from './db';
import { HttpError } from './http';
import type { Session } from './session';
import { cleanText, monthLabel } from './sirpi';

type Status = 'pending' | 'staged' | 'declined';
interface SolutionDoc {
  _id: ObjectId; problemId: string; problemText: string; month: string; uid: string; email: string; author: string; credit: string; picture: string | null;
  title: string; summary: string; url: string; status: Status; note?: string; createdAt: Date; reviewedAt?: Date;
}
const PER_MONTH = 10; // solutions a person can send in a month

const col = async () => {
  if (!hasDb()) throw new HttpError(503, 'the contest is not connected to its database yet');
  const d = await getDb();
  const c = d.collection<SolutionDoc>('sirpi_solutions');
  const g = globalThis as unknown as { __blSolIdx?: Promise<unknown> };
  g.__blSolIdx ??= c.createIndexes([
    { key: { status: 1, reviewedAt: -1 }, name: 'by_status' },
    { key: { problemId: 1, status: 1 }, name: 'by_problem' },
    { key: { uid: 1, createdAt: -1 }, name: 'by_user' },
  ]).catch(() => { g.__blSolIdx = undefined; });
  return c;
};
const shortName = (name: string) => { const [a, b] = String(name).trim().split(/\s+/); return b ? `${a} ${b[0]}.` : a; };

function cleanUrl(v: unknown) {
  const raw = String(v ?? '').trim().slice(0, 400);
  let u: URL;
  try { u = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`); } catch { throw new HttpError(400, 'add a working link to your solution (a demo, an app store page, a repository or a video)'); }
  if (!/^https?:$/.test(u.protocol) || !u.hostname.includes('.')) throw new HttpError(400, 'add a working link to your solution (a demo, an app store page, a repository or a video)');
  return u.toString();
}

export async function submitSolution(s: Session, problemId: string, input: { title?: unknown; summary?: unknown; url?: unknown; credit?: unknown }) {
  const title = cleanText(input.title, 80), summary = String(input.summary ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').trim().slice(0, 800);
  const credit = cleanText(input.credit, 60);
  if (title.length < 4) throw new HttpError(400, 'give your solution a name (at least 4 characters)');
  if (summary.length < 30) throw new HttpError(400, 'tell us how it solves the problem (at least 30 characters)');
  const url = cleanUrl(input.url);
  if (!ObjectId.isValid(problemId)) throw new HttpError(404, 'problem not found');
  const p = await (await getDb()).collection<{ _id: ObjectId; text: string; month: string; status: string }>('sirpi_problems').findOne({ _id: new ObjectId(problemId), status: 'visible' });
  if (!p) throw new HttpError(404, 'problem not found');
  const c = await col();
  const since = new Date(Date.now() - 30 * 86400_000);
  if (await c.countDocuments({ uid: s.uid, createdAt: { $gte: since } }) >= PER_MONTH) throw new HttpError(429, `you can send ${PER_MONTH} solutions in 30 days. We’ll review the ones you sent first`);
  if (await c.findOne({ uid: s.uid, problemId, url, status: { $ne: 'declined' } }, { projection: { _id: 1 } })) throw new HttpError(409, 'you already sent this solution for this problem');
  const doc: SolutionDoc = {
    _id: new ObjectId(), problemId, problemText: p.text, month: p.month, uid: s.uid, email: s.email, author: s.name, credit, picture: s.picture,
    title, summary, url, status: 'pending', createdAt: new Date(),
  };
  await c.insertOne(doc);
  return { id: String(doc._id) };
}

const toPublic = (x: SolutionDoc) => ({
  id: String(x._id), problemId: x.problemId, problemText: x.problemText, monthLabel: monthLabel(x.month),
  title: x.title, summary: x.summary, url: x.url, builder: { name: x.credit || shortName(x.author), picture: x.picture }, stagedAt: (x.reviewedAt || x.createdAt).toISOString(),
});
export type PublicSolution = ReturnType<typeof toPublic>;

/** staged solutions: for one problem, or the latest across the contest */
export async function stagedSolutions({ problemId, limit = 6 }: { problemId?: string; limit?: number } = {}) {
  if (!hasDb()) return [];
  const rows = await (await col()).find({ status: 'staged', ...(problemId ? { problemId } : {}) }).sort({ reviewedAt: -1 }).limit(limit).toArray();
  return rows.map(toPublic);
}
/** how many solutions a person sent, and how many were staged (for the admin) */
export async function solutionCounts(uid: string) {
  if (!hasDb()) return { sent: 0, staged: 0 };
  const c = await col();
  const [sent, staged] = await Promise.all([c.countDocuments({ uid }), c.countDocuments({ uid, status: 'staged' })]);
  return { sent, staged };
}

// ── admin ──
export async function adminSolutions() {
  const rows = await (await col()).find({}).sort({ createdAt: -1 }).limit(2000).toArray();
  return rows.map((x) => ({
    id: String(x._id), problemId: x.problemId, problemText: x.problemText, month: x.month, monthLabel: monthLabel(x.month),
    uid: x.uid, author: x.author, email: x.email, credit: x.credit, picture: x.picture, title: x.title, summary: x.summary, url: x.url,
    status: x.status, note: x.note || '', createdAt: x.createdAt.toISOString(), reviewedAt: x.reviewedAt?.toISOString() || null,
  }));
}
export async function pendingSolutions() {
  if (!hasDb()) return 0;
  return (await col()).countDocuments({ status: 'pending' });
}
export async function setSolutionStatus(id: string, status: unknown, note?: unknown) {
  if (status !== 'pending' && status !== 'staged' && status !== 'declined') throw new HttpError(400, 'status must be pending, staged or declined');
  if (!ObjectId.isValid(id)) throw new HttpError(404, 'not found');
  const set: Record<string, unknown> = { status, reviewedAt: new Date() };
  if (note !== undefined) set.note = cleanText(note, 300);
  const r = await (await col()).updateOne({ _id: new ObjectId(id) }, { $set: set });
  if (!r.matchedCount) throw new HttpError(404, 'not found');
}
export async function deleteSolution(id: string) {
  if (!ObjectId.isValid(id)) throw new HttpError(404, 'not found');
  const r = await (await col()).deleteOne({ _id: new ObjectId(id) });
  if (!r.deletedCount) throw new HttpError(404, 'not found');
}
