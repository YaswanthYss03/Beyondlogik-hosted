// Sirpi contest: someone opened a share link (/sirpi?ref=<code>). The sharer gets their extra vote for the month once
// a friend opens it; the sharer's own visits never count (lib/server/sirpi.ts recordReferral).
import { after } from 'next/server';
import { checkWrite, json, rateLimit, readJson, route } from '@/lib/server/http';
import { onReferral } from '@/lib/server/mail/events';
import { getSession } from '@/lib/server/session';
import { recordReferral } from '@/lib/server/sirpi';
import { visitHeaders, visitorHash } from '@/lib/server/sirpi-metrics';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: Request) => {
  checkWrite(req);
  const h = visitHeaders(req);
  rateLimit('sirpi-ref:' + h.ip, 10, 5);
  const { code } = await readJson<{ code?: string }>(req, 512);
  const s = await getSession();
  const sharer = await recordReferral(String(code || ''), visitorHash(h), s?.uid || null);
  if (sharer) after(() => onReferral(sharer));
  return json({ ok: !!sharer });
});
