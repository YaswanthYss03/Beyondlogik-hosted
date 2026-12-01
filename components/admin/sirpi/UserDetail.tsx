'use client';
/** Admin · one Sirpi participant: totals, month by month, their problems (with rank), wins, and everything they did. */
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/firebase-client';
import { toast, timeAgo } from '../ui';
import { Avatar, Bars, C, ChartCard, Seg, nf } from './charts';

type Prize = null | { type: 'cash'; label: string } | { type: 'goody'; name: string; image: string };
type Data = {
  user: { uid: string; name: string; email: string; picture: string | null; google: string | null; hasAvatar: boolean; joinedAt: string | null; lastLoginAt: string | null };
  totals: { problems: number; hidden: number; upvotes: number; votes: number; wins: number; goody: number; cash: number; bestRank: number | null; avgVotes: number; months: number; visitDays: number; friends: number; solutions: number; solutionsStaged: number; firstAt: string | null; lastAt: string | null };
  problems: { id: string; text: string; place: string; month: string; monthLabel: string; votes: number; status: 'visible' | 'hidden'; rank: number | null; of: number; won: boolean; createdAt: string }[];
  voted: { problemId: string; text: string; author: string; votes: number; month: string; at: string }[];
  wins: { month: string; monthLabel: string; problemId: string; text: string; votes: number; prize: Prize; prizeType: 'cash' | 'goody' | null; at: string }[];
  monthly: { month: string; label: string; problems: number; upvotes: number; votes: number }[];
  timeline: ({ kind: 'post'; at: string; text: string; id: string; votes: number; status: string; rank: number | null; month: string } | { kind: 'vote'; at: string; text: string; id: string; author: string } | { kind: 'win'; at: string; text: string; id: string; month: string; prize: Prize })[];
};
const date = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });
const prizeText = (p: Prize) => (!p ? 'prize not set' : p.type === 'cash' ? `${p.label} cash` : p.name);
const SERIES = [{ name: 'Problems posted', color: C.blue }, { name: 'Upvotes received', color: C.orange }, { name: 'Votes cast', color: C.aqua }];

export default function UserDetail({ uid }: { uid: string }) {
  const [d, setD] = useState<Data | null>(null);
  const [err, setErr] = useState('');
  const [kind, setKind] = useState<'all' | 'post' | 'vote' | 'win'>('all');
  useEffect(() => { api<Data>(`/api/admin/sirpi/users/${encodeURIComponent(uid)}`).then(setD).catch((e) => { setErr(e.message); toast(e.message, 'error'); }); }, [uid]);
  const events = useMemo(() => (d ? d.timeline.filter((e) => kind === 'all' || e.kind === kind) : []), [d, kind]);
  if (!d) return <div className="adm-page"><a href="/admin/sirpi/users" className="adm-back">All participants</a><p className="adm-muted">{err || 'Loading…'}</p></div>;
  const { user: u, totals: t } = d;

  return (
    <div className="adm-page">
      <a href="/admin/sirpi/users" className="adm-back">All participants</a>
      <section className="adm-card adm-profile">
        <Avatar src={u.picture} name={u.name} size={88} />
        <div className="adm-profile-main">
          <h1>{u.name}</h1>
          <p className="adm-sub">{u.email ? <a href={`mailto:${u.email}`}>{u.email}</a> : 'no email on record'}</p>
          <div className="adm-badges">
            {t.wins > 0 && <span className="adm-pill is-goody">Winner ×{t.wins}</span>}
            <span className="adm-pill">{u.hasAvatar ? 'Made an avatar' : 'Google photo'}</span>
            {t.months >= 2 && <span className="adm-pill is-published">Came back {t.months} months</span>}
          </div>
        </div>
        <dl className="adm-facts adm-facts-col">
          <div><dt>Signed up</dt><dd>{date(u.joinedAt)}</dd></div>
          <div><dt>First took part</dt><dd>{date(t.firstAt)}</dd></div>
          <div><dt>Last active</dt><dd>{t.lastAt ? timeAgo(t.lastAt) : '—'}</dd></div>
          <div><dt>Last sign-in</dt><dd>{u.lastLoginAt ? timeAgo(u.lastLoginAt) : '—'}</dd></div>
        </dl>
      </section>

      <section className="adm-kpis">
        <div className="adm-kpi adm-kpi-hero"><span>Upvotes received</span><b>{nf(t.upvotes)}</b><small>on {nf(t.problems)} visible {t.problems === 1 ? 'problem' : 'problems'}</small></div>
        <div className="adm-kpi"><span>Problems posted</span><b>{nf(t.problems)}</b><small>{t.hidden ? `+${t.hidden} hidden` : 'none hidden'}</small></div>
        <div className="adm-kpi"><span>Votes cast</span><b>{nf(t.votes)}</b><small>for other people’s problems</small></div>
        <div className="adm-kpi"><span>Prizes won</span><b>{nf(t.wins)}</b><small>{t.goody} goody · {t.cash} cash</small></div>
        <div className="adm-kpi"><span>Best rank</span><b>{t.bestRank ? `#${t.bestRank}` : '—'}</b><small>in a month</small></div>
        <div className="adm-kpi"><span>Votes per problem</span><b>{nf(t.avgVotes, 1)}</b><small>average</small></div>
        <div className="adm-kpi"><span>Months active</span><b>{nf(t.months)}</b><small>{nf(t.visitDays)} days visited signed in</small></div>
        <div className="adm-kpi"><span>Friends brought</span><b>{nf(t.friends)}</b><small>opened their share link</small></div>
        <div className="adm-kpi"><span>Solutions sent</span><b>{nf(t.solutions)}</b><small>{nf(t.solutionsStaged)} staged</small></div>
      </section>

      {d.monthly.length > 0 && (
        <ChartCard title="Month by month" sub="What they posted, the upvotes those got, and the votes they cast" legend={SERIES}
          table={{ head: ['Month', ...SERIES.map((s) => s.name)], rows: d.monthly.map((m) => [m.label, m.problems, m.upvotes, m.votes]).reverse() }}>
          <Bars name="Month by month activity" mode="group" series={SERIES} height={220}
            rows={d.monthly.map((m) => ({ label: `${m.label.slice(0, 3)} ’${m.month.slice(2, 4)}`, tip: m.label, values: [m.problems, m.upvotes, m.votes] }))} />
        </ChartCard>
      )}

      {d.wins.length > 0 && (
        <section className="adm-card">
          <h2>Wins</h2>
          <ul className="adm-winners">
            {d.wins.map((w) => (
              <li key={w.month}>
                <span className={`adm-pill ${w.prizeType === 'goody' ? 'is-goody' : 'is-cash'}`}>{w.prizeType === 'goody' ? 'Goody' : 'Cash'}</span>
                <div><span className="adm-eyebrow">{w.monthLabel}</span><p>“{w.text}”</p><small className="adm-muted">{nf(w.votes)} votes</small></div>
                <b className="adm-winner-prize">{prizeText(w.prize)}</b>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="adm-card">
        <h2>Problems posted <span className="adm-muted">({d.problems.length})</span></h2>
        {!d.problems.length ? <p className="adm-muted adm-nodata">They have only voted so far.</p> : (
          <div className="adm-table-wrap">
            <table className="adm-table adm-table-compact">
              <thead><tr><th>Problem</th><th>Month</th><th>Votes</th><th>Rank</th><th>Status</th><th aria-label="Links" /></tr></thead>
              <tbody>
                {d.problems.map((p) => (
                  <tr key={p.id} className={p.status === 'hidden' ? 'adm-dim' : ''}>
                    <td style={{ minWidth: 260 }}>{p.text}{p.place && <small className="adm-muted" style={{ display: 'block' }}>{p.place}</small>}{p.won && <span className="adm-pill is-goody">Winner</span>}</td>
                    <td>{p.monthLabel}</td>
                    <td><b>{nf(p.votes)}</b></td>
                    <td>{p.rank ? <>#{p.rank} <small className="adm-muted">of {p.of}</small></> : '—'}</td>
                    <td><span className={`adm-pill is-${p.status === 'visible' ? 'published' : 'draft'}`}>{p.status === 'visible' ? 'Visible' : 'Hidden'}</span></td>
                    <td className="adm-actions">{p.status === 'visible' && <a href={`/studio/problems/${p.id}`} target="_blank" rel="noopener">View</a>}<a href={`/admin/sirpi/problems?month=${p.month}&open=${p.id}`}>Manage</a></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className="adm-card">
        <div className="adm-chart-head">
          <div><h2>History</h2><p className="adm-sub">Everything they did, newest first</p></div>
          <Seg label="Show" value={kind} onChange={setKind} options={[{ value: 'all', label: 'All' }, { value: 'post', label: 'Posts' }, { value: 'vote', label: 'Votes' }, { value: 'win', label: 'Wins' }]} />
        </div>
        {!events.length ? <p className="adm-muted adm-nodata">Nothing here.</p> : (
          <ol className="adm-timeline">
            {events.map((e, i) => (
              <li key={i} className={`is-${e.kind}`}>
                <span className="adm-tl-dot" aria-hidden="true">{e.kind === 'post' ? '✎' : e.kind === 'vote' ? '▲' : '★'}</span>
                <div>
                  <p>
                    {e.kind === 'post' && <>Posted <q>{e.text}</q> <small className="adm-muted">· {e.month} · {nf(e.votes)} votes{e.rank ? ` · #${e.rank}` : ''}{e.status === 'hidden' ? ' · hidden' : ''}</small></>}
                    {e.kind === 'vote' && <>Voted for <q>{e.text}</q>{e.author && <small className="adm-muted"> by {e.author}</small>}</>}
                    {e.kind === 'win' && <>Won {e.month} with <q>{e.text}</q> <small className="adm-muted">· {prizeText(e.prize)}</small></>}
                  </p>
                  <time dateTime={e.at}>{when(e.at)}</time>
                </div>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}
