'use client';
/** Admin · Sirpi problems, month by month: details with every voter, hide, delete, mark the winner. */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/firebase-client';
import { Confirm, Modal, timeAgo, toast } from '../ui';
import { Avatar, Seg, nf } from './charts';

type P = { id: string; uid: string; text: string; place: string; votes: number; status: 'visible' | 'hidden'; author: string; picture: string | null; email: string; createdAt: string };
type Prize = null | { type: 'cash'; label: string } | { type: 'goody'; name: string };
type Data = {
  month: string; monthLabel: string; current: string; phase: 'posting' | 'voting' | 'closed'; postingClosesAt: string; closesAt: string;
  problems: P[]; months: { month: string; label: string }[]; stats: { problems: number; votes: number };
  settings: { winners: Record<string, string>; winnerLog?: Record<string, { prize: Prize; auto?: boolean; at: string }> };
};
const prizeText = (p: Prize) => (!p ? 'the prize' : p.type === 'cash' ? `${p.label} cash prize` : p.name);
/** an email to the winner, ready in the admin's mail app */
const mailWinner = (to: string, name: string, month: string, problem: string, prize: Prize) => {
  const first = name.split(/\s+/)[0];
  const subject = `You won the Sirpi Stupid Problem Prize for ${month}!`;
  const body = `Hi ${first},\n\nCongratulations! Your problem\n\n“${problem}”\n\ngot the most votes in the ${month} Stupid Problem Prize on Sirpi, and you have won ${prizeText(prize)}.\n\n`
    + `Please reply to this email within 14 days, and we will arrange to ${prize?.type === 'goody' ? 'deliver it to you' : 'send it to you'}.\n\n`
    + `Thank you for taking part. The contest terms: https://www.beyondlogik.com/sirpi/terms\n\nThe Beyondlogik team`;
  return `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};
type Detail = {
  id: string; month: string; monthLabel: string; text: string; place: string; votes: number; status: 'visible' | 'hidden'; createdAt: string; rank: number | null; winner: boolean;
  author: { uid: string; name: string; email: string; picture: string | null };
  voters: { uid: string; name: string; email: string; picture: string | null; at: string }[];
};
const when = (iso: string) => new Date(iso).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' });

export default function ProblemsAdmin() {
  const [d, setD] = useState<Data | null>(null);
  const [q, setQ] = useState('');
  const [show, setShow] = useState<'all' | 'visible' | 'hidden'>('all');
  const [sort, setSort] = useState<'votes' | 'new'>('votes');
  const [del, setDel] = useState<P | null>(null);
  const [open, setOpen] = useState<Detail | null>(null);

  const load = useCallback((m?: string) => api<Data>(`/api/admin/sirpi${m ? `?month=${m}` : ''}`).then((r) => {
    setD(r);
    const u = new URL(location.href);
    if (m && u.searchParams.get('month') !== m) { u.searchParams.set('month', m); u.searchParams.delete('open'); history.replaceState(null, '', u); }
    return r;
  }).catch((e) => { toast(e.message, 'error'); return null; }), []);
  const view = useCallback((id: string) => api<Detail>(`/api/admin/sirpi/problems/${id}`).then(setOpen).catch((e) => toast(e.message, 'error')), []);
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    load(p.get('month') || undefined).then(() => { const o = p.get('open'); if (o) view(o); });
  }, [load, view]);

  const shown = useMemo(() => {
    if (!d) return [];
    const t = q.trim().toLowerCase();
    return d.problems
      .filter((p) => (show === 'all' || p.status === show) && (!t || (p.text + ' ' + p.place + ' ' + p.author + ' ' + p.email).toLowerCase().includes(t)))
      .sort((a, b) => (sort === 'new' ? b.createdAt.localeCompare(a.createdAt) : b.votes - a.votes || a.createdAt.localeCompare(b.createdAt)));
  }, [d, q, show, sort]);
  if (!d) return <div className="adm-page"><p className="adm-muted">Loading…</p></div>;

  const winnerId = d.settings.winners[d.month];
  const log = d.settings.winnerLog?.[d.month];
  const winner = d.problems.find((p) => p.id === winnerId);
  const leader = d.problems.filter((p) => p.status === 'visible').sort((a, b) => b.votes - a.votes || a.createdAt.localeCompare(b.createdAt))[0];
  const closed = d.month < d.current;
  const hidden = d.problems.filter((p) => p.status === 'hidden').length;
  const rankOf = new Map(d.problems.filter((p) => p.status === 'visible').sort((a, b) => b.votes - a.votes || a.createdAt.localeCompare(b.createdAt)).map((p, i) => [p.id, i + 1]));

  const setWinner = async (p: P | null) => {
    try {
      await api('/api/admin/sirpi/settings', { method: 'PUT', body: { winner: { month: d.month, problemId: p ? p.id : null } } });
      toast(p ? 'Marked as the winner' : 'Winner cleared');
      await load(d.month);
      if (open) view(open.id);
    } catch (e) { toast((e as Error).message, 'error'); }
  };
  const setStatus = async (id: string, status: 'visible' | 'hidden') => {
    try {
      await api(`/api/admin/sirpi/problems/${id}`, { method: 'PATCH', body: { status } });
      toast(status === 'hidden' ? 'Hidden from the contest' : 'Back in the contest');
      await load(d.month);
      if (open?.id === id) view(id);
    } catch (e) { toast((e as Error).message, 'error'); }
  };

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <div><h1>Problems</h1><p className="adm-sub">{d.monthLabel}{d.month === d.current ? ' · running now' : ' · closed'} · {nf(d.stats.problems)} problems · {nf(d.stats.votes)} votes{hidden ? ` · ${hidden} hidden` : ''}</p></div>
        <div className="adm-row">
          <select value={d.month} onChange={(e) => load(e.target.value)} aria-label="Month" style={{ width: 'auto' }}>{d.months.map((m) => <option key={m.month} value={m.month}>{m.label}</option>)}</select>
          <a className="adm-btn ghost" href={`/sirpi/problems${d.month === d.current ? '' : `?month=${d.month}`}`} target="_blank" rel="noopener">View on site</a>
        </div>
      </div>

      <section className="adm-card adm-winner-card">
        {winner ? (
          <>
            <span className="adm-pill is-goody">Winner · {d.monthLabel}</span>
            {log?.auto && <span className="adm-pill">Chosen automatically at midnight</span>}
            <p className="adm-leader-text">“{winner.text}”</p>
            <p className="adm-leader-by"><Avatar src={winner.picture} name={winner.author} size={26} /> <a href={`/admin/sirpi/users/${encodeURIComponent(winner.uid)}`}>{winner.author}</a> · {nf(winner.votes)} votes · {prizeText(log?.prize ?? null)}
              <button type="button" className="adm-link" onClick={() => setWinner(null)} style={{ marginLeft: 12 }}>Clear</button></p>
            <div className="adm-row">
              {winner.email
                ? <>
                  {/* the automatic winner is emailed by itself; this is for a winner picked by hand (never twice) */}
                  <button type="button" className="adm-btn" onClick={() => api<{ sent: boolean }>('/api/admin/sirpi/mail', { body: { action: 'winner', month: d.month } })
                    .then((r) => toast(r.sent ? 'Winner email sent' : 'Winner email queued')).catch((e) => toast(e.message, 'error'))}>Send the winner email</button>
                  <a className="adm-btn ghost" href={mailWinner(winner.email, winner.author, d.monthLabel, winner.text, log?.prize ?? null)}>Write your own</a>
                </>
                : <span className="adm-muted">No email on record for this person.</span>}
              {winner.email && <span className="adm-muted">{winner.email}</span>}
            </div>
          </>
        ) : leader ? (
          <>
            <span className="adm-eyebrow">{closed ? 'Most votes, no winner marked' : d.phase === 'voting' ? 'Leading now · posting closed, the winner is chosen at midnight' : `Leading now · posting closes ${new Date(d.postingClosesAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: 'Asia/Kolkata' })}`}</span>
            <p className="adm-leader-text">“{leader.text}”</p>
            <p className="adm-leader-by"><Avatar src={leader.picture} name={leader.author} size={26} /> {leader.author} · {nf(leader.votes)} votes
              {closed && <button type="button" className="adm-btn" style={{ marginLeft: 12 }} onClick={() => setWinner(leader)}>Mark as the winner</button>}</p>
          </>
        ) : <p className="adm-muted">No problems in {d.monthLabel} yet.</p>}
      </section>

      <div className="adm-filterbar">
        <input type="search" placeholder="Search problems, places, names or emails" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search problems" className="adm-search" />
        <Seg label="Show" value={show} onChange={setShow} options={[{ value: 'all', label: 'All' }, { value: 'visible', label: 'Visible' }, { value: 'hidden', label: 'Hidden' }]} />
        <Seg label="Sort" value={sort} onChange={setSort} options={[{ value: 'votes', label: 'Most votes' }, { value: 'new', label: 'Newest' }]} />
      </div>
      {!shown.length ? <div className="adm-empty"><p>{d.problems.length ? 'Nothing matches.' : `No problems posted in ${d.monthLabel} yet.`}</p></div> : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Rank</th><th>Problem</th><th>Posted by</th><th>Votes</th><th>Status</th><th aria-label="Actions" /></tr></thead>
            <tbody>
              {shown.map((p) => (
                <tr key={p.id} className={p.status === 'hidden' ? 'adm-dim' : ''}>
                  <td className="adm-muted">{rankOf.get(p.id) ? `#${rankOf.get(p.id)}` : '—'}</td>
                  <td style={{ minWidth: 280 }}>
                    <button type="button" className="adm-cell-link" onClick={() => view(p.id)}>{p.text}</button>
                    {p.place && <small className="adm-muted" style={{ display: 'block' }}>{p.place}</small>}
                    {winnerId === p.id && <span className="adm-pill is-goody" style={{ marginTop: 4 }}>Winner</span>}
                  </td>
                  <td><a className="adm-person" href={`/admin/sirpi/users/${encodeURIComponent(p.uid)}`}><Avatar src={p.picture} name={p.author} size={28} /><span><b>{p.author}</b><small>{timeAgo(p.createdAt)}</small></span></a></td>
                  <td><b>{nf(p.votes)}</b></td>
                  <td><span className={`adm-pill is-${p.status === 'visible' ? 'published' : 'draft'}`}>{p.status === 'visible' ? 'Visible' : 'Hidden'}</span></td>
                  <td className="adm-actions">
                    <button type="button" onClick={() => view(p.id)}>Details</button>
                    <button type="button" onClick={() => setWinner(winnerId === p.id ? null : p)}>{winnerId === p.id ? 'Unmark winner' : 'Mark winner'}</button>
                    <button type="button" onClick={() => setStatus(p.id, p.status === 'visible' ? 'hidden' : 'visible')}>{p.status === 'visible' ? 'Hide' : 'Show'}</button>
                    <button type="button" className="danger" onClick={() => setDel(p)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <p className="adm-hint">Hidden problems are taken out of the contest and the totals but keep their votes; showing them again brings them back. The person keeps the posting slot they used.</p>

      {open && (
        <Modal title="Problem" wide onClose={() => setOpen(null)} footer={<>
          {open.status === 'visible' && <a className="adm-btn ghost" href={`/sirpi/problems/${open.id}`} target="_blank" rel="noopener">Open public page</a>}
          <span className="adm-sp" />
          <button type="button" className="adm-btn ghost" onClick={() => setStatus(open.id, open.status === 'visible' ? 'hidden' : 'visible')}>{open.status === 'visible' ? 'Hide' : 'Show'}</button>
          <button type="button" className="adm-btn" onClick={() => setWinner(open.winner ? null : (d.problems.find((p) => p.id === open.id) || null))}>{open.winner ? 'Unmark winner' : 'Mark as the winner'}</button>
        </>}>
          <div className="adm-problem">
            <p className="adm-leader-text">“{open.text}”</p>
            <div className="adm-badges">
              {open.winner && <span className="adm-pill is-goody">Winner</span>}
              <span className={`adm-pill is-${open.status === 'visible' ? 'published' : 'draft'}`}>{open.status === 'visible' ? 'Visible' : 'Hidden'}</span>
              {open.place && <span className="adm-pill">{open.place}</span>}
            </div>
            <dl className="adm-facts">
              <div><dt>Votes</dt><dd>{nf(open.votes)}</dd></div>
              <div><dt>Rank</dt><dd>{open.rank ? `#${open.rank}` : '—'}</dd></div>
              <div><dt>Month</dt><dd>{open.monthLabel}</dd></div>
              <div><dt>Posted</dt><dd>{when(open.createdAt)}</dd></div>
            </dl>
            <h3>Posted by</h3>
            <a className="adm-person" href={`/admin/sirpi/users/${encodeURIComponent(open.author.uid)}`}><Avatar src={open.author.picture} name={open.author.name} size={36} /><span><b>{open.author.name}</b><small>{open.author.email}</small></span></a>
            <h3>Voters <span className="adm-muted">({open.voters.length})</span></h3>
            {!open.voters.length ? <p className="adm-muted">No votes yet.</p> : (
              <ul className="adm-voters">
                {open.voters.map((v) => (
                  <li key={v.uid}><a className="adm-person" href={`/admin/sirpi/users/${encodeURIComponent(v.uid)}`}><Avatar src={v.picture} name={v.name} size={28} /><span><b>{v.name}</b><small>{v.email}</small></span></a><time dateTime={v.at}>{when(v.at)}</time></li>
                ))}
              </ul>
            )}
          </div>
        </Modal>
      )}
      {del && <Confirm title="Delete this problem?" text={<>“{del.text}” and its {del.votes} vote{del.votes === 1 ? '' : 's'} will be deleted for good. To take it out of the contest but keep it, use Hide.</>}
        onConfirm={async () => { await api(`/api/admin/sirpi/problems/${del.id}`, { method: 'DELETE' }); toast('Problem deleted'); await load(d.month); }} onClose={() => setDel(null)} />}
    </div>
  );
}
