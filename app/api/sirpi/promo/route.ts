// The home page's Sirpi popup: GET what it shows (never counts as a visit; cached 5 minutes), POST { event } adds one
// to today's totals ('shown' | 'clicked' | 'posted'; bots are not counted).
import { checkWrite, json, rateLimit, readJson, route, HttpError } from '@/lib/server/http';
import { countPromoEvent, promoView } from '@/lib/server/sirpi-promo';
import { visitHeaders, visitorHash } from '@/lib/server/sirpi-metrics';

export const dynamic = 'force-dynamic';

export const GET = route(async () => {
  const res = json(await promoView());
  res.headers.set('Cache-Control', 'public, max-age=300');
  return res;
});

export const POST = route(async (req: Request) => {
  checkWrite(req);
  const h = visitHeaders(req);
  rateLimit('sirpi-promo:' + h.ip, 12, 6);
  const { event } = await readJson<{ event?: string }>(req, 256);
  if (event !== 'shown' && event !== 'clicked' && event !== 'posted') throw new HttpError(400, 'unknown event');
  if (visitorHash(h)) await countPromoEvent(event);
  return json({ ok: true });
});
