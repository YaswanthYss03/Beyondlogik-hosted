// The signed-in person's avatar: GET { avatar, suggestion, google }, PUT { avatar } saves it, DELETE goes back to the
// Google photo. Saving re-issues the session cookie with the new picture, so everything they post next carries it.
import { cookies } from 'next/headers';
import { checkWrite, json, rateLimit, readJson, requireUser, route } from '@/lib/server/http';
import { SESSION_COOKIE, cookieOptions, encodeSession, type Session } from '@/lib/server/session';
import { avatarFor, removeAvatar, saveAvatar } from '@/lib/server/users';

export const dynamic = 'force-dynamic';

const reissue = async (s: Session, picture: string | null) => {
  const { value, maxAge } = encodeSession({ uid: s.uid, email: s.email, name: s.name, picture });
  (await cookies()).set(SESSION_COOKIE, value, cookieOptions(maxAge));
};

export const GET = route(async () => {
  const s = await requireUser();
  return json({ ...(await avatarFor(s.uid)), picture: s.picture });
});

export const PUT = route(async (req: Request) => {
  checkWrite(req);
  const s = await requireUser();
  rateLimit('avatar:' + s.uid, 10, 5);
  const picture = await saveAvatar(s.uid, (await readJson<{ avatar?: unknown }>(req, 2048)).avatar);
  await reissue(s, picture);
  return json({ picture });
});

export const DELETE = route(async (req: Request) => {
  checkWrite(req);
  const s = await requireUser();
  rateLimit('avatar:' + s.uid, 10, 5);
  const picture = await removeAvatar(s.uid);
  await reissue(s, picture);
  return json({ picture });
});
