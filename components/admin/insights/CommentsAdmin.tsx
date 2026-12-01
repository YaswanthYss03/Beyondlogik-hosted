'use client';
/** Admin · comments on insights: search, filter by insight or status, hide/show, delete. */
import { useEffect, useState } from 'react';
import { api } from '@/lib/firebase-client';
import type { PublicComment } from '@/lib/insights-shared';
import { Confirm, timeAgo, toast } from '../ui';

type C = PublicComment & { status: 'visible' | 'hidden'; slug: string; insightTitle: string; email: string };

export default function CommentsAdmin() {
  const [list, setList] = useState<C[] | null>(null);
  const [status, setStatus] = useState('');
  const [insight, setInsight] = useState('');
  const [q, setQ] = useState('');
  const [del, setDel] = useState<C | null>(null);

  useEffect(() => { setInsight(new URLSearchParams(location.search).get('insight') || ''); }, []);
  useEffect(() => {
    const t = window.setTimeout(() => {
      const p = new URLSearchParams();
      if (status) p.set('status', status); if (insight) p.set('insight', insight); if (q.trim()) p.set('q', q.trim());
      api<{ comments: C[] }>(`/api/admin/insights/comments?${p}`).then((r) => setList(r.comments)).catch((e) => { toast(e.message, 'error'); setList([]); });
    }, 250);
    return () => clearTimeout(t);
  }, [status, insight, q]);

  const toggle = async (c: C) => {
    const next = c.status === 'visible' ? 'hidden' : 'visible';
    try { await api(`/api/admin/insights/comments/${c.id}`, { method: 'PATCH', body: { status: next } }); setList((l) => (l || []).map((x) => (x.id === c.id ? { ...x, status: next } : x))); toast(next === 'hidden' ? 'Hidden from the website' : 'Shown again'); }
    catch (e) { toast((e as Error).message, 'error'); }
  };
  const remove = async (c: C) => { await api(`/api/admin/insights/comments/${c.id}`, { method: 'DELETE' }); setList((l) => (l || []).filter((x) => x.id !== c.id)); toast('Comment deleted'); };
  const titles = [...new Map((list || []).map((c) => [c.slug, c.insightTitle])).entries()];

  return (
    <div className="adm-page">
      <div className="adm-page-head"><div><h1>Comments</h1><p className="adm-sub">{list ? `${list.length} shown` : 'Loading…'} · readers sign in with Google to comment</p></div></div>
      <div className="adm-toolbar">
        <input type="search" placeholder="Search comment text" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search comments" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status"><option value="">All</option><option value="visible">Visible</option><option value="hidden">Hidden</option></select>
        <select value={insight} onChange={(e) => setInsight(e.target.value)} aria-label="Insight"><option value="">All insights</option>{insight && !titles.some(([s]) => s === insight) && <option value={insight}>{insight}</option>}{titles.map(([s, t]) => <option key={s} value={s}>{t}</option>)}</select>
      </div>
      {list && list.length === 0 && <div className="adm-empty"><p>No comments here yet.</p></div>}
      <ul className="adm-comments">
        {(list || []).map((c) => (
          <li key={c.id} className={c.status === 'hidden' ? 'is-hidden' : ''}>
            {c.author.picture ? <img src={c.author.picture} alt="" width={40} height={40} referrerPolicy="no-referrer" /> : <span className="adm-ins-ph round" />}
            <div className="adm-c-body">
              <p className="adm-c-head"><b>{c.author.name}</b>{c.team && <span className="adm-pill is-published">Team</span>}<span className="adm-muted">{c.email}</span><span className="adm-muted">{timeAgo(c.createdAt)}</span>{c.status === 'hidden' && <span className="adm-pill is-draft">Hidden</span>}</p>
              <p className="adm-c-text">{c.text}</p>
              <p className="adm-muted">on <a href={`/insights/${c.slug}#comments`} target="_blank" rel="noopener">{c.insightTitle}</a></p>
            </div>
            <div className="adm-actions"><button type="button" onClick={() => toggle(c)}>{c.status === 'visible' ? 'Hide' : 'Show'}</button><button type="button" className="danger" onClick={() => setDel(c)}>Delete</button></div>
          </li>
        ))}
      </ul>
      {del && <Confirm title="Delete this comment?" text={<>“{del.text.slice(0, 140)}” by {del.author.name} will be deleted for good. To keep it but take it off the website, use Hide instead.</>} onConfirm={() => remove(del)} onClose={() => setDel(null)} />}
    </div>
  );
}
