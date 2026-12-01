// /studio/prize-preview — the top of the Sirpi contest band exactly as on /studio (same markup, styles, fire and prize
// code), for the admin's live preview (/admin/sirpi/prize shows it in a frame and sends the unsaved prize to it).
// Opened on its own it shows the current prize. Not indexed; only this site may frame it.
import type { Metadata } from 'next';
import Bonfire from '@/components/sirpi/Bonfire';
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
      <section className="sp-contest" data-yali-tone="dark">
        <div className="sp-contest__grid">
          <div className="sp-contest__intro">
            <p className="sp-eyebrow sp-mono">Monthly · Sirpi Open</p>
            <h2>The Stupid Problem <em>Prize.</em></h2>
            <p className="sp-contest__lede">Every month we ask for the silliest problem the crowd keeps creating: the honking that fixes nothing, the queue nobody needed. You post it, everyone votes, and we build a fix for the winner, free.</p>
          </div>
          <Bonfire />
        </div>
      </section>
      <PrizePreview initial={publicPrize(s)} closesAt={closesAt(month).toISOString()} postingClosesAt={postingClosesAt(month).toISOString()} monthLabel={monthLabel(month)} stats={stats} />
      <style>{`
        html, body { margin: 0; background: #121110; overflow: hidden; }
        .sp-preview .sp-contest { margin: 0; min-height: 100vh; }
        .sp-preview--phone .sp-contest { padding: 18px 16px; }
        .sp-preview--phone .sp-contest__intro { display: none; }
      `}</style>
    </div>
  );
}
