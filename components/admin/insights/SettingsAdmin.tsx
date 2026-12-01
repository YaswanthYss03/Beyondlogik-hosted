'use client';
/** Admin · Insights settings: the highlighted insight, topics, default author, importing the Markdown files. */
import { useEffect, useState } from 'react';
import { api } from '@/lib/firebase-client';
import { cld } from '@/lib/markdown';
import type { Author, InsightAdmin } from '@/lib/insights-shared';
import { UploadButton, toast } from '../ui';

type Settings = { topics: string[]; defaultAuthor: Author; featuredSlug: string | null };
type Row = Omit<InsightAdmin, 'body'>;

export default function SettingsAdmin() {
  const [s, setS] = useState<Settings | null>(null);
  const [rows, setRows] = useState<Row[]>([]);
  const [newTopic, setNewTopic] = useState('');
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    api<{ settings: Settings }>('/api/admin/insights/settings').then((r) => setS(r.settings)).catch((e) => toast(e.message, 'error'));
    api<{ insights: Row[] }>('/api/admin/insights').then((r) => setRows(r.insights)).catch(() => {});
  }, []);
  if (!s) return <div className="adm-page"><p className="adm-muted">Loading…</p></div>;
  const live = rows.filter((r) => r.status === 'published');
  const used = (t: string) => rows.filter((r) => r.topic === t).length;

  const save = async (patch: Partial<Settings>, msg = 'Saved') => {
    setBusy(true);
    try { const r = await api<{ settings: Settings }>('/api/admin/insights/settings', { method: 'PUT', body: patch }); setS(r.settings); toast(msg); }
    catch (e) { toast((e as Error).message, 'error'); }
    finally { setBusy(false); }
  };
  const moveTopic = (i: number, d: number) => { const t = [...s.topics]; [t[i], t[i + d]] = [t[i + d], t[i]]; setS({ ...s, topics: t }); };

  return (
    <div className="adm-page adm-narrow">
      <div className="adm-page-head"><div><h1>Insights settings</h1></div></div>

      <section className="adm-card">
        <h2>Highlighted insight</h2>
        <p className="adm-sub">The big blue card at the top of /insights. With none chosen, the newest insight is shown.</p>
        <div className="adm-row">
          <select value={s.featuredSlug || ''} onChange={(e) => save({ featuredSlug: e.target.value || null }, 'Highlighted insight updated')} disabled={busy} aria-label="Highlighted insight">
            <option value="">Newest insight (automatic)</option>
            {live.map((r) => <option key={r.slug} value={r.slug}>{r.title}</option>)}
          </select>
        </div>
      </section>

      <section className="adm-card">
        <h2>Topics</h2>
        <p className="adm-sub">The topic choices in the editor and the topic row on /insights, in this order. Renaming here does not change insights that already use a topic.</p>
        <ul className="adm-topic-list">
          {s.topics.map((t, i) => (
            <li key={i}>
              <input value={t} onChange={(e) => setS({ ...s, topics: s.topics.map((x, j) => (j === i ? e.target.value : x)) })} aria-label={`Topic ${i + 1}`} />
              <span className="adm-muted">{used(t)} insight{used(t) === 1 ? '' : 's'}</span>
              <button type="button" disabled={!i} onClick={() => moveTopic(i, -1)}>Up</button>
              <button type="button" disabled={i === s.topics.length - 1} onClick={() => moveTopic(i, 1)}>Down</button>
              <button type="button" className="danger" disabled={s.topics.length < 2} onClick={() => setS({ ...s, topics: s.topics.filter((_, j) => j !== i) })}>Remove</button>
            </li>
          ))}
        </ul>
        <div className="adm-row">
          <input value={newTopic} onChange={(e) => setNewTopic(e.target.value)} placeholder="New topic" onKeyDown={(e) => { if (e.key === 'Enter' && newTopic.trim()) { setS({ ...s, topics: [...s.topics, newTopic.trim()] }); setNewTopic(''); } }} />
          <button type="button" className="adm-btn ghost" disabled={!newTopic.trim()} onClick={() => { setS({ ...s, topics: [...s.topics, newTopic.trim()] }); setNewTopic(''); }}>Add</button>
          <span className="adm-sp" />
          <button type="button" className="adm-btn" disabled={busy} onClick={() => save({ topics: s.topics.map((t) => t.trim()).filter(Boolean) }, 'Topics saved')}>Save topics</button>
        </div>
      </section>

      <section className="adm-card">
        <h2>Default author</h2>
        <p className="adm-sub">Filled in for new insights; each insight can still have its own author.</p>
        <div className="adm-author">
          {s.defaultAuthor.avatar ? <img src={cld(s.defaultAuthor.avatar, 96)} alt="" /> : <span className="adm-ins-ph" />}
          <UploadButton label="Photo" onDone={(u) => setS({ ...s, defaultAuthor: { ...s.defaultAuthor, avatar: u[0].url } })} />
        </div>
        <label className="adm-field"><span>Name</span><input value={s.defaultAuthor.name} onChange={(e) => setS({ ...s, defaultAuthor: { ...s.defaultAuthor, name: e.target.value } })} /></label>
        <label className="adm-field"><span>Role</span><input value={s.defaultAuthor.role || ''} onChange={(e) => setS({ ...s, defaultAuthor: { ...s.defaultAuthor, role: e.target.value } })} /></label>
        <label className="adm-field"><span>Bio</span><textarea rows={3} value={s.defaultAuthor.bio || ''} onChange={(e) => setS({ ...s, defaultAuthor: { ...s.defaultAuthor, bio: e.target.value } })} /></label>
        <button type="button" className="adm-btn" disabled={busy} onClick={() => save({ defaultAuthor: s.defaultAuthor }, 'Default author saved')}>Save author</button>
      </section>

      <section className="adm-card">
        <h2>Import</h2>
        <p className="adm-sub">Copies the insights written as files (content/insights) into the database. Addresses that already exist are skipped, so nothing you edited here is overwritten.</p>
        <button type="button" className="adm-btn ghost" disabled={busy} onClick={async () => { setBusy(true); try { const r = await api<{ added: number; skipped: number }>('/api/admin/insights/import', { body: {} }); toast(`${r.added} imported, ${r.skipped} already there`); } catch (e) { toast((e as Error).message, 'error'); } finally { setBusy(false); } }}>Import existing insights</button>
      </section>
    </div>
  );
}
