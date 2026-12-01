// /studio/prize-preview — the top of the Sirpi contest exactly as on /studio (same countdown, prize card, styles and
// prize code), for the admin's live preview (/admin/sirpi/prize shows it in a frame and sends the unsaved prize to it).
// Opened on its own it shows the current prize. Not indexed; only this site may frame it.
import type { Metadata } from 'next';
import ContestClock from '@/components/sirpi/ContestClock';
import PrizeCard from '@/components/sirpi/PrizeCard';
import PrizePreview from '@/components/sirpi/PrizePreview';
import { hasDb } from '@/lib/server/db';
import { closesAt, contestStats, monthLabel, monthNow, postingClosesAt, publicPrize, sirpiSettings } from '@/lib/server/sirpi';
import '../studio.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = { title: 'Prize preview · Sirpi', robots: { index: false, follow: false } };

export default async function Page({ searchParams }: { searchParams: Promise<{ device?: string }> }) {
  const month = monthNow();
  const phone = (await searchParams).device === 'phone';
  const [s, stats] = await Promise.all([sirpiSettings(), hasDb() ? contestStats(month).catch(() => ({ problems: 0, votes: 0 })) : { problems: 0, votes: 0 }]);
  return (
    <div className={`bl-sirpi sp-preview${phone ? ' sp-preview--phone' : ''}`}>
      <section className="sp-reg sp-paper">
        <div className="sp-reg__wrap">
          <header className="sp-reg__mast">
            <p className="sp-reg__dateline sp-mono"><span>Sirpi Open</span><span id="sp-contestMonth">This month</span><span>A new contest every month</span></p>
          </header>
          {/* compact for the admin's frame: the title and countdown beside the prize (phones: the countdown above it) */}
          <div className="sp-preview__grid">
            <div className="sp-preview__left">
              <h2>The Stupid Problem <em>Prize.</em></h2>
              <ContestClock />
            </div>
            <PrizeCard />
          </div>
        </div>
      </section>
      <PrizePreview initial={publicPrize(s)} closesAt={closesAt(month).toISOString()} postingClosesAt={postingClosesAt(month).toISOString()} monthLabel={monthLabel(month)} stats={stats} />
      <style>{`
        html, body { margin: 0; background: #fff; overflow: hidden; }
        .sp-preview .sp-reg { margin: 0; min-height: 100vh; padding: 40px 48px; }
        .sp-preview__grid { display: grid; grid-template-columns: minmax(0, 1.25fr) minmax(0, 1fr); gap: 64px; align-items: start; margin-top: 40px; }
        .sp-preview__left .sp-clock { margin-top: 48px; padding: 28px 0 0; border-left: 0; border-top: 1px solid var(--line); }
        .sp-preview .sp-prize__stage { aspect-ratio: 4 / 3; }
        .sp-preview--phone .sp-reg { padding: 22px 18px; }
        .sp-preview--phone .sp-preview__grid { grid-template-columns: 1fr; gap: 28px; margin-top: 24px; }
        .sp-preview--phone .sp-reg h2 { display: none; }
        .sp-preview--phone .sp-preview__left .sp-clock { margin-top: 0; padding-top: 0; border-top: 0; }
      `}</style>
    </div>
  );
}
