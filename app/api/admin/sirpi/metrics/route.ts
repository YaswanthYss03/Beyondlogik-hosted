// Admin · Sirpi dashboard numbers for a period: ?days=7|30|90|365|0 (0 = since the start), compared with the period before.
import { json, requireAdmin, route } from '@/lib/server/http';
import { RANGES, sirpiMetrics, type Range } from '@/lib/server/sirpi-metrics';
import { promoTotals } from '@/lib/server/sirpi-promo';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request) => {
  await requireAdmin('sirpi');
  const d = Number(new URL(req.url).searchParams.get('days') ?? 30) as Range;
  const m = await sirpiMetrics(RANGES.includes(d) ? d : 30);
  return json({ ...m, promo: await promoTotals(m.range.from, m.range.to) });
});
