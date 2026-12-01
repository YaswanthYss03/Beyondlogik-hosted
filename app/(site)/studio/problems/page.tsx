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
        <main className="sp-pp__main sp-paper">
          <a className="sp-pp__back sp-mono" href="/studio#sp-contest">← The Stupid Problem Prize</a>
          <header className="sp-pp__mast">
            <p className="sp-reg__dateline sp-mono">
              <span>Sirpi Open</span>
              <span>{monthLabel(month)}</span>
              <span>{phase === 'posting' ? 'Posting and voting open' : phase === 'voting' ? 'Voting open until midnight' : 'Closed'}</span>
            </p>
            <div className="sp-pp__head">
              <h1>All problems<br /><em>{open ? 'this month.' : `${monthLabel(month)}.`}</em></h1>
              <div className="sp-pp__side">
                <dl className="sp-pp__facts">
                  {page && <div><dt className="sp-mono">Problems</dt><dd>{page.stats.problems}</dd></div>}
                  {page && <div><dt className="sp-mono">Votes</dt><dd>{page.stats.votes}</dd></div>}
                  {open && prize && <div><dt className="sp-mono">Prize</dt><dd>{prize.type === 'cash' ? prize.label : prize.name}</dd></div>}
                  <div>
                    <dt className="sp-mono">{phase === 'posting' ? 'Posting closes' : phase === 'voting' ? 'Winner announced' : 'Status'}</dt>
                    <dd>{phase === 'posting' ? `${noon}, 12:00 noon IST` : phase === 'voting' ? 'Midnight tonight, IST' : 'Closed'}</dd>
                  </div>
                </dl>
                {phase === 'posting' && <a className="sp-btn sp-pp__post" href="/studio#sp-contest">Post a problem</a>}
              </div>
            </div>
          </header>
          {page ? (
            <ProblemsBoard month={month} open={open} winnerId={settings?.winners[month] || null} initial={{ items: page.items, more: page.more, stats: page.stats }}
              sort={sort} q={q} months={months.map((m) => ({ month: m, label: monthLabel(m) }))} />
          ) : <p className="sp-pp__empty">The contest is offline right now. Please check back soon.</p>}
          <p className="sp-pd__terms"><a href="/studio/terms">Contest terms &amp; conditions</a></p>
        </main>
        <div className="sp-site-footer"><Footer base="/" {...sirpiFooter} /></div>
      </div>
    </>
  );
}
