'use client';
/**
 * Admin · create or edit one insight. Left: title, summary and the article text (with live preview). Right: publishing,
 * highlight, address, topic & tags, cover, author, SEO & sharing, related insights and options.
 * Unsaved work is kept in this browser (localStorage) and offered back if the page is closed before saving.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/firebase-client';
import { cld } from '@/lib/markdown';
import { DEFAULT_AUTHOR, DEFAULT_TOPICS, REACTIONS, SLUG_RE, slugifyTitle, type Author, type InsightAdmin, type InsightInput } from '@/lib/insights-shared';
import MarkdownEditor, { MediaLibrary } from './MarkdownEditor';
import { Confirm, Modal, UploadButton, timeAgo, toast } from '../ui';

type Row = Omit<InsightAdmin, 'body'>;
type Settings = { topics: string[]; defaultAuthor: Author; featuredSlug: string | null };

const toLocal = (iso: string) => { const d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
const fromLocal = (v: string) => new Date(v).toISOString();
const blank = (s: Settings): InsightInput => ({
  slug: '', title: '', subtitle: '', body: '', topic: s.topics[0] || DEFAULT_TOPICS[0], tags: [],
  cover: { url: '', alt: '', credit: '' }, author: s.defaultAuthor, status: 'draft', publishedAt: new Date().toISOString(),
  seo: { title: '', description: '', image: '', noindex: false }, related: [], options: { comments: true, toc: false },
});

export default function Editor({ id }: { id?: string }) {
  const [form, setForm] = useState<InsightInput | null>(null);
  const [meta, setMeta] = useState<InsightAdmin | null>(null);
  const [settings, setSettings] = useState<Settings | null>(null);
  const [all, setAll] = useState<Row[]>([]);
  const [featured, setFeatured] = useState(false);
  const [slugTouched, setSlugTouched] = useState(!!id);
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [view, setView] = useState<'write' | 'split' | 'preview'>('write');
  const [restore, setRestore] = useState<{ form: InsightInput; at: number } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [coverPick, setCoverPick] = useState<null | 'cover' | 'seo' | 'avatar'>(null);
  const draftKey = `bl-insight-draft:${id || 'new'}`;
  const frame = useRef<HTMLIFrameElement>(null);

  // load
  useEffect(() => {
    (async () => {
      try {
        const [{ settings: s }, { insights }] = await Promise.all([
          api<{ settings: Settings }>('/api/admin/insights/settings'), api<{ insights: Row[] }>('/api/admin/insights'),
        ]);
        setSettings(s); setAll(insights);
        let f: InsightInput, updatedAt = 0;
        if (id) {
          const { insight } = await api<{ insight: InsightAdmin }>(`/api/admin/insights/${id}`);
          setMeta(insight); setFeatured(insight.featured); updatedAt = Date.parse(insight.updatedAt);
          const { id: _i, createdAt: _c, updatedAt: _u, words: _w, minutes: _m, stats: _s, featured: _f, createdBy: _cb, updatedBy: _ub, ...input } = insight;
          f = input;
        } else f = blank(s);
        setForm(f);
        try {
          const saved = JSON.parse(localStorage.getItem(draftKey) || 'null');
          if (saved?.form && saved.at > updatedAt) setRestore(saved);
        } catch { /* ignore */ }
      } catch (e) { toast((e as Error).message, 'error'); }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const set = useCallback(<K extends keyof InsightInput>(k: K, v: InsightInput[K]) => {
    setForm((f) => {
      if (!f) return f;
      const next = { ...f, [k]: v };
      if (k === 'title' && !slugTouched) next.slug = slugifyTitle(String(v));
      return next;
    });
    setDirty(true);
  }, [slugTouched]);

  // keep a local copy of unsaved work
  useEffect(() => {
    if (!form || !dirty) return;
    const t = window.setTimeout(() => { try { localStorage.setItem(draftKey, JSON.stringify({ form, at: Date.now() })); } catch { /* full */ } }, 800);
    return () => clearTimeout(t);
  }, [form, dirty, draftKey]);
  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => { if (dirty) { e.preventDefault(); e.returnValue = ''; } };
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [dirty]);

  // live preview
  const sendPreview = useCallback(() => {
    if (!form || !frame.current?.contentWindow) return;
    frame.current.contentWindow.postMessage({
      type: 'bl-preview', body: form.body, toc: form.options.toc,
      post: { slug: form.slug || 'preview', title: form.title || 'Untitled insight', subtitle: form.subtitle, date: form.publishedAt, topic: form.topic, tags: form.tags,
        cover: form.cover.url, coverAlt: form.cover.alt, credit: form.cover.credit, minutes: Math.max(1, Math.round(form.body.split(/\s+/).filter(Boolean).length / 230)), author: form.author },
    }, location.origin);
  }, [form]);
  useEffect(() => { if (view === 'write') return; const t = window.setTimeout(sendPreview, 150); return () => clearTimeout(t); }, [form, view, sendPreview]);
  useEffect(() => {
    const onMsg = (e: MessageEvent) => { if (e.origin === location.origin && e.data?.type === 'bl-preview-ready') sendPreview(); };
    window.addEventListener('message', onMsg);
    return () => window.removeEventListener('message', onMsg);
  }, [sendPreview]);

  const save = useCallback(async (status?: 'draft' | 'published') => {
    if (!form || !settings) return;
    const body: InsightInput = { ...form, status: status || form.status };
    if (!body.title.trim()) return toast('Add a title first', 'error');
    if (!body.slug) body.slug = slugifyTitle(body.title);
    if (!SLUG_RE.test(body.slug)) return toast('The address can only use lowercase letters, numbers and hyphens', 'error');
    if (body.status === 'published' && !body.cover.url) toast('Tip: add a cover image, it is used in lists and when the link is shared', 'ok');
    setSaving(true);
    try {
      const { insight } = id
        ? await api<{ insight: InsightAdmin }>(`/api/admin/insights/${id}`, { method: 'PUT', body })
        : await api<{ insight: InsightAdmin }>('/api/admin/insights', { body });
      if (featured !== insight.featured) {
        await api('/api/admin/insights/settings', { method: 'PUT', body: { featuredSlug: featured ? insight.slug : null } });
        insight.featured = featured;
      }
      setMeta(insight); setForm((f) => (f ? { ...f, status: insight.status, slug: insight.slug } : f)); setDirty(false);
      localStorage.removeItem(draftKey);
      const live = insight.status === 'published' && Date.parse(insight.publishedAt) <= Date.now();
      toast(status === 'published' ? (live ? 'Published' : `Scheduled for ${new Date(insight.publishedAt).toLocaleString()}`) : status === 'draft' && form.status === 'published' ? 'Unpublished: saved as a draft' : 'Saved');
      if (!id) { localStorage.removeItem('bl-insight-draft:new'); history.replaceState(null, '', `/admin/insights/${insight.id}`); location.replace(`/admin/insights/${insight.id}`); }
    } catch (e) { toast((e as Error).message, 'error'); }
    finally { setSaving(false); }
  }, [form, settings, id, featured, draftKey]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') { e.preventDefault(); save(); } };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [save]);

  const tagSuggestions = useMemo(() => [...new Set(all.flatMap((r) => r.tags))].sort(), [all]);
  const others = useMemo(() => all.filter((r) => r.id !== id), [all, id]);

  if (!form || !settings) return <div className="adm-page"><p className="adm-muted">Loading…</p></div>;

  const scheduled = form.status === 'published' && Date.parse(form.publishedAt) > Date.now();
  const live = form.status === 'published' && !scheduled;
  const state = form.status === 'draft' ? 'draft' : scheduled ? 'scheduled' : 'published';
  const slugTaken = others.some((r) => r.slug === form.slug);
  const seoTitle = form.seo.title || form.title;
  const seoDesc = form.seo.description || form.subtitle;

  return (
    <div className="adm-page adm-editor">
      <div className="adm-ed-top">
        <a href="/admin/insights" className="adm-back">All insights</a>
        <span className={`adm-pill is-${state}`}>{state === 'draft' ? 'Draft' : state === 'scheduled' ? 'Scheduled' : 'Published'}</span>
        <span className="adm-muted adm-saved">{saving ? 'Saving…' : dirty ? 'Unsaved changes' : meta ? `Saved ${timeAgo(meta.updatedAt)}` : 'Not saved yet'}</span>
        <span className="adm-sp" />
        <div className="adm-seg" role="group" aria-label="View">
          {(['write', 'split', 'preview'] as const).map((v) => <button type="button" key={v} className={view === v ? 'is-on' : ''} onClick={() => setView(v)}>{v === 'write' ? 'Write' : v === 'split' ? 'Split' : 'Preview'}</button>)}
        </div>
        {meta && <a className="adm-btn ghost" href={`/insights/${meta.slug}${live ? '' : '?preview=1'}`} target="_blank" rel="noopener">{live ? 'View live' : 'Open preview'}</a>}
        {form.status === 'published'
          ? <><button type="button" className="adm-btn ghost" onClick={() => save('draft')} disabled={saving}>Unpublish</button><button type="button" className="adm-btn" onClick={() => save('published')} disabled={saving}>{scheduled ? 'Update schedule' : 'Update'}</button></>
          : <><button type="button" className="adm-btn ghost" onClick={() => save('draft')} disabled={saving}>Save draft</button><button type="button" className="adm-btn" onClick={() => save('published')} disabled={saving}>{Date.parse(form.publishedAt) > Date.now() ? 'Schedule' : 'Publish'}</button></>}
      </div>

      {restore && (
        <div className="adm-banner">
          You have unsaved changes from {timeAgo(new Date(restore.at).toISOString())} in this browser.
          <button type="button" onClick={() => { setForm(restore.form); setDirty(true); setRestore(null); }}>Restore them</button>
          <button type="button" onClick={() => { localStorage.removeItem(draftKey); setRestore(null); }}>Discard</button>
        </div>
      )}

      <div className="adm-ed-grid">
        <div className={`adm-ed-main view-${view}`}>
          <div className="adm-ed-write">
            <textarea className="adm-title" rows={1} value={form.title} placeholder="Insight title" onChange={(e) => set('title', e.target.value.replace(/\n/g, ' '))} aria-label="Title" maxLength={160} />
            <textarea className="adm-summary" rows={2} value={form.subtitle} placeholder="Summary: one or two sentences shown under the title and on cards" onChange={(e) => set('subtitle', e.target.value)} aria-label="Summary" maxLength={320} />
            <MarkdownEditor value={form.body} onChange={(v) => set('body', v)} insights={others.map((r) => ({ slug: r.slug, title: r.title }))} />
          </div>
          {view !== 'write' && <div className="adm-ed-preview"><iframe ref={frame} src="/insights-preview" title="Live preview" onLoad={sendPreview} /></div>}
        </div>

        <aside className="adm-ed-side">
          <details open className="adm-panel">
            <summary>Publishing</summary>
            <label className="adm-field"><span>Publish date & time</span><input type="datetime-local" value={toLocal(form.publishedAt)} onChange={(e) => e.target.value && set('publishedAt', fromLocal(e.target.value))} /></label>
            <p className="adm-hint">{form.status === 'draft' ? (Date.parse(form.publishedAt) > Date.now() ? 'A future date schedules it: press Schedule and it goes live then.' : 'Shown on the article and used to order insights.') : scheduled ? `Goes live ${new Date(form.publishedAt).toLocaleString()}.` : 'Live on the website.'}</p>
            <label className="adm-switch"><input type="checkbox" checked={featured} onChange={(e) => { setFeatured(e.target.checked); setDirty(true); }} /><span>Highlight on /insights <small>(the big blue card; replaces the current one)</small></span></label>
            {meta && <button type="button" className="adm-link danger" onClick={() => setConfirmDelete(true)}>Delete this insight</button>}
          </details>

          <details open className="adm-panel">
            <summary>Address</summary>
            <label className="adm-field"><span>beyondlogik.com/insights/</span>
              <input value={form.slug} onChange={(e) => { setSlugTouched(true); set('slug', e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, '-').replace(/-{2,}/g, '-')); }} placeholder="made-from-the-title" />
            </label>
            {slugTaken && <p className="adm-hint is-error">Another insight already uses this address.</p>}
            {meta && meta.slug !== form.slug && form.status === 'published' && <p className="adm-hint">Changing the address of a published insight breaks links to the old one.</p>}
          </details>

          <details open className="adm-panel">
            <summary>Topic & tags</summary>
            <label className="adm-field"><span>Topic</span>
              <select value={form.topic} onChange={(e) => set('topic', e.target.value)}>{[...new Set([...settings.topics, form.topic])].map((t) => <option key={t}>{t}</option>)}</select>
            </label>
            <TagInput tags={form.tags} suggestions={tagSuggestions} onChange={(t) => set('tags', t)} />
            <p className="adm-hint">Topics are managed in <a href="/admin/insights/settings">Settings</a>. Tags power the filters on /insights.</p>
          </details>

          <details open className="adm-panel">
            <summary>Cover image</summary>
            {form.cover.url ? <img className="adm-cover" src={cld(form.cover.url, 600)} alt="" /> : <div className="adm-cover is-empty">No cover yet</div>}
            <div className="adm-row">
              <UploadButton label={form.cover.url ? 'Replace' : 'Upload'} onDone={(u) => set('cover', { ...form.cover, url: u[0].url })} />
              <button type="button" className="adm-btn ghost" onClick={() => setCoverPick('cover')}>Library</button>
              {form.cover.url && <button type="button" className="adm-btn ghost" onClick={() => set('cover', { ...form.cover, url: '' })}>Remove</button>}
            </div>
            <label className="adm-field"><span>Alt text</span><input value={form.cover.alt} onChange={(e) => set('cover', { ...form.cover, alt: e.target.value })} placeholder="What the image shows" /></label>
            <label className="adm-field"><span>Credit / caption</span><input value={form.cover.credit || ''} onChange={(e) => set('cover', { ...form.cover, credit: e.target.value })} placeholder="Photo: … (optional)" /></label>
            <label className="adm-field"><span>…or image address</span><input value={form.cover.url} onChange={(e) => set('cover', { ...form.cover, url: e.target.value })} placeholder="https://… or /img/…" /></label>
          </details>

          <details className="adm-panel">
            <summary>Author</summary>
            <div className="adm-author">
              {form.author.avatar ? <img src={cld(form.author.avatar, 96)} alt="" /> : <span className="adm-ins-ph" />}
              <div className="adm-row"><UploadButton label="Photo" onDone={(u) => set('author', { ...form.author, avatar: u[0].url })} /><button type="button" className="adm-btn ghost" onClick={() => setCoverPick('avatar')}>Library</button></div>
            </div>
            <label className="adm-field"><span>Name</span><input value={form.author.name} onChange={(e) => set('author', { ...form.author, name: e.target.value })} /></label>
            <label className="adm-field"><span>Role</span><input value={form.author.role || ''} onChange={(e) => set('author', { ...form.author, role: e.target.value })} placeholder="e.g. Head of Product (optional)" /></label>
            <label className="adm-field"><span>Short bio</span><textarea rows={3} value={form.author.bio || ''} onChange={(e) => set('author', { ...form.author, bio: e.target.value })} /></label>
            <button type="button" className="adm-link" onClick={() => set('author', settings.defaultAuthor || DEFAULT_AUTHOR)}>Use the default author</button>
          </details>

          <details className="adm-panel">
            <summary>SEO & sharing</summary>
            <div className="adm-serp"><span className="adm-serp-url">beyondlogik.com › insights › {form.slug || '…'}</span><span className="adm-serp-title">{seoTitle.length > 62 ? seoTitle.slice(0, 60) + '…' : seoTitle || 'Title'}</span><span className="adm-serp-desc">{seoDesc.length > 160 ? seoDesc.slice(0, 157) + '…' : seoDesc || 'Description'}</span></div>
            <label className="adm-field"><span>Search title <small>{(form.seo.title || '').length}/60</small></span><input value={form.seo.title || ''} onChange={(e) => set('seo', { ...form.seo, title: e.target.value })} placeholder={`${form.title || 'Title'} — Beyondlogik`} /></label>
            <label className="adm-field"><span>Search description <small>{(form.seo.description || '').length}/160</small></span><textarea rows={3} value={form.seo.description || ''} onChange={(e) => set('seo', { ...form.seo, description: e.target.value })} placeholder={form.subtitle || 'Defaults to the summary'} /></label>
            <div className="adm-field"><span>Share image <small>(defaults to the cover)</small></span>
              {form.seo.image && <img className="adm-cover" src={cld(form.seo.image, 600)} alt="" />}
              <div className="adm-row"><UploadButton label={form.seo.image ? 'Replace' : 'Upload'} onDone={(u) => set('seo', { ...form.seo, image: u[0].url })} /><button type="button" className="adm-btn ghost" onClick={() => setCoverPick('seo')}>Library</button>{form.seo.image && <button type="button" className="adm-btn ghost" onClick={() => set('seo', { ...form.seo, image: '' })}>Remove</button>}</div>
            </div>
            <label className="adm-switch"><input type="checkbox" checked={!!form.seo.noindex} onChange={(e) => set('seo', { ...form.seo, noindex: e.target.checked })} /><span>Hide from search engines</span></label>
          </details>

          <details className="adm-panel">
            <summary>Related insights</summary>
            <p className="adm-hint">Shown under the article as “Keep reading”. Empty = chosen automatically (same topic first).</p>
            <RelatedPicker value={form.related} options={others.map((r) => ({ slug: r.slug, title: r.title }))} onChange={(v) => set('related', v)} />
          </details>

          <details className="adm-panel">
            <summary>Options</summary>
            <label className="adm-switch"><input type="checkbox" checked={form.options.comments} onChange={(e) => set('options', { ...form.options, comments: e.target.checked })} /><span>Allow comments</span></label>
            <label className="adm-switch"><input type="checkbox" checked={form.options.toc} onChange={(e) => set('options', { ...form.options, toc: e.target.checked })} /><span>Show a table of contents <small>(from the ## headings)</small></span></label>
          </details>

          {meta && (
            <details className="adm-panel">
              <summary>Activity</summary>
              <div className="adm-stats small">
                <div><b>{meta.stats.views || 0}</b><span>Views</span></div>
                <div><b>{meta.stats.comments || 0}</b><span>Comments</span></div>
                {REACTIONS.map((r) => <div key={r.type}><b>{meta.stats.byType?.[r.type] || 0}</b><span>{r.label}</span></div>)}
              </div>
              <p className="adm-hint">Created {new Date(meta.createdAt).toLocaleString()}{meta.createdBy ? ` by ${meta.createdBy}` : ''}. Last saved {new Date(meta.updatedAt).toLocaleString()}{meta.updatedBy ? ` by ${meta.updatedBy}` : ''}.</p>
              <a className="adm-link" href={`/admin/insights/comments?insight=${meta.slug}`}>Comments on this insight</a>
            </details>
          )}
        </aside>
      </div>

      {coverPick && (
        <Modal title="Uploaded images" wide onClose={() => setCoverPick(null)}>
          <MediaLibrary onPick={(url) => {
            if (coverPick === 'cover') set('cover', { ...form.cover, url });
            else if (coverPick === 'seo') set('seo', { ...form.seo, image: url });
            else set('author', { ...form.author, avatar: url });
            setCoverPick(null);
          }} />
        </Modal>
      )}
      {confirmDelete && meta && <Confirm title="Delete this insight?" text={<>“{meta.title}” and its comments and reactions will be deleted. This cannot be undone.</>}
        onConfirm={async () => { await api(`/api/admin/insights/${meta.id}`, { method: 'DELETE' }); setDirty(false); localStorage.removeItem(draftKey); location.href = '/admin/insights'; }} onClose={() => setConfirmDelete(false)} />}
    </div>
  );
}

function TagInput({ tags, suggestions, onChange }: { tags: string[]; suggestions: string[]; onChange: (t: string[]) => void }) {
  const [v, setV] = useState('');
  const add = (t: string) => { const x = t.trim().replace(/^#/, '').slice(0, 30); if (x && !tags.includes(x) && tags.length < 15) onChange([...tags, x]); setV(''); };
  const sugg = suggestions.filter((s) => !tags.includes(s) && s.toLowerCase().includes(v.toLowerCase())).slice(0, 8);
  return (
    <div className="adm-field">
      <span>Tags</span>
      <div className="adm-tags">
        {tags.map((t) => <button type="button" key={t} onClick={() => onChange(tags.filter((x) => x !== t))} title="Remove">#{t} ×</button>)}
        <input value={v} onChange={(e) => setV(e.target.value)} placeholder={tags.length ? 'Add tag' : 'Type a tag, press Enter'} list="adm-tag-sugg"
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ',') { e.preventDefault(); add(v); } else if (e.key === 'Backspace' && !v && tags.length) onChange(tags.slice(0, -1)); }} onBlur={() => v && add(v)} />
        <datalist id="adm-tag-sugg">{sugg.map((s) => <option key={s} value={s} />)}</datalist>
      </div>
    </div>
  );
}

function RelatedPicker({ value, options, onChange }: { value: string[]; options: { slug: string; title: string }[]; onChange: (v: string[]) => void }) {
  const [q, setQ] = useState('');
  const title = (s: string) => options.find((o) => o.slug === s)?.title || s;
  const list = options.filter((o) => !value.includes(o.slug) && o.title.toLowerCase().includes(q.toLowerCase())).slice(0, 6);
  return (
    <div className="adm-field">
      {value.map((s, i) => (
        <div key={s} className="adm-related">
          <span>{title(s)}</span>
          <button type="button" disabled={!i} onClick={() => { const v = [...value]; [v[i - 1], v[i]] = [v[i], v[i - 1]]; onChange(v); }} aria-label="Move up">Up</button>
          <button type="button" onClick={() => onChange(value.filter((x) => x !== s))} aria-label="Remove">×</button>
        </div>
      ))}
      {value.length < 3 && <>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search insights to add" />
        {q && <div className="adm-picklist">{list.map((o) => <button type="button" key={o.slug} onClick={() => { onChange([...value, o.slug]); setQ(''); }}>{o.title}</button>)}</div>}
      </>}
    </div>
  );
}
