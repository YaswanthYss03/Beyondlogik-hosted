/**
 * People who signed in (server only): the `users` collection, shared by Insights, the Sirpi contest and the admin.
 *   users { _id: Firebase uid, email, name, picture (Google photo), avatar?: { cfg, v }, createdAt, lastLoginAt,
 *           lastActiveAt (sign-in, signed-in visit, post, vote or solution), mail?: UserMail (Sirpi emails, lib/server/mail) }
 * A person's avatar (lib/avatar.ts) replaces their Google photo everywhere they appear: the session's picture becomes
 * /api/avatar/<uid>?v=<version>, and their existing problems and comments are pointed at it when they save it.
 */
import { getDb, hasDb } from './db';
import { HttpError } from './http';
import { avatarUrl, randomAvatar, sanitizeAvatar, type AvatarConfig } from '@/lib/avatar';

export interface UserMail {
  /** emails about their own problems (votes, milestones, winning, fixes): on unless turned off */ activity?: boolean;
  /** reminders and news: only when they said yes (undefined = not asked yet) */ news?: boolean;
  newsAt?: Date;
  /** their time zone, so emails arrive between 8:00 and 21:00 where they are */ tz?: string;
  bounces?: number;
  /** the address bounced twice, or they marked an email as spam: nothing more is sent */ stopped?: 'bounce' | 'complaint';
  welcomedAt?: Date;
}
export interface UserDoc {
  _id: string; email: string; name: string; picture: string | null;
  avatar?: { cfg: AvatarConfig; v: number };
  createdAt: Date; lastLoginAt: Date; lastActiveAt?: Date; mail?: UserMail;
}

const users = async () => (await getDb()).collection<UserDoc>('users');

/** the picture to show for a person: their avatar, else their Google photo */
export const pictureOf = (u: Pick<UserDoc, '_id' | 'picture' | 'avatar'>) => (u.avatar ? avatarUrl(u._id, u.avatar.v) : u.picture);

/** a stable number from a uid, so a person's suggested and default avatars never change */
export const seedOf = (uid: string) => { let h = 2166136261; for (const ch of uid) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); return (h >>> 0) || 7; };

export async function findUser(uid: string) {
  if (!hasDb()) return null;
  return (await users()).findOne({ _id: uid });
}

/** sign-in: create or refresh the person; returns the picture their session should carry */
export async function upsertUser(u: { uid: string; email: string; name: string; picture: string | null }) {
  if (!hasDb()) return u.picture;
  const now = new Date();
  const doc = await (await users()).findOneAndUpdate(
    { _id: u.uid },
    { $set: { email: u.email, name: u.name, picture: u.picture, lastLoginAt: now, lastActiveAt: now }, $setOnInsert: { createdAt: now } },
    { upsert: true, returnDocument: 'after', projection: { avatar: 1, picture: 1 } },
  );
  return doc ? pictureOf(doc) : u.picture;
}

/** they did something (visit while signed in, post, vote, solution): for the "we miss you" emails. Never throws. */
export async function touchActive(uid: string) {
  if (!hasDb()) return;
  try { await (await users()).updateOne({ _id: uid }, { $max: { lastActiveAt: new Date() } }); }
  catch (e) { console.error('[users] activity not recorded', (e as Error).message); }
}

export async function avatarFor(uid: string) {
  const u = await findUser(uid);
  return { avatar: u?.avatar?.cfg || null, version: u?.avatar?.v || 0, suggestion: randomAvatar(seedOf(uid)), google: u?.picture || null };
}

/** points everything the person posted at their new picture */
async function repoint(uid: string, picture: string | null) {
  const d = await getDb();
  await Promise.all([
    d.collection('sirpi_problems').updateMany({ uid }, { $set: { authorPicture: picture } }),
    d.collection('insight_comments').updateMany({ uid }, { $set: { picture } }),
  ]);
}

export async function saveAvatar(uid: string, cfg: unknown): Promise<string> {
  const c = sanitizeAvatar(cfg);
  if (!c) throw new HttpError(400, 'avatar missing');
  const v = Date.now();
  const r = await (await users()).updateOne({ _id: uid }, { $set: { avatar: { cfg: c, v } } });
  if (!r.matchedCount) throw new HttpError(401, 'please sign in again');
  const url = avatarUrl(uid, v);
  await repoint(uid, url);
  return url;
}

/** back to the Google photo */
export async function removeAvatar(uid: string): Promise<string | null> {
  const u = await (await users()).findOneAndUpdate({ _id: uid }, { $unset: { avatar: '' } }, { returnDocument: 'after', projection: { picture: 1 } });
  if (!u) throw new HttpError(401, 'please sign in again');
  await repoint(uid, u.picture);
  return u.picture;
}
