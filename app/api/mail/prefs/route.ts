// Sirpi email choices, for the signed-in person or through the signed link in an email (t): GET, and
// POST { t?, activity?, news?, tz? }.
import { checkWrite, json, rateLimit, readJson, route, HttpError } from '@/lib/server/http';
import { getPrefs, setPrefs, uidFromToken } from '@/lib/server/mail/prefs';
import { getSession } from '@/lib/server/session';

export const dynamic = 'force-dynamic';

async function who(t: unknown) {
  if (t) {
    const uid = uidFromToken(t);
    if (!uid) throw new HttpError(400, 'this link is not valid any more');
    return uid;
  }
  const s = await getSession();
  if (!s) throw new HttpError(401, 'please sign in');
  return s.uid;
}

export const GET = route(async (req: Request) => json({ prefs: await getPrefs(await who(new URL(req.url).searchParams.get('t'))) }));

export const POST = route(async (req: Request) => {
  checkWrite(req);
  const b = await readJson<{ t?: string; activity?: boolean; news?: boolean; tz?: string }>(req, 2048);
  const uid = await who(b.t);
  rateLimit('mail-prefs:' + uid, 20, 10);
  return json({ prefs: await setPrefs(uid, b) });
});
