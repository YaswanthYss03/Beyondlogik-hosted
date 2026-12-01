'use client';
/**
 * The article text editor: Markdown (lib/markdown.ts) with a toolbar, so every format the article page supports is one
 * click away. Images can be uploaded anywhere: toolbar, drag & drop or paste. Links have an insight picker (internal
 * backlinks) and nofollow / sponsored / new-tab options. Edits go through the browser's own text input, so undo/redo work.
 */
import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '@/lib/firebase-client';
import { uploadImage } from '@/lib/admin-upload';
import { cld } from '@/lib/markdown';
import { Modal, UploadButton, toast } from '../ui';

type Pick = { slug: string; title: string };
type Dialog = null | 'link' | 'image' | 'gallery' | 'youtube' | 'video' | 'button' | 'table' | 'help';

export default function MarkdownEditor({ value, onChange, insights }: { value: string; onChange: (v: string) => void; insights: Pick[] }) {
  const ta = useRef<HTMLTextAreaElement>(null);
  const latest = useRef(value);
  latest.current = value;
  const [dialog, setDialog] = useState<Dialog>(null);
  const [sel, setSel] = useState({ start: 0, end: 0, text: '' });
  const [dragging, setDragging] = useState(false);

  /** replace [start, end) with text, keeping the native undo stack; then select [a, b] (relative to start) */
  const replace = (start: number, end: number, text: string, a = text.length, b = a) => {
    const el = ta.current!;
    el.focus();
    el.setSelectionRange(start, end);
    if (!document.execCommand('insertText', false, text)) { el.setRangeText(text, start, end, 'end'); onChange(el.value); }
    el.setSelectionRange(start + a, start + b); // synchronously, so text typed right after lands in the right place
  };
  const current = () => { const el = ta.current!; return { s: el.selectionStart, e: el.selectionEnd, v: el.value }; };

  const wrap = (before: string, after = before, placeholder = 'text') => {
    const { s, e, v } = current();
    const inner = v.slice(s, e) || placeholder;
    if (v.slice(s - before.length, s) === before && v.slice(e, e + after.length) === after) { // toggle off
      replace(s - before.length, e + after.length, inner, 0, inner.length);
      return;
    }
    replace(s, e, before + inner + after, before.length, before.length + inner.length);
  };

  const lines = (fn: (line: string, i: number, all: string[]) => string) => {
    const { s, e, v } = current();
    const ls = v.lastIndexOf('\n', s - 1) + 1;
    const le = v.indexOf('\n', e) === -1 ? v.length : v.indexOf('\n', e);
    const all = v.slice(ls, le).split('\n');
    const out = all.map((l, i) => fn(l, i, all)).join('\n');
    replace(ls, le, out, out.length); // caret at the end, ready to type
  };
  const prefix = (p: string | ((i: number) => string), strip: RegExp) => lines((l, i, all) => {
    const filled = all.filter((x) => x.trim());
    const allHave = filled.length > 0 && filled.every((x) => strip.test(x)); // toggle off only if every written line has it
    if (allHave) return l.replace(strip, '');
    return l.trim() || all.length === 1 ? (typeof p === 'string' ? p : p(i)) + l.replace(strip, '') : l; // an empty line gets the marker too
  });
  const heading = (n: number) => lines((l) => {
    const bare = l.replace(/^#{1,6}\s+/, '');
    return l.startsWith('#'.repeat(n) + ' ') ? bare : '#'.repeat(n) + ' ' + bare;
  });

  /** insert a block on its own lines at the cursor */
  const block = (text: string, selectA?: number, selectB?: number) => {
    const { s, e, v } = current();
    const before = v.slice(0, s), after = v.slice(e);
    const pre = !before || before.endsWith('\n\n') ? '' : before.endsWith('\n') ? '\n' : '\n\n';
    const post = !after || after.startsWith('\n\n') ? '' : after.startsWith('\n') ? '\n' : '\n\n';
    const ins = pre + text + post;
    replace(s, e, ins, selectA === undefined ? ins.length : pre.length + selectA, selectB === undefined ? (selectA === undefined ? ins.length : pre.length + selectA) : pre.length + selectB);
  };

  const open = (d: Dialog) => { const { s, e, v } = current(); setSel({ start: s, end: e, text: v.slice(s, e) }); setDialog(d); };
  const restore = () => { const el = ta.current!; el.focus(); el.setSelectionRange(sel.start, sel.end); };

  // uploads by drag & drop / paste: a placeholder line, replaced when the upload finishes
  const uploadFiles = async (files: File[]) => {
    const imgs = files.filter((f) => f.type.startsWith('image/'));
    if (!imgs.length) return;
    for (const f of imgs) {
      const token = `uploading-${Math.random().toString(36).slice(2, 8)}`;
      block(`![Uploading ${f.name.replace(/[[\]]/g, '')}…](${token})`);
      try {
        const u = await uploadImage(f);
        const alt = f.name.replace(/\.[a-z0-9]+$/i, '').replace(/[-_]+/g, ' ').replace(/[[\]]/g, '');
        const v = latest.current;
        const i = v.indexOf(`](${token})`);
        if (i >= 0) { const a = v.lastIndexOf('![', i); replace(a, i + token.length + 3, `![${alt}](${u.url})`); }
      } catch (e) {
        toast((e as Error).message, 'error');
        const v = latest.current, i = v.indexOf(`](${token})`);
        if (i >= 0) { const a = v.lastIndexOf('![', i); replace(a, i + token.length + 3, ''); }
      }
    }
  };

  const onKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.key.toLowerCase() === 'b') { e.preventDefault(); wrap('**'); }
    else if (mod && e.key.toLowerCase() === 'i') { e.preventDefault(); wrap('*'); }
    else if (mod && e.key.toLowerCase() === 'k') { e.preventDefault(); open('link'); }
    else if (e.key === 'Enter' && !e.shiftKey) { // continue lists
      const { s, v } = current();
      const ls = v.lastIndexOf('\n', s - 1) + 1, line = v.slice(ls, s);
      const m = line.match(/^(\s*)([-*]|\d+\.) (.*)$/);
      if (m) {
        e.preventDefault();
        if (!m[3].trim()) { replace(ls, s, ''); return; } // empty item ends the list
        const marker = /\d+\./.test(m[2]) ? `${parseInt(m[2], 10) + 1}.` : m[2];
        replace(s, s, `\n${m[1]}${marker} `);
      }
    }
  };

  const words = useMemo(() => value.split(/\s+/).filter(Boolean).length, [value]);
  const B = ({ t, title, on, children }: { t?: string; title: string; on: () => void; children: React.ReactNode }) => (
    <button type="button" className="md-b" title={title} aria-label={title} onMouseDown={(e) => e.preventDefault()} onClick={on}>{children ?? t}</button>
  );

  return (
    <div className={`md${dragging ? ' is-drag' : ''}`}>
      <div className="md-bar" role="toolbar" aria-label="Formatting">
        <B title="Heading (section)" on={() => heading(2)}>H2</B>
        <B title="Subheading" on={() => heading(3)}>H3</B>
        <B title="Small heading" on={() => heading(4)}>H4</B>
        <span className="md-sep" />
        <B title="Bold (Ctrl+B)" on={() => wrap('**')}><b>B</b></B>
        <B title="Italic (Ctrl+I)" on={() => wrap('*')}><i>I</i></B>
        <B title="Strikethrough" on={() => wrap('~~')}><s>S</s></B>
        <B title="Highlight" on={() => wrap('==')}><mark>H</mark></B>
        <B title="Inline code" on={() => wrap('`', '`', 'code')}>{'</>'}</B>
        <B title="Link / backlink (Ctrl+K)" on={() => open('link')}>Link</B>
        <span className="md-sep" />
        <B title="Bulleted list" on={() => prefix('- ', /^[-*]\s+/)}>• List</B>
        <B title="Numbered list" on={() => prefix((i) => `${i + 1}. `, /^\d+\.\s+/)}>1. List</B>
        <B title="Quote" on={() => prefix('> ', /^>\s?/)}>Quote</B>
        <select className="md-callout" aria-label="Insert callout" value="" onChange={(e) => { const k = e.target.value; e.target.value = ''; if (!k) return; const head = `:::${k} ${k[0].toUpperCase() + k.slice(1)}\n`, txt = `Write the ${k} here.`; block(`${head}${txt}\n:::`, head.length, head.length + txt.length); }}>
          <option value="">Callout…</option><option value="note">Note</option><option value="tip">Tip</option><option value="warning">Warning</option><option value="important">Important</option>
        </select>
        <span className="md-sep" />
        <B title="Image" on={() => open('image')}>Image</B>
        <B title="Gallery (several images side by side)" on={() => open('gallery')}>Gallery</B>
        <B title="YouTube video" on={() => open('youtube')}>YouTube</B>
        <B title="Video file" on={() => open('video')}>Video</B>
        <B title="Button (call to action)" on={() => open('button')}>Button</B>
        <B title="Table" on={() => open('table')}>Table</B>
        <B title="Code block" on={() => block('```\ncode\n```', 4, 8)}>Code</B>
        <B title="Divider" on={() => block('---')}>―</B>
        <span className="md-sp" />
        <B title="Formatting help" on={() => setDialog('help')}>?</B>
      </div>
      <textarea
        ref={ta} className="md-text" value={value} spellCheck onChange={(e) => onChange(e.target.value)} onKeyDown={onKey}
        placeholder={'Start writing…\n\nUse the toolbar for headings, images, links and more, or drop images straight in here.'}
        onPaste={(e) => { const files = [...e.clipboardData.files]; if (files.some((f) => f.type.startsWith('image/'))) { e.preventDefault(); uploadFiles(files); } }}
        onDragOver={(e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setDragging(true); } }}
        onDragLeave={() => setDragging(false)}
        onDrop={(e) => { setDragging(false); const files = [...e.dataTransfer.files]; if (files.length) { e.preventDefault(); uploadFiles(files); } }}
        aria-label="Article text"
      />
      <div className="md-foot"><span>{words.toLocaleString()} words · {Math.max(1, Math.round(words / 230))} min read</span><span>Drop or paste images to upload</span></div>

      {dialog === 'link' && <LinkDialog text={sel.text} insights={insights} onClose={() => { setDialog(null); restore(); }} onInsert={(md) => { setDialog(null); requestAnimationFrame(() => replace(sel.start, sel.end, md)); }} />}
      {dialog === 'image' && <ImageDialog onClose={() => { setDialog(null); restore(); }} onInsert={(md) => { setDialog(null); requestAnimationFrame(() => { restore(); block(md); }); }} />}
      {dialog === 'gallery' && <GalleryDialog onClose={() => { setDialog(null); restore(); }} onInsert={(md) => { setDialog(null); requestAnimationFrame(() => { restore(); block(md); }); }} />}
      {(dialog === 'youtube' || dialog === 'video' || dialog === 'button') && <EmbedDialog kind={dialog} text={sel.text} onClose={() => { setDialog(null); restore(); }} onInsert={(md) => { setDialog(null); requestAnimationFrame(() => { restore(); block(md); }); }} />}
      {dialog === 'table' && <TableDialog onClose={() => { setDialog(null); restore(); }} onInsert={(md) => { setDialog(null); requestAnimationFrame(() => { restore(); block(md); }); }} />}
      {dialog === 'help' && <HelpDialog onClose={() => setDialog(null)} />}
    </div>
  );
}

// ───────────────────────────── dialogs ─────────────────────────────

function LinkDialog({ text, insights, onInsert, onClose }: { text: string; insights: Pick[]; onInsert: (md: string) => void; onClose: () => void }) {
  const [mode, setMode] = useState<'web' | 'insight'>('web');
  const [label, setLabel] = useState(text);
  const [url, setUrl] = useState('');
  const [q, setQ] = useState('');
  const [newtab, setNewtab] = useState(true);
  const [nofollow, setNofollow] = useState(false);
  const [sponsored, setSponsored] = useState(false);
  const internal = mode === 'insight' || url.startsWith('/');
  const list = insights.filter((p) => (p.title + p.slug).toLowerCase().includes(q.toLowerCase())).slice(0, 30);
  const go = () => {
    const u = url.trim();
    if (!u) return toast('Add an address', 'error');
    if (!/^(https?:\/\/|mailto:|tel:|\/|#)/.test(u)) return toast('Start the address with https://, / or mailto:', 'error');
    const opts = [internal && newtab && 'newtab', !internal && !newtab && 'same', nofollow && 'nofollow', sponsored && 'sponsored'].filter(Boolean).join(' ');
    onInsert(`[${(label || u).replace(/[[\]]/g, '')}](${u})${opts ? `{${opts}}` : ''}`);
  };
  return (
    <Modal title="Insert link" onClose={onClose} footer={<><button type="button" className="adm-btn ghost" onClick={onClose}>Cancel</button><button type="button" className="adm-btn" onClick={go}>Insert link</button></>}>
      <div className="adm-tabs"><button type="button" className={mode === 'web' ? 'is-on' : ''} onClick={() => { setMode('web'); setNewtab(true); }}>Web address</button><button type="button" className={mode === 'insight' ? 'is-on' : ''} onClick={() => { setMode('insight'); setNewtab(false); }}>Another insight (backlink)</button></div>
      <label className="adm-field"><span>Link text</span><input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="What the reader clicks" /></label>
      {mode === 'web' ? (
        <label className="adm-field"><span>Address</span><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://example.com/page" inputMode="url" /></label>
      ) : (
        <div className="adm-field">
          <span>Insight</span>
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search insights" />
          <div className="adm-picklist">
            {list.map((p) => <button type="button" key={p.slug} className={url === `/insights/${p.slug}` ? 'is-on' : ''} onClick={() => { setUrl(`/insights/${p.slug}`); if (!label) setLabel(p.title); }}>{p.title}<small>/insights/{p.slug}</small></button>)}
            {!list.length && <p className="adm-muted">No insights match.</p>}
          </div>
        </div>
      )}
      <div className="adm-checks">
        <label><input type="checkbox" checked={newtab} onChange={(e) => setNewtab(e.target.checked)} /> Open in a new tab</label>
        {!internal && <label><input type="checkbox" checked={nofollow} onChange={(e) => setNofollow(e.target.checked)} /> nofollow <small>(don’t pass search ranking)</small></label>}
        {!internal && <label><input type="checkbox" checked={sponsored} onChange={(e) => setSponsored(e.target.checked)} /> sponsored <small>(paid or affiliate link)</small></label>}
      </div>
    </Modal>
  );
}

export function MediaLibrary({ onPick, module = 'insights' }: { onPick: (url: string) => void; module?: string }) {
  const [items, setItems] = useState<{ url: string; width: number; height: number }[] | null>(null);
  const [next, setNext] = useState<string | null>(null);
  const load = (cursor?: string) => api<{ items: { url: string; width: number; height: number }[]; next: string | null }>(`/api/admin/media?module=${module}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`)
    .then((r) => { setItems((l) => [...(cursor ? l || [] : []), ...r.items]); setNext(r.next); })
    .catch((e) => { toast(e.message, 'error'); setItems([]); });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => { load(); }, [module]);
  if (!items) return <p className="adm-muted">Loading images…</p>;
  if (!items.length) return <p className="adm-muted">No uploaded images yet.</p>;
  return (
    <>
      <div className="adm-media">{items.map((m) => <button type="button" key={m.url} onClick={() => onPick(m.url)} title={`${m.width}×${m.height}`}><img src={cld(m.url, 240)} alt="" loading="lazy" /></button>)}</div>
      {next && <button type="button" className="adm-btn ghost" onClick={() => load(next)}>Load more</button>}
    </>
  );
}

function ImageDialog({ onInsert, onClose }: { onInsert: (md: string) => void; onClose: () => void }) {
  const [tab, setTab] = useState<'upload' | 'library' | 'url'>('upload');
  const [url, setUrl] = useState('');
  const [alt, setAlt] = useState('');
  const [caption, setCaption] = useState('');
  const [size, setSize] = useState('');
  const go = () => {
    if (!url) return toast('Choose an image first', 'error');
    if (!alt.trim()) return toast('Add alt text: it describes the image for screen readers and search', 'error');
    onInsert(`![${alt.replace(/[[\]]/g, '')}](${url}${caption ? ` "${caption.replace(/"/g, '“')}"` : ''})${size ? `{${size}}` : ''}`);
  };
  return (
    <Modal title="Insert image" wide onClose={onClose} footer={<><button type="button" className="adm-btn ghost" onClick={onClose}>Cancel</button><button type="button" className="adm-btn" onClick={go} disabled={!url}>Insert image</button></>}>
      <div className="adm-tabs">{(['upload', 'library', 'url'] as const).map((t) => <button type="button" key={t} className={tab === t ? 'is-on' : ''} onClick={() => setTab(t)}>{t === 'upload' ? 'Upload' : t === 'library' ? 'Uploaded images' : 'From address'}</button>)}</div>
      {tab === 'upload' && <div className="adm-drop"><UploadButton className="adm-btn" label="Choose image" onDone={(u) => setUrl(u[0].url)} /><p className="adm-muted">JPG, PNG, WebP, GIF or SVG, up to 10 MB. Large images are resized automatically for each screen.</p></div>}
      {tab === 'library' && <MediaLibrary onPick={setUrl} />}
      {tab === 'url' && <label className="adm-field"><span>Image address</span><input value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://… or /img/…" /></label>}
      {url && (
        <div className="adm-img-form">
          <img src={cld(url, 600)} alt="" />
          <div>
            <label className="adm-field"><span>Alt text <small>(required)</small></span><input value={alt} onChange={(e) => setAlt(e.target.value)} placeholder="What the image shows" /></label>
            <label className="adm-field"><span>Caption <small>(optional, shown under the image)</small></span><input value={caption} onChange={(e) => setCaption(e.target.value)} placeholder="Photo: …" /></label>
            <label className="adm-field"><span>Size</span>
              <select value={size} onChange={(e) => setSize(e.target.value)}><option value="">Text width</option><option value="small">Small (centred)</option><option value="wide">Wide</option><option value="full">Full width</option></select>
            </label>
          </div>
        </div>
      )}
    </Modal>
  );
}

function GalleryDialog({ onInsert, onClose }: { onInsert: (md: string) => void; onClose: () => void }) {
  const [urls, setUrls] = useState<string[]>([]);
  return (
    <Modal title="Insert gallery" wide onClose={onClose} footer={<><button type="button" className="adm-btn ghost" onClick={onClose}>Cancel</button><button type="button" className="adm-btn" disabled={urls.length < 2} onClick={() => onInsert(`:::gallery\n${urls.map((u) => `![](${u})`).join('\n')}\n:::`)}>Insert {urls.length} images</button></>}>
      <p className="adm-muted">Two or three images show side by side (more wrap onto new rows). Add alt text in the editor afterwards: <code>![alt text](…)</code>.</p>
      <div className="adm-row"><UploadButton className="adm-btn" multiple label="Upload images" onDone={(u) => setUrls((l) => [...l, ...u.map((x) => x.url)])} /></div>
      {urls.length > 0 && <div className="adm-media">{urls.map((u, i) => <button type="button" key={u + i} title="Remove" onClick={() => setUrls((l) => l.filter((_, j) => j !== i))}><img src={cld(u, 240)} alt="" /></button>)}</div>}
      <details className="adm-details"><summary>Or pick uploaded images</summary><MediaLibrary onPick={(u) => setUrls((l) => [...l, u])} /></details>
    </Modal>
  );
}

function EmbedDialog({ kind, text, onInsert, onClose }: { kind: 'youtube' | 'video' | 'button'; text: string; onInsert: (md: string) => void; onClose: () => void }) {
  const [url, setUrl] = useState('');
  const [label, setLabel] = useState(text || 'Book a demo');
  const title = kind === 'youtube' ? 'Embed a YouTube video' : kind === 'video' ? 'Embed a video file' : 'Insert a button';
  const go = () => {
    const u = url.trim();
    if (kind === 'youtube' && !/(youtube\.com|youtu\.be)\//.test(u)) return toast('Paste a YouTube link', 'error');
    if (kind !== 'youtube' && !/^(https:\/\/|\/)/.test(u)) return toast('Use an https:// address or a path starting with /', 'error');
    onInsert(kind === 'button' ? `@[button](${label.replace(/[|()]/g, '')}|${u})` : `@[${kind}](${u})`);
  };
  return (
    <Modal title={title} onClose={onClose} footer={<><button type="button" className="adm-btn ghost" onClick={onClose}>Cancel</button><button type="button" className="adm-btn" onClick={go}>Insert</button></>}>
      {kind === 'button' && <label className="adm-field"><span>Button text</span><input value={label} onChange={(e) => setLabel(e.target.value)} /></label>}
      <label className="adm-field"><span>{kind === 'youtube' ? 'YouTube link' : kind === 'video' ? 'Video address (.mp4)' : 'Where it goes'}</span>
        <input value={url} onChange={(e) => setUrl(e.target.value)} placeholder={kind === 'youtube' ? 'https://www.youtube.com/watch?v=…' : kind === 'video' ? 'https://… .mp4' : '/contact-us or https://…'} /></label>
    </Modal>
  );
}

function TableDialog({ onInsert, onClose }: { onInsert: (md: string) => void; onClose: () => void }) {
  const [cols, setCols] = useState(3);
  const [rows, setRows] = useState(3);
  const go = () => {
    const head = `| ${Array.from({ length: cols }, (_, i) => `Heading ${i + 1}`).join(' | ')} |`;
    const sep = `| ${Array.from({ length: cols }, () => '---').join(' | ')} |`;
    const body = Array.from({ length: rows }, () => `| ${Array.from({ length: cols }, () => 'Cell').join(' | ')} |`).join('\n');
    onInsert(`${head}\n${sep}\n${body}`);
  };
  return (
    <Modal title="Insert table" onClose={onClose} footer={<><button type="button" className="adm-btn ghost" onClick={onClose}>Cancel</button><button type="button" className="adm-btn" onClick={go}>Insert table</button></>}>
      <div className="adm-row">
        <label className="adm-field"><span>Columns</span><input type="number" min={1} max={8} value={cols} onChange={(e) => setCols(Math.max(1, Math.min(8, +e.target.value)))} /></label>
        <label className="adm-field"><span>Rows</span><input type="number" min={1} max={30} value={rows} onChange={(e) => setRows(Math.max(1, Math.min(30, +e.target.value)))} /></label>
      </div>
      <p className="adm-muted">Replace the placeholder text in the editor. Cells are separated by <code>|</code>.</p>
    </Modal>
  );
}

function HelpDialog({ onClose }: { onClose: () => void }) {
  const rows: [string, string][] = [
    ['## Heading', 'Section heading (listed in the table of contents)'], ['### Subheading', 'Smaller heading'],
    ['**bold** *italic* ~~strike~~ ==highlight==', 'Text styles'], ['[text](https://…)', 'Link (external links open in a new tab)'],
    ['[text](/insights/slug){newtab}', 'Backlink to another insight, in a new tab'], ['[text](https://…){nofollow sponsored}', 'Link with SEO options'],
    ['- item / 1. item', 'Lists'], ['> quote', 'Quote'], [':::tip Title … :::', 'Callout box (note, tip, warning, important)'],
    ['![alt](url "caption"){wide}', 'Image; size: small, wide or full'], [':::gallery … :::', 'Images side by side'],
    ['@[youtube](link)', 'YouTube video'], ['@[video](url.mp4)', 'Video player'], ['@[button](Text|/contact-us)', 'Button'],
    ['| a | b |', 'Table'], ['```', 'Code block'], ['---', 'Divider'],
  ];
  return (
    <Modal title="Formatting" wide onClose={onClose}>
      <table className="adm-help"><tbody>{rows.map(([a, b]) => <tr key={a}><td><code>{a}</code></td><td>{b}</td></tr>)}</tbody></table>
    </Modal>
  );
}
