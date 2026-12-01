'use client';
/** Admin · Sirpi participants: everyone who posted or voted, with their totals. A row opens the person's page. */
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/firebase-client';
import { toast, timeAgo } from '../ui';
import { Avatar, Seg, nf } from './charts';

type U = {
  uid: string; name: string; email: string; picture: string | null; hasAvatar: boolean;
  problems: number; hidden: number; upvotes: number; votes: number; wins: number; goody: number; cash: number; visitDays: number;
  months: number; activeThisMonth: boolean; newThisMonth: boolean; firstAt: string | null; lastAt: string | null; joinedAt: string | null; lastLoginAt: string | null;
};
type Filter = 'all' | 'active' | 'new' | 'posters' | 'voters' | 'winners' | 'repeat';
type Key = 'lastAt' | 'name' | 'problems' | 'upvotes' | 'votes' | 'wins' | 'months' | 'firstAt';
const COLS: { key: Key; label: string; num?: boolean }[] = [
  { key: 'name', label: 'Person' }, { key: 'problems', label: 'Problems', num: true }, { key: 'upvotes', label: 'Upvotes received', num: true },
  { key: 'votes', label: 'Votes cast', num: true }, { key: 'wins', label: 'Wins', num: true }, { key: 'months', label: 'Months', num: true },
  { key: 'firstAt', label: 'First took part' }, { key: 'lastAt', label: 'Last active' },
];
const PAGE = 50;

export default function UsersAdmin() {
  const [list, setList] = useState<U[] | null>(null);
  const [q, setQ] = useState('');
  const [filter, setFilter] = useState<Filter>('all');
  const [sort, setSort] = useState<{ key: Key; dir: 1 | -1 }>({ key: 'lastAt', dir: -1 });
  const [shown, setShown] = useState(PAGE);
  useEffect(() => { api<{ users: U[] }>('/api/admin/sirpi/users').then((r) => setList(r.users)).catch((e) => toast(e.message, 'error')); }, []);

  const rows = useMemo(() => {
    if (!list) return [];
    const t = q.trim().toLowerCase();
    const f = list.filter((u) => {
      if (t && !(u.name + ' ' + u.email).toLowerCase().includes(t)) return false;
      switch (filter) {
        case 'active': return u.activeThisMonth;
        case 'new': return u.newThisMonth;
        case 'posters': return u.problems + u.hidden > 0;
        case 'voters': return u.votes > 0 && u.problems + u.hidden === 0;
        case 'winners': return u.wins > 0;
        case 'repeat': return u.months >= 2;
        default: return true;
      }
    });
    const { key, dir } = sort;
    return f.sort((a, b) => {
      const x = a[key], y = b[key];
      if (typeof x === 'number' && typeof y === 'number') return (x - y) * dir;
      return String(x ?? '').localeCompare(String(y ?? '')) * dir;
    });
  }, [list, q, filter, sort]);

  if (!list) return <div className="adm-page"><p className="adm-muted">Loading participants…</p></div>;
  const count = (f: (u: U) => boolean) => list.filter(f).length;
  const exportCsv = () => {
    const head = ['Name', 'Email', 'Problems', 'Hidden', 'Upvotes received', 'Votes cast', 'Wins', 'Goody wins', 'Cash wins', 'Months active', 'Days visited', 'First took part', 'Last active', 'Signed up'];
    const cell = (v: unknown) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
    const csv = [head, ...rows.map((u) => [u.name, u.email, u.problems, u.hidden, u.upvotes, u.votes, u.wins, u.goody, u.cash, u.months, u.visitDays, u.firstAt, u.lastAt, u.joinedAt])].map((r) => r.map(cell).join(',')).join('\n');
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
    a.download = `sirpi-participants-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const by = (key: Key) => setSort((s) => (s.key === key ? { key, dir: (s.dir * -1) as 1 | -1 } : { key, dir: key === 'name' ? 1 : -1 }));

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <div><h1>Participants</h1><p className="adm-sub">Everyone who has posted or voted in the Sirpi contest</p></div>
        <div className="adm-row"><button type="button" className="adm-btn ghost" onClick={exportCsv} disabled={!rows.length}>Export CSV</button></div>
      </div>
      <div className="adm-kpis adm-kpis-sm">
        <div className="adm-kpi"><span>Participants</span><b>{nf(list.length)}</b></div>
        <div className="adm-kpi"><span>Active this month</span><b>{nf(count((u) => u.activeThisMonth))}</b></div>
        <div className="adm-kpi"><span>New this month</span><b>{nf(count((u) => u.newThisMonth))}</b></div>
        <div className="adm-kpi"><span>Posted a problem</span><b>{nf(count((u) => u.problems + u.hidden > 0))}</b></div>
        <div className="adm-kpi"><span>Came back another month</span><b>{nf(count((u) => u.months >= 2))}</b></div>
        <div className="adm-kpi"><span>Winners</span><b>{nf(count((u) => u.wins > 0))}</b></div>
      </div>
      <div className="adm-filterbar">
        <input type="search" placeholder="Search names or emails" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} aria-label="Search participants" className="adm-search" />
        <Seg label="Show" value={filter} onChange={(f) => { setFilter(f); setShown(PAGE); }} options={[
          { value: 'all', label: 'All' }, { value: 'active', label: 'Active this month' }, { value: 'new', label: 'New' }, { value: 'repeat', label: 'Returning' },
          { value: 'posters', label: 'Posters' }, { value: 'voters', label: 'Only voted' }, { value: 'winners', label: 'Winners' },
        ]} />
      </div>
      {!rows.length ? <div className="adm-empty"><p>{list.length ? 'Nobody matches.' : 'Nobody has taken part yet.'}</p></div> : (
        <div className="adm-table-wrap">
          <table className="adm-table adm-users">
            <thead><tr>{COLS.map((c) => (
              <th key={c.key} aria-sort={sort.key === c.key ? (sort.dir === 1 ? 'ascending' : 'descending') : undefined}>
                <button type="button" className="adm-th-sort" onClick={() => by(c.key)}>{c.label}{sort.key === c.key && <i aria-hidden="true">{sort.dir === 1 ? ' ↑' : ' ↓'}</i>}</button>
              </th>
            ))}</tr></thead>
            <tbody>
              {rows.slice(0, shown).map((u) => (
                <tr key={u.uid} className="adm-rowlink" onClick={(e) => { if (!(e.target as HTMLElement).closest('a')) location.href = `/admin/sirpi/users/${encodeURIComponent(u.uid)}`; }}>
                  <td>
                    <a className="adm-person" href={`/admin/sirpi/users/${encodeURIComponent(u.uid)}`}>
                      <Avatar src={u.picture} name={u.name} size={34} />
                      <span><b>{u.name}</b>{u.newThisMonth && <span className="adm-pill is-new">New</span>}<small>{u.email}</small></span>
                    </a>
                  </td>
                  <td>{nf(u.problems)}{u.hidden > 0 && <small className="adm-muted"> +{u.hidden} hidden</small>}</td>
                  <td><b>{nf(u.upvotes)}</b></td>
                  <td>{nf(u.votes)}</td>
                  <td>{u.wins ? <span title={`${u.goody} goody, ${u.cash} cash`}>{nf(u.wins)} <small className="adm-muted">({[u.goody && `${u.goody} goody`, u.cash && `${u.cash} cash`].filter(Boolean).join(', ')})</small></span> : <span className="adm-muted">0</span>}</td>
                  <td>{nf(u.months)}</td>
                  <td><small>{u.firstAt ? new Date(u.firstAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</small></td>
                  <td><small>{u.lastAt ? timeAgo(u.lastAt) : '—'}</small></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {rows.length > shown && <button type="button" className="adm-btn ghost adm-more" onClick={() => setShown((s) => s + PAGE)}>Show more ({nf(rows.length - shown)} left)</button>}
    </div>
  );
}
