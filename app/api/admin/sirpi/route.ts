// Admin · Sirpi contest: one month's problems (all, hidden ones too), the months that have problems, the settings.
import { json, requireAdmin, route } from '@/lib/server/http';
import { adminProblems, contestMonths, contestStats, finalizeMonths, monthLabel, monthNow, phaseOf, postingClosesAt, closesAt, sirpiSettings } from '@/lib/server/sirpi';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request) => {
  await requireAdmin('sirpi');
  await finalizeMonths();
  const m = new URL(req.url).searchParams.get('month');
  const month = m && /^\d{4}-\d{2}$/.test(m) ? m : monthNow();
  const [problems, months, settings, stats] = await Promise.all([adminProblems(month), contestMonths(), sirpiSettings(), contestStats(month)]);
  return json({ month, monthLabel: monthLabel(month), current: monthNow(), phase: phaseOf(month), postingClosesAt: postingClosesAt(month).toISOString(), closesAt: closesAt(month).toISOString(), problems, months: months.map((x) => ({ month: x, label: monthLabel(x) })), settings, stats });
});
