'use client';
/** Admin · Sirpi dashboard: how the contest is doing, for a chosen period against the one before. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/firebase-client';
import type { SirpiMetrics } from '@/lib/server/sirpi-metrics';
import { toast, timeAgo } from '../ui';
import { Avatar, Bars, C, ChartCard, Delta, HBars, Heatmap, LineChart, Seg, nf, seqColor, seqInk } from './charts';

type Range = 7 | 30 | 90 | 365 | 0;
const RANGES: { value: Range; label: string }[] = [{ value: 7, label: '7 days' }, { value: 30, label: '30 days' }, { value: 90, label: '90 days' }, { value: 365, label: '12 months' }, { value: 0, label: 'All time' }];
type Metric = 'active' | 'newP' | 'problems' | 'votes' | 'visitors';
const METRICS: { value: Metric; label: string; name: string }[] = [
  { value: 'active', label: 'Participants', name: 'Active participants' },
  { value: 'newP', label: 'New', name: 'New participants' },
  { value: 'problems', label: 'Problems', name: 'Problems posted' },
  { value: 'votes', label: 'Votes', name: 'Votes cast' },
  { value: 'visitors', label: 'Visitors', name: 'Page visitors' },
];
const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const HOURS = Array.from({ length: 24 }, (_, h) => (h === 0 ? '12a' : h < 12 ? `${h}a` : h === 12 ? '12p' : `${h - 12}p`));
const pct = (x: number, d = 0) => `${nf(x * 100, d)}%`;
const short = (day: string) => new Date(day + 'T00:00:00Z').toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'UTC' });
const long = (day: string) => new Date(day + 'T00:00:00Z').toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const prizeText = (p: { type: 'cash'; label: string } | { type: 'goody'; name: string } | null) => (!p ? '—' : p.type === 'cash' ? `${p.label} cash` : p.name);

export default function SirpiDashboard() {
  const [range, setRange] = useState<Range>(30);
  const [m, setM] = useState<(SirpiMetrics & { promo?: { shown: number; clicked: number; posted: number } }) | null>(null);
  const [loading, setLoading] = useState(false);
  const [metric, setMetric] = useState<Metric>('active');
  const [grain, setGrain] = useState<'day' | 'week'>('day');
  const load = useCallback((r: Range) => {
    setLoading(true);
    api<SirpiMetrics>(`/api/admin/sirpi/metrics?days=${r}`).then(setM).catch((e) => toast(e.message, 'error')).finally(() => setLoading(false));
  }, []);
  useEffect(() => { load(range); }, [load, range]);
  useEffect(() => { if (range === 0 || range === 365) setGrain('week'); }, [range]);

  const series = useMemo(() => {
    if (!m) return [];
    return grain === 'day'
      ? m.daily.map((d) => ({ label: short(d.day), tip: long(d.day), v: d[metric] }))
      : m.weekly.map((w) => ({ label: short(w.week), tip: `Week of ${long(w.week)}${w.partial ? ' (so far)' : ''}`, v: w[metric] }));
  }, [m, grain, metric]);

  if (!m) return <div className="adm-page"><p className="adm-muted">{loading ? 'Loading the numbers…' : 'No data.'}</p></div>;
  const { cur, prev } = m.tiles;
  const cmp = !m.range.all;
  const vsLabel = cmp ? `vs the ${m.range.days} days before` : '';
  const metricName = METRICS.find((x) => x.value === metric)!.name;
  const heatTotal = m.heat.flat().reduce((a, b) => a + b, 0);
  const lc = m.current;

  return (
    <div className="adm-page adm-dash">
      <div className="adm-page-head">
        <div>
          <h1>Sirpi dashboard</h1>
          <p className="adm-sub">{long(m.range.from)} – {long(m.range.to)} · days and hours in IST{loading ? ' · updating…' : ''}</p>
        </div>
        <div className="adm-row">
          <a className="adm-btn ghost" href="/sirpi#sp-contest" target="_blank" rel="noopener">View on site</a>
          <button type="button" className="adm-btn ghost" onClick={() => load(range)} disabled={loading}>Refresh</button>
        </div>
      </div>
      {m.pendingSolutions > 0 && (
        <div className="adm-dash-alert"><b>{m.pendingSolutions} {m.pendingSolutions === 1 ? 'solution is' : 'solutions are'} waiting for review.</b><a className="adm-btn" href="/admin/sirpi/solutions">Review</a></div>
      )}
      <div className="adm-filterbar">
        <Seg label="Period" value={range} options={RANGES} onChange={setRange} small={false} />
        {cmp && <span className="adm-muted">Changes are {vsLabel}.</span>}
      </div>

      {/* headline numbers */}
      <section className="adm-kpis">
        <div className="adm-kpi adm-kpi-hero">
          <span>Active participants</span>
          <b>{nf(cur.active)}</b>
          <Delta cur={cur.active} prev={prev.active} show={cmp} />
          <small>people who posted or voted</small>
        </div>
        {[
          { k: 'New participants', v: cur.newP, p: prev.newP, s: 'took part for the first time' },
          { k: 'Returning', v: cur.returning, p: prev.returning, s: 'had taken part before' },
          { k: 'Problems posted', v: cur.problems, p: prev.problems, s: `by ${nf(cur.posters)} ${cur.posters === 1 ? 'person' : 'people'}` },
          { k: 'Votes cast', v: cur.votes, p: prev.votes, s: `by ${nf(cur.voters)} ${cur.voters === 1 ? 'person' : 'people'}` },
          { k: 'Page visitors', v: cur.visitors, p: prev.visitors, s: 'unique per day, summed' },
          { k: 'Signed-in people', v: cur.signedIn, p: prev.signedIn, s: 'visited signed in' },
        ].map((t) => (
          <div key={t.k} className="adm-kpi"><span>{t.k}</span><b>{nf(t.v)}</b><Delta cur={t.v} prev={t.p} show={cmp} /><small>{t.s}</small></div>
        ))}
      </section>

      {/* the Sirpi popup on the home page (switch it in Prize & rules) */}
      {m.promo && (
        <section className="adm-card">
          <h2>Home page popup</h2>
          <dl className="adm-facts" style={{ marginTop: 12 }}>
            <div><dt>Shown</dt><dd>{nf(m.promo.shown)}</dd></div>
            <div><dt>Used (post or see problems)</dt><dd>{nf(m.promo.clicked)} <small className="adm-muted">{m.promo.shown ? `${Math.round((m.promo.clicked / m.promo.shown) * 100)}%` : ''}</small></dd></div>
            <div><dt>Problems posted from it</dt><dd>{nf(m.promo.posted)}</dd></div>
          </dl>
          <p className="adm-hint">Anonymous daily totals for the period above.</p>
        </section>
      )}

      {/* the contest running now */}
      <section className="adm-card adm-live">
        <div className="adm-chart-head">
          <div><h2>{lc.label} contest <span className="adm-pill is-published">Live</span></h2><p className="adm-sub">Closes {new Date(lc.closesAt).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' })} · {lc.daysLeft} {lc.daysLeft === 1 ? 'day' : 'days'} left</p></div>
          <a className="adm-btn ghost" href="/admin/sirpi/problems">Manage problems</a>
        </div>
        <div className="adm-live-grid">
          <div className="adm-leader">
            <span className="adm-eyebrow">Leading now</span>
            {lc.leader ? <>
              <p className="adm-leader-text">“{lc.leader.text}”</p>
              <p className="adm-leader-by"><Avatar src={lc.leader.picture} name={lc.leader.author} size={26} /> {lc.leader.author} · <b>{nf(lc.leader.votes)}</b> votes · {lc.leader.lead > 0 ? <>ahead by <b>{nf(lc.leader.lead)}</b></> : 'tied for first'}</p>
            </> : <p className="adm-muted">No problems yet this month.</p>}
          </div>
          <dl className="adm-facts">
            <div><dt>Problems</dt><dd>{nf(lc.problems)}</dd></div>
            <div><dt>Votes</dt><dd>{nf(lc.votes)}</dd></div>
            <div><dt>Votes per problem</dt><dd>{nf(lc.avg, 1)} <small>median {nf(lc.median, 1)}</small></dd></div>
            <div><dt>No votes yet</dt><dd>{lc.problems ? pct(lc.zeroVotes / lc.problems) : '—'} <small>{nf(lc.zeroVotes)} problems</small></dd></div>
            <div><dt>Hidden</dt><dd>{nf(lc.hidden)}</dd></div>
          </dl>
        </div>
        {lc.top.length > 1 && (
          <HBars rows={lc.top.map((p, i) => ({ key: p.id, label: <><b>{i + 1}.</b> {p.text} <small className="adm-muted">· {p.author}</small></>, value: p.votes }))} fmt={(n) => `${nf(n)}`} />
        )}
      </section>

      <ChartCard title="Activity" sub={`${metricName} per ${grain}`}
        controls={<>
          <Seg label="Measure" value={metric} options={METRICS.map(({ value, label }) => ({ value, label }))} onChange={setMetric} />
          <Seg label="Granularity" value={grain} options={[{ value: 'day', label: 'Daily' }, { value: 'week', label: 'Weekly' }]} onChange={setGrain} />
        </>}
        table={{ head: [grain === 'day' ? 'Day' : 'Week of', metricName], rows: series.map((p) => [p.tip, p.v]).reverse() }}>
        <LineChart points={series} name={metricName} color={C.blue} partialLast={grain === 'week' && !!m.weekly[m.weekly.length - 1]?.partial} />
        {grain === 'week' && m.weekly[m.weekly.length - 1]?.partial && <p className="adm-hint">The dashed end is this week so far.</p>}
      </ChartCard>

      <div className="adm-grid-2">
        <ChartCard title="New and returning participants" sub="Per week; each person counted once a week"
          legend={[{ name: 'New', color: C.blue }, { name: 'Returning', color: C.orange }]}
          table={{ head: ['Week of', 'New', 'Returning', 'Total'], rows: m.weekly.map((w) => [long(w.week), w.newP, w.returning, w.active]).reverse() }}>
          <Bars name="New and returning participants per week" series={[{ name: 'New', color: C.blue }, { name: 'Returning', color: C.orange }]}
            rows={m.weekly.map((w) => ({ label: short(w.week), tip: `Week of ${long(w.week)}${w.partial ? ' (so far)' : ''}`, values: [w.newP, w.returning] }))} />
        </ChartCard>

        <section className="adm-card">
          <h2>Engagement</h2>
          <p className="adm-sub">Last 30 days, whatever the period above</p>
          <dl className="adm-facts adm-facts-2">
            <div><dt>Active today</dt><dd>{nf(m.stickiness.dau)}</dd></div>
            <div><dt>Active this week <small>(7 days)</small></dt><dd>{nf(m.stickiness.wau)}</dd></div>
            <div><dt>Active this month <small>(30 days)</small></dt><dd>{nf(m.stickiness.mau)}</dd></div>
            <div><dt>Stickiness <small>(daily ÷ monthly)</small></dt><dd>{pct(m.stickiness.ratio, 1)}</dd></div>
            <div><dt>Votes per voter <small>(period)</small></dt><dd>{cur.voters ? nf(cur.votes / cur.voters, 1) : '—'}</dd></div>
            <div><dt>Came back in another month <small>(all time)</small></dt><dd>{pct(m.totals.repeatRate)} <small>{nf(m.totals.repeaters)} of {nf(m.totals.participants)}</small></dd></div>
            <div><dt>Friends brought by sharing <small>(period)</small></dt><dd>{nf(m.sharing.friends)} <Delta cur={m.sharing.friends} prev={m.sharing.prevFriends} show={cmp} /> <small>by {nf(m.sharing.sharers)} {m.sharing.sharers === 1 ? 'person' : 'people'}</small></dd></div>
          </dl>
          <p className="adm-hint">Stickiness is the average day’s participants as a share of the month’s: higher means people come back more often.</p>
        </section>
      </div>

      <div className="adm-grid-2">
        <ChartCard title="From visit to post" sub="People in the period, each counted once"
          table={{ head: ['Step', 'People', 'Of signed-in'], rows: [['Visited signed in', cur.signedIn, '100%'], ['Voted', cur.voters, cur.signedIn ? pct(cur.voters / cur.signedIn) : '—'], ['Posted', cur.posters, cur.signedIn ? pct(cur.posters / cur.signedIn) : '—'], ['Posted and voted', cur.both, cur.signedIn ? pct(cur.both / cur.signedIn) : '—']] }}>
          <HBars max={Math.max(1, cur.signedIn)} rows={[
            { key: 's', label: 'Visited signed in', value: cur.signedIn, note: '100%' },
            { key: 'v', label: 'Voted', value: cur.voters, note: cur.signedIn ? pct(cur.voters / cur.signedIn) : '' },
            { key: 'p', label: 'Posted a problem', value: cur.posters, note: cur.signedIn ? pct(cur.posters / cur.signedIn) : '' },
            { key: 'b', label: 'Posted and voted', value: cur.both, note: cur.signedIn ? pct(cur.both / cur.signedIn) : '' },
          ]} />
          <p className="adm-hint">{nf(cur.visitors)} visits in the period ({nf(m.range.days ? cur.visitors / m.range.days : 0, 1)} a day). Visitors are counted without cookies, once per device per day.</p>
        </ChartCard>

        <ChartCard title="Where the problems come from" sub="Places given with problems posted in the period"
          table={{ head: ['Place', 'Problems'], rows: m.places.map((p) => [p.place, p.count]) }}>
          <HBars rows={m.places.map((p) => ({ key: p.place, label: p.place, value: p.count }))} />
        </ChartCard>
      </div>

      <ChartCard title="When people take part" sub={`Posts and votes in the period by weekday and hour (IST) · ${nf(heatTotal)} in all`}
        table={{ head: ['Day', ...HOURS], rows: m.heat.map((r, i) => [DAYS[i], ...r]) }}>
        <Heatmap grid={m.heat} rows={DAYS} cols={HOURS} unit="posts and votes" tip={(r, c) => `${DAYS[r]}, ${HOURS[c]}–${HOURS[(c + 1) % 24]}`} />
      </ChartCard>

      <section className="adm-card">
        <h2>Do people come back?</h2>
        <p className="adm-sub">People grouped by the month they first took part; the share who took part again in each later month</p>
        <div className="adm-table-wrap adm-table-scroll">
          <table className="adm-table adm-table-compact adm-cohort">
            <thead><tr><th>First took part</th><th>People</th>{[0, 1, 2, 3, 4, 5].map((k) => <th key={k}>{k === 0 ? 'Same month' : `+${k} mo`}</th>)}</tr></thead>
            <tbody>
              {m.cohorts.map((c) => (
                <tr key={c.month}>
                  <td>{c.label}</td><td>{nf(c.size)}</td>
                  {c.ret.map((r, k) => r === null || !c.size ? <td key={k} className="adm-muted">{r === null ? '' : '—'}</td>
                    : <td key={k} style={{ background: seqColor(k === 0 ? 0.15 : r), color: seqInk(k === 0 ? 0.15 : r) }}>{pct(r)}</td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <div className="adm-grid-2">
        <section className="adm-card">
          <div className="adm-chart-head"><div><h2>Top posters</h2><p className="adm-sub">By upvotes on problems they posted in the period</p></div><a href="/admin/sirpi/users">All participants</a></div>
          <HBars rows={m.topPosters.map((u) => ({ key: u.uid, label: <a href={`/admin/sirpi/users/${encodeURIComponent(u.uid)}`} className="adm-person"><Avatar src={u.picture} name={u.name} size={24} />{u.name}</a>, value: u.upvotes, note: `${u.problems} ${u.problems === 1 ? 'problem' : 'problems'}` }))} />
        </section>
        <section className="adm-card">
          <div className="adm-chart-head"><div><h2>Top voters</h2><p className="adm-sub">By votes cast in the period</p></div></div>
          <HBars color={C.orange} rows={m.topVoters.map((u) => ({ key: u.uid, label: <a href={`/admin/sirpi/users/${encodeURIComponent(u.uid)}`} className="adm-person"><Avatar src={u.picture} name={u.name} size={24} />{u.name}</a>, value: u.votes }))} />
        </section>
      </div>

      <section className="adm-card">
        <h2>Month by month</h2>
        <p className="adm-sub">Every contest so far</p>
        <div className="adm-table-wrap adm-table-scroll">
          <table className="adm-table adm-table-compact">
            <thead><tr><th>Month</th><th>Problems</th><th>Votes</th><th>Participants</th><th>New</th><th>Posters</th><th>Voters</th><th>Hidden</th><th>Winner</th></tr></thead>
            <tbody>
              {m.months.map((x, i) => {
                const before = m.months[i + 1];
                return (
                  <tr key={x.month}>
                    <td><a href={`/admin/sirpi/problems?month=${x.month}`}>{x.label}</a></td>
                    <td>{nf(x.problems)}</td><td>{nf(x.votes)}</td>
                    <td>{nf(x.participants)} {before && <Delta cur={x.participants} prev={before.participants} />}</td>
                    <td>{nf(x.newP)}</td><td>{nf(x.posters)}</td><td>{nf(x.voters)}</td><td>{nf(x.hidden)}</td>
                    <td>{x.winner ? <span title={x.winner.text}>{x.winner.author} · {nf(x.winner.votes)} votes · {prizeText(x.winner.prize)}</span> : <span className="adm-muted">{x.month === lc.month ? 'running' : 'not marked'}</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      <section className="adm-card">
        <h2>Winners</h2>
        {!m.winners.length ? <p className="adm-muted adm-nodata">No winner marked yet. Mark one in Problems once a month closes.</p> : (
          <ul className="adm-winners">
            {m.winners.map((w) => (
              <li key={w.month}>
                <Avatar src={w.picture} name={w.author} size={40} />
                <div><span className="adm-eyebrow">{w.monthLabel}</span><p>“{w.text}”</p><small className="adm-muted"><a href={`/admin/sirpi/users/${encodeURIComponent(w.uid)}`}>{w.author}</a> · {nf(w.votes)} votes · marked {timeAgo(w.at)}</small></div>
                <span className={`adm-pill ${w.prizeType === 'goody' ? 'is-goody' : 'is-cash'}`}>{w.prizeType === 'goody' ? 'Goody' : w.prizeType === 'cash' ? 'Cash' : 'Prize not set'}</span>
                <b className="adm-winner-prize">{prizeText(w.prize)}</b>
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="adm-hint">All time: {nf(m.totals.participants)} participants · {nf(m.totals.problems)} problems · {nf(m.totals.votes)} votes. Visitor numbers start from when visit counting was switched on.</p>
    </div>
  );
}
