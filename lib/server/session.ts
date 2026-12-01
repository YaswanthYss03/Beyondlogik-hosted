/**
 * Site sign-in (server only). People sign in with Google through Firebase Authentication in the browser; the Firebase ID
 * token is checked once (lib/server/firebase.ts) and exchanged for this site's own session cookie: HttpOnly, signed with
 * AUTH_SECRET (HMAC-SHA256), 30 days. The same session is used for comments/reactions and for the admin panel.
 *
 * Admin access is per module (insights now; more later): emails in ADMIN_EMAILS are owners of every module; the
 * admin_users collection can grant single modules: { email, modules: ['insights'] } or ['*'].
 */
import { createHmac, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { getDb, hasDb } from './db';

export const SESSION_COOKIE = 'bl_session';
const MAX_AGE = 30 * 86400;

export interface Session { uid: string; email: string; name: string; picture: string | null; exp: number }
export type AdminModule = 'insights' | (string & {});

const secret = () => {
  const s = process.env.AUTH_SECRET || process.env.SESSION_SECRET;
  if (!s || s.length < 32) {
    if (process.env.NODE_ENV === 'production') throw new Error('AUTH_SECRET (32+ characters) is required');
    return 'dev-only-insecure-auth-secret-change-me-0123456789';
  }
  return s;
};
const sign = (data: string) => createHmac('sha256', secret()).update(data).digest('base64url');

export function encodeSession(s: Omit<Session, 'exp'>): { value: string; maxAge: number } {
  const payload = Buffer.from(JSON.stringify({ ...s, exp: Math.floor(Date.now() / 1000) + MAX_AGE })).toString('base64url');
  return { value: `${payload}.${sign(payload)}`, maxAge: MAX_AGE };
}

export function decodeSession(value: string | undefined): Session | null {
  if (!value) return null;
  const [payload, mac] = value.split('.');
  if (!payload || !mac) return null;
  const want = Buffer.from(sign(payload)), got = Buffer.from(mac);
  if (want.length !== got.length || !timingSafeEqual(want, got)) return null;
  try {
    const s = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Session;
    return s.exp > Date.now() / 1000 ? s : null;
  } catch { return null; }
}

export async function getSession(): Promise<Session | null> {
  return decodeSession((await cookies()).get(SESSION_COOKIE)?.value);
}

export const cookieOptions = (maxAge: number) => ({
  httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax' as const, path: '/', maxAge,
});

const ownerEmails = () => new Set(String(process.env.ADMIN_EMAILS || '').split(',').map((e) => e.trim().toLowerCase()).filter(Boolean));

/** the admin modules this person may open ('*' = all) */
export async function adminModules(s: Session | null): Promise<string[]> {
  if (!s) return [];
  const email = s.email.toLowerCase();
  if (ownerEmails().has(email)) return ['*'];
  if (!hasDb()) return [];
  const row = await (await getDb()).collection<{ email: string; modules: string[] }>('admin_users').findOne({ email });
  return row?.modules || [];
}

export async function canAdmin(s: Session | null, module: AdminModule): Promise<boolean> {
  const m = await adminModules(s);
  return m.includes('*') || m.includes(module);
}
