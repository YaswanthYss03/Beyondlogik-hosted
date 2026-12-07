// One-click unsubscribe from an email's List-Unsubscribe header (RFC 8058): POST ?t=<token>&c=activity|news|all.
// Opening the link (GET, as mail scanners also do) changes nothing: it shows the settings page with a button.
import { json, route, HttpError } from '@/lib/server/http';
import { setPrefs, uidFromToken } from '@/lib/server/mail/prefs';

export const dynamic = 'force-dynamic';

const params = (req: Request) => {
  const q = new URL(req.url).searchParams;
  const c = q.get('c');
  return { t: q.get('t') || '', c: c === 'activity' || c === 'news' ? c : 'all' };
};

export const POST = route(async (req: Request) => {
  const { t, c } = params(req);
  const uid = uidFromToken(t);
  if (!uid) throw new HttpError(400, 'this link is not valid');
  await setPrefs(uid, c === 'all' ? { activity: false, news: false } : { [c]: false });
  return json({ ok: true });
});

export function GET(req: Request) {
  const { t, c } = params(req);
  return new Response(null, { status: 303, headers: { Location: `/sirpi/email?t=${encodeURIComponent(t)}&off=${c}` } });
}
