'use client';
/**
 * Admin · solutions people built for contest problems. Review each one (open its link), then stage it (shown on the
 * contest page and the problem's page with the builder's credit), decline it, or delete it. Email the builder from here.
 */
import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/firebase-client';
import { Confirm, timeAgo, toast } from '../ui';
import { Avatar, Seg, nf } from './charts';

type Status = 'pending' | 'staged' | 'declined';
type S = {
  id: string; problemId: string; problemText: string; month: string; monthLabel: string; uid: string; author: string; email: string; credit: string; picture: string | null;
  title: string; summary: string; url: string; status: Status; note: string; createdAt: string; reviewedAt: string | null;
};
const LABEL: Record<Status, string> = { pending: 'To review', staged: 'Staged', declined: 'Declined' };
const mail = (x: S, staged: boolean) => {
  const first = x.author.split(/\s+/)[0];
  const subject = staged ? `Your solution “${x.title}” is now on Sirpi` : `About your solution “${x.title}” for the Sirpi contest`;
  const body = staged
    ? `Hi ${first},\n\nThank you for building “${x.title}” for the problem “${x.problemText}”. We have staged it on the Sirpi contest page, with your credit: https://www.beyondlogik.com/studio/problems/${x.problemId}\n\nThe Beyondlogik team`
    : `Hi ${first},\n\nThank you for sending “${x.title}” for the problem “${x.problemText}”.\n\n\n\nThe Beyondlogik team`;
  return `mailto:${encodeURIComponent(x.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
};

export default function SolutionsAdmin() {
  const [list, setList] = useState<S[] | null>(null);
  const [show, setShow] = useState<Status | 'all'>('pending');
  const [del, setDel] = useState<S | null>(null);
  const load = useCallback(() => api<{ solutions: S[] }>('/api/admin/sirpi/solutions').then((r) => setList(r.solutions)).catch((e) => toast(e.message, 'error')), []);
  useEffect(() => { load(); }, [load]);
  const rows = useMemo(() => (list || []).filter((x) => show === 'all' || x.status === show), [list, show]);
  if (!list) return <div className="adm-page"><p className="adm-muted">Loading…</p></div>;
  const count = (st: Status) => list.filter((x) => x.status === st).length;

  const setStatus = async (x: S, status: Status) => {
    try {
      await api(`/api/admin/sirpi/solutions/${x.id}`, { method: 'PATCH', body: { status } });
      toast(status === 'staged' ? 'Staged: it now shows on the contest page' : status === 'declined' ? 'Declined' : 'Back to review');
      await load();
    } catch (e) { toast((e as Error).message, 'error'); }
  };

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <div><h1>Solutions</h1><p className="adm-sub">Fixes people built for contest problems. Stage only the ones that truly solve the problem.</p></div>
        <div className="adm-row"><a className="adm-btn ghost" href="/studio#sp-contest" target="_blank" rel="noopener">View on site</a></div>
      </div>
      <div className="adm-filterbar">
        <Seg label="Show" value={show} onChange={setShow} small={false} options={[
          { value: 'pending', label: `To review (${count('pending')})` }, { value: 'staged', label: `Staged (${count('staged')})` },
          { value: 'declined', label: `Declined (${count('declined')})` }, { value: 'all', label: `All (${list.length})` },
        ]} />
      </div>
      {!rows.length ? (
        <div className="adm-empty"><p>{list.length ? 'Nothing here.' : 'No solutions yet. People can send one from any problem’s page.'}</p></div>
      ) : (
        <ul className="adm-solutions">
          {rows.map((x) => (
            <li key={x.id} className={`adm-card adm-solution is-${x.status}`}>
              <div className="adm-solution-head">
                <span className={`adm-pill ${x.status === 'staged' ? 'is-published' : x.status === 'pending' ? 'is-scheduled' : 'is-draft'}`}>{LABEL[x.status]}</span>
                <span className="adm-muted">sent {timeAgo(x.createdAt)}{x.reviewedAt && x.status !== 'pending' ? ` · reviewed ${timeAgo(x.reviewedAt)}` : ''}</span>
              </div>
              <p className="adm-solution-for">For <a href={`/studio/problems/${x.problemId}`} target="_blank" rel="noopener">“{x.problemText}”</a> <span className="adm-muted">· {x.monthLabel}</span></p>
              <h2>{x.title}</h2>
              <p className="adm-solution-sum">{x.summary}</p>
              <p><a href={x.url} target="_blank" rel="noopener noreferrer nofollow" className="adm-solution-url">{x.url}</a></p>
              <div className="adm-solution-foot">
                <a className="adm-person" href={`/admin/sirpi/users/${encodeURIComponent(x.uid)}`}>
                  <Avatar src={x.picture} name={x.author} size={30} />
                  <span><b>{x.author}</b><small>{x.email}{x.credit ? ` · credit as “${x.credit}”` : ''}</small></span>
                </a>
                <span className="adm-sp" />
                <a className="adm-btn ghost" href={mail(x, x.status === 'staged')}>Email</a>
                {x.status !== 'staged' && <button type="button" className="adm-btn" onClick={() => setStatus(x, 'staged')}>Stage it</button>}
                {x.status === 'staged' && <button type="button" className="adm-btn ghost" onClick={() => setStatus(x, 'pending')}>Unstage</button>}
                {x.status === 'pending' && <button type="button" className="adm-btn ghost" onClick={() => setStatus(x, 'declined')}>Decline</button>}
                {x.status === 'declined' && <button type="button" className="adm-btn ghost" onClick={() => setStatus(x, 'pending')}>Back to review</button>}
                <button type="button" className="adm-btn ghost danger-text" onClick={() => setDel(x)}>Delete</button>
              </div>
            </li>
          ))}
        </ul>
      )}
      <p className="adm-hint">{nf(count('staged'))} staged. The contest page shows the 6 most recently staged; each problem’s page shows all of its staged solutions.</p>
      {del && <Confirm title="Delete this solution?" text={<>“{del.title}” by {del.author} will be deleted for good. To keep it off the site but on record, use Decline.</>}
        onConfirm={async () => { await api(`/api/admin/sirpi/solutions/${del.id}`, { method: 'DELETE' }); toast('Deleted'); await load(); }} onClose={() => setDel(null)} />}
    </div>
  );
}
