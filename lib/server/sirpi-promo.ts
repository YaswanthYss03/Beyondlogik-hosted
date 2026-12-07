/**
 * The home page's Sirpi popup (server only): what it shows (read-only: it never counts as a visit to Sirpi), and plain
 * daily totals of how often it was shown, used and led to a posted problem (sirpi_promo: { _id: day, shown, clicked,
 * posted }). Nothing about who.
 */
import { getDb, hasDb } from './db';
import { dayKey } from './sirpi-metrics';
import { closesAt, contestStats, monthLabel, monthNow, phaseOf, postingClosesAt, publicPrize, sirpiSettings } from './sirpi';

export async function promoView() {
  if (!hasDb()) return { on: false as const };
  const month = monthNow();
  const s = await sirpiSettings();
  if (s.promo === false) return { on: false as const };
  const stats = await contestStats(month);
  return { on: true as const, month, monthLabel: monthLabel(month), phase: phaseOf(month), postingClosesAt: postingClosesAt(month).toISOString(), closesAt: closesAt(month).toISOString(), prize: publicPrize(s), problems: stats.problems };
}

export type PromoEvent = 'shown' | 'clicked' | 'posted';
export async function countPromoEvent(event: PromoEvent) {
  if (!hasDb()) return;
  await (await getDb()).collection<{ _id: string }>('sirpi_promo').updateOne({ _id: dayKey(new Date()) }, { $inc: { [event]: 1 } }, { upsert: true });
}

/** totals between two days (YYYY-MM-DD, inclusive) */
export async function promoTotals(from: string, to: string) {
  const out = { shown: 0, clicked: 0, posted: 0 };
  if (!hasDb()) return out;
  const rows = await (await getDb()).collection<{ _id: string; shown?: number; clicked?: number; posted?: number }>('sirpi_promo').find({ _id: { $gte: from, $lte: to } }).toArray();
  for (const r of rows) { out.shown += r.shown || 0; out.clicked += r.clicked || 0; out.posted += r.posted || 0; }
  return out;
}
