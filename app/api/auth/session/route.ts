// Sign-in for the whole site: the browser signs in with Google via Firebase and posts the Firebase ID token here once;
// we verify it and set our own session cookie (lib/server/session.ts). GET = who am I, DELETE = sign out.
import { cookies } from 'next/headers';
import { checkWrite, json, rateLimit, readJson, route, HttpError } from '@/lib/server/http';
import { SESSION_COOKIE, adminModules, cookieOptions, encodeSession, getSession } from '@/lib/server/session';
import { verifyGoogleIdToken } from '@/lib/server/firebase';
import { upsertUser } from '@/lib/server/users';

export const dynamic = 'force-dynamic';

const view = async (s: Awaited<ReturnType<typeof getSession>>) =>
  ({ user: s && { uid: s.uid, name: s.name, email: s.email, picture: s.picture }, admin: await adminModules(s) });

export const GET = route(async () => json(await view(await getSession())));

export const POST = route(async (req: Request) => {
  checkWrite(req);
  rateLimit('signin:' + (req.headers.get('x-forwarded-for') || 'local').split(',')[0], 10, 10);
  const { idToken } = await readJson<{ idToken?: string }>(req, 8192);
  if (!idToken) throw new HttpError(400, 'idToken missing');
  let u;
  try { u = await verifyGoogleIdToken(idToken); }
  catch (e) { if ((e as { status?: number }).status) throw e; throw new HttpError(401, 'Google sign-in could not be verified'); }
  const picture = await upsertUser(u); // their own avatar, once they have made one
  const { value, maxAge } = encodeSession({ ...u, picture });
  (await cookies()).set(SESSION_COOKIE, value, cookieOptions(maxAge));
  return json(await view({ ...u, picture, exp: 0 }));
});

export const DELETE = route(async (req: Request) => {
  checkWrite(req);
  (await cookies()).set(SESSION_COOKIE, '', cookieOptions(0));
  return json({ ok: true });
});
