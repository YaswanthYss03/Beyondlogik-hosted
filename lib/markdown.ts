/**
 * The Insights article format: Markdown with a few extras, rendered to the HTML the article page styles (.rich-blog-new).
 * Runs on the server (article pages) and in the browser (the admin editor's live preview), so it has no Node imports.
 * Everything typed is escaped; only the constructs below produce HTML, and only http(s)/mailto/tel/relative URLs are kept.
 *
 * Blocks
 *   ## Heading / ### / ####            headings (## gets an id, listed in the table of contents)
 *   paragraph text                     blank line between paragraphs
 *   - item / 1. item                   lists
 *   > quote                            quote
 *   > [!NOTE] / [!TIP] / [!WARNING]    callout (also :::note Title … :::)
 *   :::note|tip|warning|important Title … :::     callout box with any content inside
 *   :::gallery … :::                   images (one per line) shown side by side
 *   ![alt](url "caption"){wide}        image on its own line; size: small | wide | full (default: text width)
 *   @[youtube](https://youtu.be/…)     embedded YouTube video (privacy-enhanced)
 *   @[video](https://…/file.mp4)       video player
 *   @[button](Book a demo|/contact-us) call-to-action button
 *   | a | b |                          table (first row = header)
 *   ```lang … ```                      code block
 *   ---                                divider
 * Inline
 *   **bold** *italic* ~~strike~~ ==highlight== `code`
 *   [text](url)                        link; external links open in a new tab
 *   [text](url){nofollow newtab sponsored}   link options (backlink control)
 */

export interface Heading { id: string; text: string; level: number }
export interface Rendered { html: string; headings: Heading[]; words: number; minutes: number }

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
export const slugify = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/<[^>]+>/g, '').replace(/&[a-z]+;/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

/** only safe link/image targets survive */
export function safeUrl(url: string): string | null {
  const u = url.trim();
  if (/^(https?:\/\/|mailto:|tel:)/i.test(u)) return u;
  if (/^(\/(?!\/)|#|\.\/)/.test(u)) return u;
  return null;
}

/** Cloudinary images: let the CDN pick the format/quality and cap the width */
export function cld(url: string, width = 1600): string {
  if (!/^https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\//.test(url) || /\/upload\/[^/]*(f_auto|q_auto)/.test(url)) return url;
  return url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${width}/`);
}

const youtubeId = (url: string) => url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/)?.[1] || null;

function inline(src: string): string {
  return src.split(/(`[^`]+`)/).map((part) => {
    if (/^`[^`]+`$/.test(part)) return `<code>${esc(part.slice(1, -1))}</code>`;
    let s = esc(part);
    // [text](url){options}
    s = s.replace(/\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)(?:\s+&quot;([^&]*)&quot;)?\)(?:\{([a-z ]+)\})?/g, (_m, text: string, rawUrl: string, title: string | undefined, opts = '') => {
      const url = safeUrl(rawUrl.replace(/&amp;/g, '&'));
      if (!url) return text;
      const o = new Set(String(opts).split(/\s+/));
      const ext = /^https?:\/\//.test(url);
      const blank = (ext && !o.has('same')) || o.has('newtab');
      const rel = [blank && 'noopener noreferrer', o.has('nofollow') && 'nofollow', o.has('sponsored') && 'sponsored', o.has('ugc') && 'ugc'].filter(Boolean).join(' ');
      return `<a href="${esc(url)}"${blank ? ' target="_blank"' : ''}${rel ? ` rel="${rel}"` : ''}${title ? ` title="${title}"` : ''}>${text}</a>`;
    });
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/(^|[^*\w])\*([^*\s][^*]*?)\*(?![*\w])/g, '$1<em>$2</em>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    s = s.replace(/==([^=]+)==/g, '<mark>$1</mark>');
    return s;
  }).join('');
}

const IMG = /^!\[([^\]]*)\]\(\s*([^\s)]+)(?:\s+"([^"]*)")?\s*\)(?:\{(small|wide|full)\})?\s*$/;
function figure(line: string, eager = false): string | null {
  const m = line.trim().match(IMG);
  if (!m) return null;
  const url = safeUrl(m[2]);
  if (!url) return null;
  const [, alt, , caption, size] = m;
  return `<figure class="bl-fig${size ? ` bl-fig--${size}` : ''}"><img src="${esc(cld(url, size === 'full' ? 2400 : 1600))}" alt="${esc(alt)}" loading="${eager ? 'eager' : 'lazy'}" decoding="async" />${caption ? `<figcaption>${inline(caption)}</figcaption>` : ''}</figure>`;
}

function embed(line: string): string | null {
  const m = line.trim().match(/^@\[(youtube|video|button)\]\((.+)\)\s*$/);
  if (!m) return null;
  const [, kind, arg] = m;
  if (kind === 'youtube') {
    const id = youtubeId(arg);
    return id ? `<div class="bl-embed"><iframe src="https://www.youtube-nocookie.com/embed/${id}" title="YouTube video" loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"></iframe></div>` : null;
  }
  if (kind === 'video') {
    const url = safeUrl(arg);
    return url ? `<div class="bl-embed bl-embed--video"><video src="${esc(url)}" controls playsinline preload="metadata"></video></div>` : null;
  }
  const [label, rawUrl] = arg.split('|').map((x) => x.trim());
  const url = rawUrl && safeUrl(rawUrl);
  if (!label || !url) return null;
  const ext = /^https?:\/\//.test(url);
  return `<p class="bl-cta"><a class="bl-cta-btn" href="${esc(url)}"${ext ? ' target="_blank" rel="noopener noreferrer"' : ''}>${inline(label)}</a></p>`;
}

const CALLOUTS = ['note', 'tip', 'warning', 'important'] as const;
const calloutTitle: Record<string, string> = { note: 'Note', tip: 'Tip', warning: 'Warning', important: 'Important' };

function render(md: string, headings: Heading[], usedIds: Map<string, number>): string {
  const lines = md.replace(/\r\n/g, '\n').split('\n');
  const out: string[] = [];
  let i = 0, figures = 0;
  const isBlockStart = (l: string) => /^(#{1,4} |[-*] |\d+\. |> |\||```|:::|@\[|!\[|---\s*$|\*\*\*\s*$)/.test(l);
  const uniqueId = (text: string) => {
    const base = slugify(text) || 'section';
    const n = usedIds.get(base) || 0;
    usedIds.set(base, n + 1);
    return n ? `${base}-${n + 1}` : base;
  };
  while (i < lines.length) {
    const line = lines[i];
    if (!line.trim()) { i++; continue; }
    // code block
    const fence = line.match(/^```\s*([\w+-]*)\s*$/);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !/^```\s*$/.test(lines[i])) code.push(lines[i++]);
      i++;
      out.push(`<pre class="bl-code"><code${fence[1] ? ` class="language-${esc(fence[1])}"` : ''}>${esc(code.join('\n'))}</code></pre>`);
      continue;
    }
    // ::: containers
    const box = line.match(/^:::\s*(\w+)\s*(.*)$/);
    if (box) {
      const kind = box[1].toLowerCase();
      const inner: string[] = [];
      i++;
      let depth = 1;
      while (i < lines.length) {
        if (/^:::\s*\w+/.test(lines[i])) depth++;
        else if (/^:::\s*$/.test(lines[i]) && --depth === 0) break;
        inner.push(lines[i++]);
      }
      i++;
      if (kind === 'gallery') {
        const figs = inner.map((l) => figure(l)).filter(Boolean);
        if (figs.length) out.push(`<div class="bl-gallery bl-gallery--${Math.min(figs.length, 3)}">${figs.join('')}</div>`);
      } else if ((CALLOUTS as readonly string[]).includes(kind)) {
        const title = box[2].trim() || calloutTitle[kind];
        out.push(`<aside class="bl-callout bl-callout--${kind}"><p class="bl-callout-title">${inline(title)}</p>${render(inner.join('\n'), [], usedIds)}</aside>`);
      } else {
        out.push(render(inner.join('\n'), headings, usedIds));
      }
      continue;
    }
    const h = line.match(/^(#{1,4}) (.+)$/);
    if (h) {
      const lvl = Math.max(2, h[1].length);
      const id = uniqueId(h[2]);
      if (lvl === 2) headings.push({ id, text: h[2].replace(/[*`=~]/g, ''), level: lvl });
      out.push(`<h${lvl} id="${id}">${inline(h[2])}</h${lvl}>`);
      i++;
      continue;
    }
    if (/^(---|\*\*\*)\s*$/.test(line)) { out.push('<hr class="bl-hr" />'); i++; continue; }
    const fig = figure(line, figures === 0 && out.length < 3);
    if (fig) { out.push(fig); figures++; i++; continue; }
    const emb = embed(line);
    if (emb) { out.push(emb); i++; continue; }
    if (/^[-*] /.test(line) || /^\d+\. /.test(line)) {
      const ordered = /^\d+\. /.test(line);
      const re = ordered ? /^\d+\. (.*)$/ : /^[-*] (.*)$/;
      const items: string[] = [];
      while (i < lines.length && re.test(lines[i])) { items.push(`<li>${inline(lines[i].match(re)![1])}</li>`); i++; }
      out.push(`<${ordered ? 'ol' : 'ul'}>${items.join('')}</${ordered ? 'ol' : 'ul'}>`);
      continue;
    }
    if (/^> /.test(line)) {
      const q: string[] = [];
      while (i < lines.length && /^> ?/.test(lines[i])) { q.push(lines[i].replace(/^> ?/, '')); i++; }
      const gh = q[0]?.match(/^\[!(NOTE|TIP|WARNING|IMPORTANT)\]\s*(.*)$/i);
      if (gh) {
        const kind = gh[1].toLowerCase();
        out.push(`<aside class="bl-callout bl-callout--${kind}"><p class="bl-callout-title">${inline(gh[2] || calloutTitle[kind])}</p>${render(q.slice(1).join('\n'), [], usedIds)}</aside>`);
      } else {
        out.push(`<blockquote><p>${inline(q.join(' '))}</p></blockquote>`);
      }
      continue;
    }
    if (/^\|/.test(line)) {
      const rows: string[][] = [];
      while (i < lines.length && /^\|/.test(lines[i])) {
        if (!/^\|[\s:|-]+\|?\s*$/.test(lines[i])) rows.push(lines[i].replace(/^\||\|\s*$/g, '').split('|').map((c) => c.trim()));
        i++;
      }
      const [head, ...body] = rows;
      if (head) out.push(`<div class="bl-table"><table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join('')}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`);
      continue;
    }
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i])) { para.push(lines[i]); i++; }
    if (!para.length) { out.push(`<p>${inline(line)}</p>`); i++; continue; } // a line that looked like a block but was not one
    out.push(`<p>${inline(para.join(' '))}</p>`);
  }
  return out.join('\n');
}

export function wordCount(md: string): number {
  return md.replace(/```[\s\S]*?```/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/@\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/[#>*`|_~=\-[\]()!:]/g, ' ').split(/\s+/).filter(Boolean).length;
}

export function renderMarkdown(md: string): string {
  return render(md, [], new Map());
}

export function renderArticle(md: string): Rendered {
  const headings: Heading[] = [];
  const html = render(md, headings, new Map());
  const words = wordCount(md);
  return { html, headings, words, minutes: Math.max(1, Math.round(words / 230)) };
}
