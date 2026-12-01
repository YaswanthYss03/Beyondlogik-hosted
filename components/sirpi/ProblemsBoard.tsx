'use client';
/** /studio/problems: every problem of a month, Most votes / Newest, search, more on demand, voting (this month only). */
import { useEffect, useRef, useState } from 'react';
import type { ProblemItem } from '@/lib/server/sirpi';
import { Account, VoteButton, sirpiApi, useSirpi } from './useSirpi';

type Page = { items: ProblemItem[]; more: boolean; stats: { problems: number; votes: number } };

export default function ProblemsBoard({ month, open, winnerId, initial, sort: sort0, q: q0, months }: {
  month: string; open: boolean; winnerId: string | null; initial: Page; sort: 'top' | 'new'; q: string; months: { month: string; label: string }[];
}) {
  const s = useSirpi();
  const [items, setItems] = useState(initial.items);
  const [more, setMore] = useState(initial.more);
  const [sort, setSort] = useState(sort0);
  const [q, setQ] = useState(q0);
  const [loading, setLoading] = useState(false);
  const seq = useRef(0), first = useRef(true);

  const fetchPage = async (reset: boolean) => {
    const n = ++seq.current;
    setLoading(true);
    try {
      const offset = reset ? 0 : items.length;
      const r = await sirpiApi<Page>(`/problems?month=${month}&sort=${sort}&limit=30&offset=${offset}&q=${encodeURIComponent(q.trim())}`);
      if (n !== seq.current) return;
      setItems((cur) => (reset ? r.items : [...cur, ...r.items])); setMore(r.more);
    } catch { if (n === seq.current) s.toast('Could not load the problems. Try again in a moment.', true); }
    finally { if (n === seq.current) setLoading(false); }
  };
  // sort or search changed: reload, and keep the address in step (shareable, survives a reload)
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    const u = new URL(location.href);
    if (sort === 'top') u.searchParams.delete('sort'); else u.searchParams.set('sort', sort);
    if (q.trim()) u.searchParams.set('q', q.trim()); else u.searchParams.delete('q');
    history.replaceState(null, '', u);
    const t = window.setTimeout(() => fetchPage(true), q !== q0 ? 280 : 0);
    return () => clearTimeout(t);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sort, q]);
  // signing in or out changes which votes are "mine"
  const meId = s.me?.id;
  const known = useRef(false);
  useEffect(() => { if (!s.ready) return; if (known.current) fetchPage(true); known.current = true; // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meId, s.ready]);

  const onVote = (it: ProblemItem) => s.requireLogin('vote', async () => {
    const r = await s.vote(it.id);
    if (r) setItems((cur) => cur.map((x) => (x.id === it.id ? { ...x, votes: r.votes, voted: r.voted } : x)));
  });
  const ranked = sort === 'top' && !q.trim();

  return (
    <>
      <Account s={s} />
      {/* month, sort and search: one ruled bar that stays under the nav while the list scrolls */}
      <div className="sp-pp__tools">
        <label className="sp-pp__field">
          <span className="sp-mono">Month</span>
          <select value={month} onChange={(e) => { location.href = `/studio/problems${e.target.value === months[0]?.month ? '' : `?month=${e.target.value}`}`; }}>
            {months.map((m) => <option key={m.month} value={m.month}>{m.label}{m.month === months[0]?.month ? ' (now)' : ''}</option>)}
          </select>
        </label>
        <div className="sp-pp__sort" role="group" aria-label="Sort problems">
          <span className="sp-mono" aria-hidden="true">Sort</span>
          <button type="button" aria-pressed={sort === 'top'} onClick={() => setSort('top')}>Most votes</button>
          <button type="button" aria-pressed={sort === 'new'} onClick={() => setSort('new')}>Newest</button>
        </div>
        <label className="sp-pp__field sp-pp__search">
          <span className="sp-mono">Search</span>
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Problems or places" />
        </label>
      </div>

      {!items.length ? (
        <p className="sp-pp__empty sp-mono">{loading ? 'Loading…' : q.trim() ? 'Nothing matches that search.' : open ? 'No problems yet this month. Be the first to post one.' : 'No problems in this month.'}</p>
      ) : (
        <ol className="sp-board sp-pp__list" aria-busy={loading}>
          {items.map((it, i) => (
            <li key={it.id} className={`${it.mine ? 'sp-is-mine' : ''}${winnerId === it.id ? ' sp-is-winner' : ''}`}>
              <span className="sp-board__rank" aria-hidden="true">{ranked ? String(i + 1).padStart(2, '0') : '—'}</span>
              <div className="sp-board__text">
                {winnerId === it.id && <span className="sp-pp__badge sp-mono">Winner</span>}
                <a href={`/studio/problems/${it.id}`} className="sp-board__link">{it.text}</a>
                <span className="sp-board__where">
                  {it.place ? `${it.place} · ` : ''}
                  <span className="sp-board__by">{it.author.picture && <img src={it.author.picture} alt="" referrerPolicy="no-referrer" loading="lazy" />}by {it.author.name}{it.mine ? ' (you)' : ''}</span>
                </span>
              </div>
              <VoteButton votes={it.votes} voted={it.voted} mine={it.mine} open={open} text={it.text} onClick={() => onVote(it)} />
            </li>
          ))}
        </ol>
      )}
      {more && <button type="button" className="sp-pp__more" onClick={() => fetchPage(false)} disabled={loading}>{loading ? 'Loading…' : 'Load more'}</button>}
      {s.ui}
    </>
  );
}
