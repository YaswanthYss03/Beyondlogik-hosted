// /studio/problems — every problem of the Stupid Problem Prize, month by month (replaces the old "all problems" pop-up
// on /studio). Rendered on the server for a fast first view and search engines; sorting, search, more and voting in
// components/sirpi/ProblemsBoard.tsx.
import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import Footer from '@/components/Footer';
import { sirpiFooter } from '@/lib/content';
import SirpiNav from '@/components/sirpi/SirpiNav';
import ProblemsBoard from '@/components/sirpi/ProblemsBoard';
import { hasDb } from '@/lib/server/db';
import { getSession } from '@/lib/server/session';
import { cleanText, finalizeMonths, isMonth, listProblems, monthLabel, monthNow, phaseOf, postingClosesAt, publicMonths, publicPrize, sirpiSettings } from '@/lib/server/sirpi';
import '../studio.css';
import './problems.css';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ searchParams }: { searchParams: Promise<{ month?: string }> }): Promise<Metadata> {
  const m = (await searchParams).month;
  const month = isMonth(m) ? m : monthNow();
  return pageMeta({
    title: `All problems, ${monthLabel(month)} · Sirpi Stupid Problem Prize | Beyondlogik`,
    description: 'Every stupid problem posted to the Sirpi Stupid Problem Prize this month. Vote for the ones that make you sigh the loudest: we build a fix for the winner.',
    path: `/studio/problems${month === monthNow() ? '' : `?month=${month}`}`,
    image: '/brand/og-sirpi.png',
  });
}

export default async function Page({ searchParams }: { searchParams: Promise<{ month?: string; sort?: string; q?: string }> }) {
  const sp = await searchParams;
  const now = monthNow();
  const month = isMonth(sp.month) && sp.month <= now ? sp.month : now;
  const sort = sp.sort === 'new' ? 'new' : 'top';
  const q = cleanText(sp.q, 60);
  const s = await getSession();
  if (hasDb()) await finalizeMonths().catch(() => {}); // a month that just closed gets its winner
  const [page, months, settings] = hasDb()
    ? await Promise.all([listProblems({ month, sort, q, limit: 30, offset: 0, uid: s?.uid }), publicMonths(), sirpiSettings()]).catch(() => [null, [now], null] as const)
    : [null, [now], null] as const;
  const open = month === now;
  const phase = phaseOf(month);
  const prize = settings ? publicPrize(settings) : null;
  const noon = postingClosesAt(month).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });

  return (
    <>
      <SirpiNav />
      <div className="bl-sirpi sp-pp">
        <main className="sp-pp__main">
          <a className="sp-pp__back sp-mono" href="/studio#sp-contest">← The Stupid Problem Prize</a>
          <header className="sp-pp__head">
            <div>
              <p className="sp-eyebrow sp-mono">Sirpi Open · {monthLabel(month)}{phase === 'posting' ? ' · posting and voting open' : phase === 'voting' ? ' · voting open until midnight' : ' · closed'}</p>
              <h1>All problems<br /><em>{open ? 'this month.' : `${monthLabel(month)}.`}</em></h1>
              <p className="sp-pp__lede">
                {page ? <>{page.stats.problems} {page.stats.problems === 1 ? 'problem' : 'problems'} · {page.stats.votes} {page.stats.votes === 1 ? 'vote' : 'votes'}</> : 'The contest is offline right now.'}
                {phase === 'posting' && <> · posting closes {noon}, 12:00 noon</>}
                {phase === 'voting' && <> · posting has closed; the winner is announced at midnight</>}
                {open && prize && <> · prize: <b>{prize.type === 'cash' ? prize.label : prize.name}</b></>}
              </p>
            </div>
            {phase === 'posting' && <a className="sp-btn sp-pp__post" href="/studio#sp-contest">Post a problem</a>}
          </header>
          {page ? (
            <ProblemsBoard month={month} open={open} winnerId={settings?.winners[month] || null} initial={{ items: page.items, more: page.more, stats: page.stats }}
              sort={sort} q={q} months={months.map((m) => ({ month: m, label: monthLabel(m) }))} />
          ) : <p className="sp-pp__empty sp-mono">The contest is offline right now. Please check back soon.</p>}
          <p className="sp-pd__terms"><a href="/studio/terms">Contest terms &amp; conditions</a></p>
        </main>
        <div className="sp-site-footer"><Footer base="/" {...sirpiFooter} /></div>
      </div>
    </>
  );
}
