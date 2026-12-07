/**
 * A person's email choices (users.mail) and the signed links in each email: a token names the person without a sign-in,
 * so "unsubscribe" works from any phone. Tokens never expire (an old email's unsubscribe link must keep working); they
 * only allow changing these email choices.
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { getDb, hasDb } from '../db';
import { HttpError } from '../http';
import type { UserDoc, UserMail } from '../users';
import { abs } from '@/lib/seo';

export const usersCol = async () => (await getDb()).collection<UserDoc>('users');

const secret = () => process.env.AUTH_SECRET || (process.env.NODE_ENV === 'production' ? '' : 'dev-only-insecure-mail-secret');
const sign = (uid: string) => {
  const s = secret();
  if (!s) throw new Error('AUTH_SECRET is required');
  return createHmac('sha256', s).update(`mail:${uid}`).digest('base64url').slice(0, 32);
};
export const mailToken = (uid: string) => `${Buffer.from(uid).toString('base64url')}.${sign(uid)}`;
export function uidFromToken(token: unknown): string | null {
  const [a, mac] = String(token || '').split('.');
  if (!a || !mac) return null;
  const uid = Buffer.from(a, 'base64url').toString('utf8');
  const want = Buffer.from(sign(uid)), got = Buffer.from(mac);
  return want.length === got.length && timingSafeEqual(want, got) ? uid : null;
}

export const settingsUrl = (uid: string, extra = '') => abs(`/sirpi/email?t=${mailToken(uid)}${extra}`);
export const oneClickUrl = (uid: string, category: 'activity' | 'news' | 'all') => abs(`/api/mail/unsubscribe?t=${mailToken(uid)}&c=${category}`);

const validTz = (tz: unknown) => {
  if (typeof tz !== 'string' || tz.length > 60 || !/^[A-Za-z_+\-/0-9]+$/.test(tz)) return null;
  try { new Intl.DateTimeFormat('en-US', { timeZone: tz }); return tz; } catch { return null; }
};

export type PrefsView = { activity: boolean; news: boolean | null; tz: string | null; stopped: boolean };
export const viewOf = (m: UserMail | undefined): PrefsView => ({ activity: m?.activity !== false, news: m?.news ?? null, tz: m?.tz ?? null, stopped: !!m?.stopped });

export async function getPrefs(uid: string): Promise<(PrefsView & { email: string }) | null> {
  if (!hasDb()) return null;
  const u = await (await usersCol()).findOne({ _id: uid }, { projection: { mail: 1, email: 1 } });
  return u ? { ...viewOf(u.mail), email: u.email.replace(/^(.{1,2}).*(@.*)$/, '$1•••$2') } : null;
}

/** save choices; turning anything on again also lifts a stop after bounces or a spam report */
export async function setPrefs(uid: string, patch: { activity?: unknown; news?: unknown; tz?: unknown }) {
  const set: Record<string, unknown> = {}, unset: Record<string, ''> = {};
  if (typeof patch.activity === 'boolean') set['mail.activity'] = patch.activity;
  if (typeof patch.news === 'boolean') { set['mail.news'] = patch.news; set['mail.newsAt'] = new Date(); }
  if (patch.activity === true || patch.news === true) { unset['mail.stopped'] = ''; unset['mail.bounces'] = ''; }
  const tz = validTz(patch.tz);
  if (tz) set['mail.tz'] = tz;
  if (!Object.keys(set).length) return getPrefs(uid);
  const r = await (await usersCol()).updateOne({ _id: uid }, { $set: set, ...(Object.keys(unset).length ? { $unset: unset } : {}) });
  if (!r.matchedCount) throw new HttpError(404, 'account not found');
  return getPrefs(uid);
}
