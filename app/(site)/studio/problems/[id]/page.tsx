// /studio/problems/<id> — one problem of the Stupid Problem Prize: where it stands, who posted it, voting and sharing,
// and more from its month and its author. Hidden or deleted problems are not found.
import type { Metadata } from 'next';
import { pageMeta } from '@/lib/seo';
import { notFound } from 'next/navigation';
import Footer from '@/components/Footer';
import { sirpiFooter } from '@/lib/content';
import SirpiNav from '@/components/sirpi/SirpiNav';
import ProblemActions from '@/components/sirpi/ProblemActions';
import SolutionForm from '@/components/sirpi/SolutionForm';
import { stagedSolutions } from '@/lib/server/sirpi-solutions';
import { hasDb } from '@/lib/server/db';
import { getSession } from '@/lib/server/session';
import { problemDetail } from '@/lib/server/sirpi';
import '../../studio.css';
import '../problems.css';
import { PROBLEM_LONG } from '@/lib/sirpi/limits';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ id: string }> };

const load = async (id: string, uid?: string) => (hasDb() ? problemDetail(id, uid).catch(() => null) : null);
const ago = (iso: string) => {
  const d = (Date.now() - Date.parse(iso)) / 86400000;
  if (d < 1 / 24) return 'just now';
  if (d < 1) return `${Math.floor(d * 24)} h ago`;
  if (d < 31) return `${Math.floor(d)} ${Math.floor(d) === 1 ? 'day' : 'days'} ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
};
const ordinal = (n: number) => { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const d = await load((await params).id);
  if (!d) return { title: 'Problem not found · Sirpi' };
  const t = d.item.text.length > 70 ? d.item.text.slice(0, 68) + '…' : d.item.text;
  return pageMeta({
    title: `“${t}” · Sirpi Stupid Problem Prize`,
    description: `${d.item.votes} ${d.item.votes === 1 ? 'vote' : 'votes'} in the ${d.monthLabel} Stupid Problem Prize. Vote for it, or post your own: we build a fix for the winner.`,
    path: `/studio/problems/${d.item.id}`,
    image: '/brand/og-sirpi.png',
  });
}

export default async function Page({ params }: Props) {
  const id = (await params).id;
  const s = await getSession();
  const d = await load(id, s?.uid);
  if (!d) notFound();
  const solutions = await stagedSolutions({ problemId: id, limit: 12 }).catch(() => []);
  const it = d.item;
  const when = d.phase === 'posting' ? `Voting open · posting closes ${new Date(d.postingClosesAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' })}, 12:00 noon`
    : d.phase === 'voting' ? 'Voting open until midnight · winner announced at 12:00 midnight' : `${d.monthLabel} · closed`;
  const monthQs = d.open ? '' : `?month=${d.month}`;

  return (
    <>
      <SirpiNav />
      <div className="bl-sirpi sp-pp">
        <main className="sp-pp__main sp-pd sp-paper">
          <a className="sp-pp__back sp-mono" href={`/studio/problems${monthQs}`}>← All problems, {d.monthLabel}</a>
          <article className={`sp-pd__card${d.won ? ' sp-is-winner' : ''}`}>
            <div className="sp-pd__meta sp-mono">
              {d.won ? <span className="sp-pp__badge">Winner · {d.monthLabel}</span> : <span className="sp-pd__rank">{ordinal(d.rank)} of {d.total}{d.open ? ' this month' : ` in ${d.monthLabel}`}</span>}
              <span>{when}</span>
            </div>
            <h1 className={`sp-pd__text${it.text.length > PROBLEM_LONG ? ' sp-pd__text--long' : ''}`}>“{it.text}”</h1>
            <div className="sp-pd__by">
              {it.author.picture ? <img src={it.author.picture} alt="" referrerPolicy="no-referrer" /> : <span className="sp-pd__initial">{it.author.name.slice(0, 1)}</span>}
              <div><b>{it.author.name}{it.mine ? ' (you)' : ''}</b><span className="sp-mono">{it.place ? `${it.place} · ` : ''}posted {ago(it.createdAt)}</span></div>
            </div>
            {d.won && d.prize && <p className="sp-pd__prize">Won the {d.monthLabel} prize: <b>{d.prize.type === 'cash' ? d.prize.label : d.prize.name}</b>. We’re carving the fix.</p>}
            <ProblemActions id={it.id} text={it.text} votes={it.votes} voted={it.voted} mine={it.mine} open={d.open} />
          </article>

          {solutions.length > 0 && (
            <section className="sp-pd__solutions">
              <h2 className="sp-mono">Solutions built for this problem</h2>
              <ul className="sp-built__list">
                {solutions.map((x) => (
                  <li key={x.id} className="sp-built__item">
                    <h4>{x.title}</h4>
                    <p className="sp-built__sum">{x.summary}</p>
                    <div className="sp-built__foot">
                      <span className="sp-built__by">{x.builder.picture && <img src={x.builder.picture} alt="" referrerPolicy="no-referrer" />}Built by <b>{x.builder.name}</b></span>
                      <a className="sp-built__open" href={x.url} target="_blank" rel="noopener nofollow ugc">See the solution</a>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <SolutionForm problemId={it.id} />

          <div className="sp-pd__more">
            {d.around.length > 0 && (
              <section>
                <h2 className="sp-mono">Top of {d.monthLabel}</h2>
                <ol className="sp-pd__list">
                  {d.around.map((p) => <li key={p.id}><a href={`/studio/problems/${p.id}`}>{p.text}</a><span className="sp-mono">{p.votes} {p.votes === 1 ? 'vote' : 'votes'} · {p.author.name}</span></li>)}
                </ol>
                <a className="sp-pp__back sp-mono" href={`/studio/problems${monthQs}`}>See all {d.total} →</a>
              </section>
            )}
            {d.byAuthor.length > 0 && (
              <section>
                <h2 className="sp-mono">More from {it.author.name}</h2>
                <ol className="sp-pd__list">
                  {d.byAuthor.map((p) => <li key={p.id}><a href={`/studio/problems/${p.id}`}>{p.text}</a><span className="sp-mono">{p.votes} {p.votes === 1 ? 'vote' : 'votes'} · {p.monthLabel}</span></li>)}
                </ol>
              </section>
            )}
          </div>
          {d.phase === 'posting' && <p className="sp-pd__cta">Got a stupider one? <a className="sp-btn" href="/studio#sp-contest">Post your problem</a></p>}
          <p className="sp-pd__terms"><a href="/studio/terms">Contest terms &amp; conditions</a></p>
        </main>
        <div className="sp-site-footer"><Footer base="/" {...sirpiFooter} /></div>
      </div>
    </>
  );
}
