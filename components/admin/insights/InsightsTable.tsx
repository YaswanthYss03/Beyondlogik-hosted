'use client';
/** Admin · all insights: search, filter, sort, feature, duplicate, delete; import the Markdown posts when empty. */
import { useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/firebase-client';
import { cld } from '@/lib/markdown';
import { formatDate, type InsightAdmin } from '@/lib/insights-shared';
import { Confirm, timeAgo, toast } from '../ui';

type Row = Omit<InsightAdmin, 'body'>;
const stateOf = (r: Row) => (r.status === 'draft' ? 'draft' : Date.parse(r.publishedAt) > Date.now() ? 'scheduled' : 'published');
const LABEL = { draft: 'Draft', scheduled: 'Scheduled', published: 'Published' } as const;

export default function InsightsTable() {
  const [rows, setRows] = useState<Row[] | null>(null);
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('all');
  const [topic, setTopic] = useState('');
  const [sort, setSort] = useState('updated');
  const [confirm, setConfirm] = useState<Row | null>(null);
  const [importing, setImporting] = useState(false);

  const load = () => api<{ insights: Row[] }>('/api/admin/insights').then((r) => setRows(r.insights)).catch((e) => { toast(e.message, 'error'); setRows([]); });
  useEffect(() => { load(); }, []);

  const topics = useMemo(() => [...new Set((rows || []).map((r) => r.topic))].sort(), [rows]);
  const shown = useMemo(() => {
    let r = rows || [];
    const t = q.trim().toLowerCase();
    if (t) r = r.filter((x) => (x.title + ' ' + x.slug + ' ' + x.tags.join(' ')).toLowerCase().includes(t));
    if (status !== 'all') r = r.filter((x) => stateOf(x) === status);
    if (topic) r = r.filter((x) => x.topic === topic);
    const by: Record<string, (a: Row, b: Row) => number> = {
      updated: (a, b) => b.updatedAt.localeCompare(a.updatedAt),
      published: (a, b) => b.publishedAt.localeCompare(a.publishedAt),
      views: (a, b) => (b.stats.views || 0) - (a.stats.views || 0),
      reactions: (a, b) => (b.stats.reactions || 0) - (a.stats.reactions || 0),
      comments: (a, b) => (b.stats.comments || 0) - (a.stats.comments || 0),
      title: (a, b) => a.title.localeCompare(b.title),
    };
    return [...r].sort(by[sort]);
  }, [rows, q, status, topic, sort]);
  const counts = useMemo(() => (rows || []).reduce((m, r) => ({ ...m, [stateOf(r)]: (m[stateOf(r)] || 0) + 1 }), {} as Record<string, number>), [rows]);

  const feature = async (r: Row) => {
    try {
      await api('/api/admin/insights/settings', { method: 'PUT', body: { featuredSlug: r.featured ? null : r.slug } });
      setRows((l) => (l || []).map((x) => ({ ...x, featured: !r.featured && x.id === r.id })));
      toast(r.featured ? 'No highlighted insight: the newest is shown' : `“${r.title}” is now highlighted`);
    } catch (e) { toast((e as Error).message, 'error'); }
  };
  const duplicate = async (r: Row) => {
    try {
      const { insight } = await api<{ insight: InsightAdmin }>(`/api/admin/insights/${r.id}`);
      const copy = { ...insight, title: `Copy of ${insight.title}`.slice(0, 160), slug: `${insight.slug}-copy-${Date.now().toString(36).slice(-4)}`.slice(0, 90), status: 'draft' };
      const { insight: made } = await api<{ insight: InsightAdmin }>('/api/admin/insights', { body: copy });
      location.href = `/admin/insights/${made.id}`;
    } catch (e) { toast((e as Error).message, 'error'); }
  };
  const remove = async (r: Row) => {
    await api(`/api/admin/insights/${r.id}`, { method: 'DELETE' });
    setRows((l) => (l || []).filter((x) => x.id !== r.id));
    toast(`Deleted “${r.title}”`);
  };
  const importFiles = async () => {
    setImporting(true);
    try { const r = await api<{ added: number }>('/api/admin/insights/import', { body: {} }); toast(`${r.added} insights imported`); load(); }
    catch (e) { toast((e as Error).message, 'error'); }
    finally { setImporting(false); }
  };

  return (
    <div className="adm-page">
      <div className="adm-page-head">
        <div><h1>Insights</h1><p className="adm-sub">{rows ? `${counts.published || 0} published · ${counts.scheduled || 0} scheduled · ${counts.draft || 0} drafts` : 'Loading…'}</p></div>
        <a href="/admin/insights/new" className="adm-btn">New insight</a>
      </div>
      <div className="adm-toolbar">
        <input type="search" placeholder="Search title, address or tag" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search insights" />
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="all">All statuses</option><option value="published">Published</option><option value="scheduled">Scheduled</option><option value="draft">Drafts</option>
        </select>
        <select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label="Topic"><option value="">All topics</option>{topics.map((t) => <option key={t}>{t}</option>)}</select>
        <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="updated">Last edited</option><option value="published">Publish date</option><option value="views">Most viewed</option>
          <option value="reactions">Most reactions</option><option value="comments">Most comments</option><option value="title">Title A–Z</option>
        </select>
      </div>
      {rows && rows.length === 0 ? (
        <div className="adm-empty">
          <h2>No insights in the database yet</h2>
          <p>Bring in the existing insights from the website files (content/insights), or start a new one.</p>
          <div className="adm-row"><button type="button" className="adm-btn" onClick={importFiles} disabled={importing}>{importing ? 'Importing…' : 'Import existing insights'}</button><a className="adm-btn ghost" href="/admin/insights/new">New insight</a></div>
        </div>
      ) : (
        <div className="adm-table-wrap">
          <table className="adm-table">
            <thead><tr><th>Insight</th><th>Status</th><th>Topic</th><th>Date</th><th title="Views · reactions · comments">Activity</th><th aria-label="Highlighted" /><th aria-label="Actions" /></tr></thead>
            <tbody>
              {!rows && <tr><td colSpan={7} className="adm-muted">Loading…</td></tr>}
              {shown.map((r) => {
                const st = stateOf(r);
                return (
                  <tr key={r.id}>
                    <td>
                      <a href={`/admin/insights/${r.id}`} className="adm-ins">
                        {r.cover.url ? <img src={cld(r.cover.url, 160)} alt="" width={64} height={40} /> : <span className="adm-ins-ph" />}
                        <span><b>{r.title}</b><small>/insights/{r.slug} · edited {timeAgo(r.updatedAt)}</small></span>
                      </a>
                    </td>
                    <td><span className={`adm-pill is-${st}`}>{LABEL[st]}</span></td>
                    <td>{r.topic}</td>
                    <td className="adm-nowrap">{formatDate(r.publishedAt)}</td>
                    <td className="adm-nowrap adm-muted">{r.stats.views || 0} · {r.stats.reactions || 0} · {r.stats.comments || 0}</td>
                    <td><button type="button" className={`adm-star${r.featured ? ' is-on' : ''}`} onClick={() => feature(r)} title={r.featured ? 'Highlighted on /insights (click to remove)' : 'Highlight on /insights'} aria-pressed={r.featured}>★</button></td>
                    <td className="adm-actions">
                      <a href={`/admin/insights/${r.id}`}>Edit</a>
                      <a href={`/insights/${r.slug}${st === 'published' ? '' : '?preview=1'}`} target="_blank" rel="noopener">{st === 'published' ? 'View' : 'Preview'}</a>
                      <button type="button" onClick={() => duplicate(r)}>Duplicate</button>
                      <button type="button" className="danger" onClick={() => setConfirm(r)}>Delete</button>
                    </td>
                  </tr>
                );
              })}
              {rows && rows.length > 0 && shown.length === 0 && <tr><td colSpan={7} className="adm-muted">Nothing matches these filters.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      {confirm && <Confirm title="Delete this insight?" text={<>“{confirm.title}” and its comments and reactions will be deleted. This cannot be undone.</>} onConfirm={() => remove(confirm)} onClose={() => setConfirm(null)} />}
    </div>
  );
}
