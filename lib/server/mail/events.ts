/**
 * Emails that follow from something a person (or the admin) just did. Called with after() from the API routes, so the
 * request is never slowed or broken by email. Each does nothing while emails are switched off.
 */
import { ObjectId } from 'mongodb';
import { getDb, hasDb } from '../db';
import { monthNow, refCodeFor, sirpiSettings, publicPrize, monthLabel } from '../sirpi';
import { dispatch, enqueue } from './outbox';
import { usersCol } from './prefs';
import { mailSettings } from './settings';
import { prizeImage, prizeText } from './scheduler';

const safely = async (what: string, fn: () => Promise<unknown>) => {
  try { if (hasDb() && (await mailSettings()).enabled) await fn(); }
  catch (e) { console.error(`[mail] ${what}`, (e as Error).message); }
};

/** the first time a new person (since emails were switched on) uses Sirpi signed in: the welcome, right away */
export const onSirpiVisit = (uid: string) => safely('welcome', async () => {
  const { launchedAt } = await mailSettings();
  if (!launchedAt) return;
  const r = await (await usersCol()).updateOne({ _id: uid, createdAt: { $gte: launchedAt }, 'mail.welcomedAt': { $exists: false } }, { $set: { 'mail.welcomedAt': new Date() } });
  if (!r.modifiedCount) return;
  const s = await sirpiSettings();
  await enqueue(uid, 'welcome', 'welcome', { monthLabel: monthLabel(monthNow()), postLimit: s.postLimit, voteLimit: s.voteLimit, shareBonus: s.shareBonus, prize: prizeText(publicPrize(s)), prizeImage: prizeImage(publicPrize(s)) });
  await dispatch(new Date(), 5);
});

/** a friend opened their share link (once a month) */
export const onReferral = (sharer: string) => safely('referral', async () => {
  const s = await sirpiSettings();
  if (!s.shareBonus) return;
  await enqueue(sharer, 'referral', `ref:${monthNow()}`, { bonus: s.shareBonus, ref: await refCodeFor(sharer) }, { expiresAt: new Date(Date.now() + 3 * 86400_000) });
});

/** the admin staged a solution: tell its builder, and the person whose problem it solves */
export const onSolutionStaged = (id: string) => safely('solution', async () => {
  if (!ObjectId.isValid(id)) return;
  const db = await getDb();
  const x = await db.collection<{ _id: ObjectId; uid: string; problemId: string; problemText: string; title: string; credit: string; author: string; status: string }>('sirpi_solutions').findOne({ _id: new ObjectId(id) });
  if (!x || x.status !== 'staged') return;
  const problem = { id: x.problemId, text: x.problemText };
  await enqueue(x.uid, 'solution_staged', `solstaged:${id}`, { problem, title: x.title });
  const owner = ObjectId.isValid(x.problemId) ? await db.collection<{ _id: ObjectId; uid: string }>('sirpi_problems').findOne({ _id: new ObjectId(x.problemId) }) : null;
  if (owner && owner.uid !== x.uid) {
    const [a, b] = x.author.trim().split(/\s+/);
    await enqueue(owner.uid, 'solution_for_you', `solfor:${id}`, { problem, title: x.title, builder: x.credit || (b ? `${a} ${b[0]}.` : a) });
  }
});
