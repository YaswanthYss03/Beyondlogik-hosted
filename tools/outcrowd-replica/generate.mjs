/**
 * Generates the outcrowd.io replica (home page + sub-pages) from outcrowd_scrape/.
 *
 *   public/outcrowd/**                       assets (manifest.json), rewritten Webflow CSS, runtime scripts
 *   components/outcrowd/<page>/*.tsx         one JSX component per section (exact markup / text)
 *   components/outcrowd/shared/*.tsx         sections that are identical on several pages (header, footer, CTA …)
 *   components/outcrowd/<page>/data.ts       per-page <head> styles, metadata, Webflow page id, script list
 *   app/(outcrowd)/<route>/page.tsx          the routes
 *
 * Usage: node generate.mjs <repoRoot> [downloadDir]
 *   downloadDir: folder with freshly downloaded runtime scripts (see VENDOR); omit to reuse public/outcrowd/js/vendor.
 * Needs parse5 (`npm i --no-save parse5@7`). WARNING: overwrites components/outcrowd/<page>/, components/outcrowd/shared/
 * and app/(outcrowd)/**\/page.tsx — text edits made there are lost.
 */
import { parse, serialize } from 'parse5';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';

if (!process.argv.includes('--force')) {
  console.error('The generated pages have since been rewritten by hand (Beyondlogik copy, nav, sections removed).\n' +
    'Running the generator would overwrite all of that. Add --force only if you really want to start again from the scrape.');
  process.exit(1);
}
const ROOT = path.resolve(process.argv[2]);
const DL = process.argv[3] ? path.resolve(process.argv[3]) : null;
const SCRAPE = path.join(ROOT, 'outcrowd_scrape');
const PUB = path.join(ROOT, 'public/outcrowd');
const COMP = path.join(ROOT, 'components/outcrowd');
const APP = path.join(ROOT, 'app/(outcrowd)');
const BASE = '/outcrowd';
const mk = (d) => fs.mkdirSync(d, { recursive: true });
const rmrf = (d) => fs.rmSync(d, { recursive: true, force: true });
const hash = (s) => crypto.createHash('sha1').update(s).digest('hex').slice(0, 8);

const BLOG_POSTS = [
  'how-to-make-your-b2b-saas-brand-visually-recognizable',
  'from-confusing-ux-to-market-traction-redesigning-a-complex-b2b-saas',
  'crypto-product-design-in-the-ai-era-how-to-build-trust-before-users-connect-a-wallet',
];
const PAGES = [
  { key: 'home', route: '', files: ['code/homepage-original.html'] },
  { key: 'cases', route: 'cases', files: ['code/pages/cases.html'] },
  { key: 'services', route: 'services', files: ['code/pages/services.html'] },
  {
    key: 'blog', route: 'blog', files: ['code/pages/blog.html', ...[2, 3, 4, 5, 6, 7, 8, 9].map((n) => `code/pages/blog_page_${n}.html`)],
    variantParam: '57610b54_page',
  },
  { key: 'about-us', route: 'about-us', files: ['code/pages/about-us.html'] },
  { key: 'contact-us', route: 'contact-us', files: ['code/pages/contact-us.html'] },
  { key: 'branding-page', route: 'branding-page', files: ['code/pages/branding-page.html'] },
  { key: 'design-page', route: 'design-page', files: ['code/pages/design-page.html'] },
  { key: 'development-page', route: 'development-page', files: ['code/pages/development-page.html'] },
  ...BLOG_POSTS.map((slug, i) => ({ key: `blog-posts/${slug}`, route: `blog/${slug}`, files: [`code/pages/blog_${slug}.html`] })),
];

/* ───────────── 1. assets ───────────── */
const manifest = JSON.parse(fs.readFileSync(path.join(SCRAPE, 'manifest.json'), 'utf8'));
const urlMap = new Map();
for (const a of manifest) {
  const dst = path.join(PUB, a.folder, a.file);
  if (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(path.join(SCRAPE, a.folder, a.file)).size) {
    mk(path.dirname(dst));
    fs.copyFileSync(path.join(SCRAPE, a.folder, a.file), dst);
  }
  urlMap.set(a.url, `${BASE}/${a.folder}/${a.file}`);
}
mk(path.join(PUB, 'audio'));
fs.copyFileSync(path.join(SCRAPE, 'audio/click_min.mp3'), path.join(PUB, 'audio/click_min.mp3'));
urlMap.set('https://dl.dropboxusercontent.com/s/03lxlbaek2ye22m/click_min.mp3', `${BASE}/audio/click_min.mp3`);
urlMap.set('https://d3e54v103j8qbb.cloudfront.net/img/background-image.svg', `${BASE}/images/background-image.svg`);
urlMap.set('https://d3e54v103j8qbb.cloudfront.net/static/custom-checkbox-checkmark.589d534424.svg', `${BASE}/images/custom-checkbox-checkmark.589d534424.svg`);
if (DL) for (const f of ['background-image.svg', 'custom-checkbox-checkmark.589d534424.svg']) fs.copyFileSync(path.join(DL, f), path.join(PUB, 'images', f));

// runtime libraries: the same files/versions the original loads from CDNs
const VENDOR = {
  'https://d3e54v103j8qbb.cloudfront.net/js/jquery-3.5.1.min.dc5e7f18c8.js?site=667a7576e7e7ef3ba89b3f2a': 'jquery-3.5.1.min.js',
  'https://cdn.prod.website-files.com/667a7576e7e7ef3ba89b3f2a/js/webflow.schunk.f2efb3c5440a81cf.js': 'webflow.schunk.f2efb3c5440a81cf.js',
  'https://cdn.prod.website-files.com/667a7576e7e7ef3ba89b3f2a/js/webflow.schunk.905be2c09f8db3a4.js': 'webflow.schunk.905be2c09f8db3a4.js',
  'https://cdn.prod.website-files.com/667a7576e7e7ef3ba89b3f2a/js/webflow.46ca6895.f3f60b4890b4e2cb.js': 'webflow.46ca6895.f3f60b4890b4e2cb.js',
  'https://cdn.jsdelivr.net/gh/athlonstudio/webflow-lottie-lazy-loader@2.4/src/lottieLazyLoading.min.js': 'lottieLazyLoading.min.js',
  'https://cdn.jsdelivr.net/gh/studio-freight/lenis@1.0.23/bundled/lenis.min.js': 'lenis.min.js',
  'https://unpkg.com/split-type': 'split-type.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.11.4/gsap.min.js': 'gsap.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.11.5/gsap.min.js': 'gsap-3.11.5.min.js',
  'https://cdnjs.cloudflare.com/ajax/libs/gsap/3.11.4/ScrollTrigger.min.js': 'ScrollTrigger.min.js',
  'https://cdn.jsdelivr.net/npm/swiper@8/swiper-bundle.min.js': 'swiper-bundle.min.js',
  'https://cdn.jsdelivr.net/npm/@finsweet/cookie-consent@1/fs-cc.js': 'fs-cc.js',
  'https://cdn.jsdelivr.net/npm/@finsweet/attributes-cmsload@1/cmsload.js': 'cmsload.js',
  'https://cdn.jsdelivr.net/npm/@finsweet/attributes-cmsfilter@1/cmsfilter.js': 'cmsfilter.js',
  'https://cdn.jsdelivr.net/npm/@finsweet/attributes-selectcustom@1/selectcustom.js': 'selectcustom.js',
};
const FINSWEET_MODULES = ['attributes-animation@1/animation.esm.js', 'attributes-cmscore@1/cmscore.js'];
mk(path.join(PUB, 'js/vendor/finsweet'));
if (DL) {
  for (const f of new Set(Object.values(VENDOR))) fs.copyFileSync(path.join(DL, f), path.join(PUB, 'js/vendor', f));
  for (const f of FINSWEET_MODULES) { mk(path.dirname(path.join(PUB, 'js/vendor/finsweet', f))); fs.copyFileSync(path.join(DL, 'finsweet', f), path.join(PUB, 'js/vendor/finsweet', f)); }
}
// Finsweet attributes import their helper modules from jsDelivr at runtime → serve them locally
for (const f of ['cmsload.js', 'cmsfilter.js', 'selectcustom.js', ...FINSWEET_MODULES.map((m) => 'finsweet/' + m)]) {
  const p = path.join(PUB, 'js/vendor', f);
  if (!fs.existsSync(p)) continue;
  fs.writeFileSync(p, fs.readFileSync(p, 'utf8').split('https://cdn.jsdelivr.net/npm/@finsweet/attributes-').join(`${BASE}/js/vendor/finsweet/attributes-`));
}

const sortedUrls = [...urlMap.keys()].sort((a, b) => b.length - a.length);
const rewrite = (s) => {
  for (const u of sortedUrls) {
    const to = urlMap.get(u);
    s = s.split(u).join(to);
    if (u.includes('&')) s = s.split(u.replace(/&/g, '&amp;')).join(to);
    if (/[()]/.test(u)) s = s.split(u.replace(/([()])/g, '\\$1')).join(to); // CSS-escaped parens
    if (/[ ()]/.test(u)) s = s.split(encodeURI(u).replace(/%25/g, '%')).join(to);
  }
  return s;
};

mk(path.join(PUB, 'css'));
const css = rewrite(fs.readFileSync(path.join(SCRAPE, 'code/webflow-main.css'), 'utf8'));
fs.writeFileSync(path.join(PUB, 'css/webflow.css'), css);
const cssLeft = css.match(/https?:\/\/(cdn\.prod\.website-files|d3e54v103j8qbb)[^)"'\s]*/g);
if (cssLeft) console.warn('CSS URLs not localised:', cssLeft);

/* ───────────── 2. helpers ───────────── */
const attr = (n, k) => (n.attrs || []).find((a) => a.name === k)?.value;
const classes = (n) => (attr(n, 'class') || '').split(/\s+/).filter(Boolean);
const hasClass = (n, c) => classes(n).includes(c);
const text = (n) => (n.childNodes || []).map((c) => c.value || '').join('');
const kids = (n) => (n.childNodes || []).filter((c) => c.tagName);

/* ───────────── 3. scripts ───────────── */
const DROP = [
  /webfont\.js/, /WebFont\.load/, /contentsquare/, /luckyorange/, /googletagmanager/, /pagesense/,
  /salesiq|zohopublic|ma\.zoho\.|crm\.zoho\.|\$zoho/, // Zoho analytics / chat (NOT the contact form, which is patched below)
  /_linkedin_partner_id/, /lintrk/, /zcga\.js/, /challenges\.cloudflare\.com\/turnstile/,
];
rmrf(path.join(PUB, 'js/inline'));
mk(path.join(PUB, 'js/inline'));
const SLUGS = [
  [/preloaderClicked/, 'preloader-session'], [/\.nav_link-c'\)/, 'nav-button-explode'], [/\.social-footer'\)/, 'social-explode'],
  [/updateNavStyles/, 'nav-theme'], [/toggleLogoStyles/, 'burger-logo'], [/header-btn-wrap/, 'nav-collapse'],
  [/checkHeight/, 'stages-height'], [/--mouse-x/, 'card-spotlight'], [/callButton/, 'calendly-call-button'],
  [/\.nav_link-cta/, 'cta-button-explode'], [/magnets2|magnet/, 'magnet'], [/utmFields/, 'utm-params'], [/new Lenis/, 'lenis'],
  [/checkScaleAndSetOpacity/, 'explode-opacity'], [/\.button-main'/, 'button-main-explode'], [/button-main-text-white-big/, 'button-white-big-explode'],
  [/button-main-text-white\]/, 'button-white-explode'], [/SplitType/, 'char-reveal'], [/new Swiper/, 'swiper'], [/new Audio/, 'click-sound'],
  [/showreal-home/, 'showreel-resize'], [/movingText/, 'text-sweep'], [/first-line-testimoniall/, 'clutch-heading'],
  [/contactForm/, 'contact-form'], [/gsap\./, 'gsap'], [/IntersectionObserver/, 'observer'], [/addEventListener\(['"]scroll/, 'scroll'],
];
const slugOf = (code) => (SLUGS.find(([re]) => re.test(code)) || [0, 'inline'])[1];
const inlineFiles = new Set();
const FORM_STUB = `/* outcrowd replica: the original sends this form to Outcrowd's CRM (a Netlify function) behind Cloudflare
   Turnstile. Submission is disabled here so no visitor data leaves the site — connect your own endpoint instead. */
function __ocFormDisabled() {
  console.info('[outcrowd replica] form submission is disabled - nothing was sent');
  return Promise.reject(new Error('form submission disabled in the replica'));
}
`;
function patchInline(code) {
  if (code.includes('webflow-to-zoho.netlify.app')) {
    code = code.replace(/if \(!captchaToken\) \{[\s\S]*?return;\s*\}/, '/* replica: Turnstile check removed */');
    code = code.replace(/fetch\(\s*"https:\/\/webflow-to-zoho\.netlify\.app[^"]*"\s*,/, '__ocFormDisabled(');
    if (code.includes('webflow-to-zoho')) throw new Error('form endpoint not patched');
    code = code.replace('console.error("Send Fail:", err);', 'console.warn("Send Fail:", err);'); // no dev-overlay error for the disabled submit
    code = FORM_STUB + code;
  }
  return rewrite(code);
}
function collectScripts(doc) {
  const head = doc.childNodes.find((n) => n.nodeName === 'html').childNodes.find((n) => n.nodeName === 'head');
  const list = [];
  let wMod = '';
  (function walk(n) {
    if (n.nodeName === 'script') {
      const src = attr(n, 'src');
      const t = text(n);
      if (src) {
        const clean = src.replace(/[“”]/g, '').trim();
        if (DROP.some((re) => re.test(clean))) return;
        if (VENDOR[clean]) {
          const s = { src: `${BASE}/js/vendor/${VENDOR[clean]}` };
          if (n.attrs.some((a) => a.name === 'defer')) s.defer = true;
          if (n.attrs.some((a) => a.name === 'async')) s.async = true;
          const extra = Object.fromEntries(n.attrs.filter((a) => a.name.startsWith('fs-')).map((a) => [a.name, a.value]));
          if (Object.keys(extra).length) s.attrs = extra;
          list.push(s);
        } else if (/calendly/.test(clean)) list.push({ src: clean, async: true });
        else console.warn('unknown external script', clean);
        return;
      }
      const type = attr(n, 'type');
      if (type && type !== 'text/javascript') return; // consent-gated analytics
      if (!t.includes('webflow-to-zoho') && DROP.some((re) => re.test(t))) return;
      if (!t.trim()) return;
      if (/w-mod-/.test(t) && n.parentNode === head) { wMod = t.trim(); return; }
      const code = patchInline(t.replace(/^\n+/, '').replace(/\s+$/, '') + '\n');
      const name = `${slugOf(code)}-${hash(code)}.js`;
      if (!inlineFiles.has(name)) { fs.writeFileSync(path.join(PUB, 'js/inline', name), code); inlineFiles.add(name); }
      list.push({ src: `${BASE}/js/inline/${name}` });
      return;
    }
    (n.childNodes || []).forEach(walk);
  })(doc);
  return { scripts: [...list.filter((s) => !s.defer), ...list.filter((s) => s.defer)], wMod };
}

/* ───────────── 4. HTML → JSX ───────────── */
const ATTR = {
  class: 'className', for: 'htmlFor', tabindex: 'tabIndex', srcset: 'srcSet', crossorigin: 'crossOrigin', autoplay: 'autoPlay',
  playsinline: 'playsInline', readonly: 'readOnly', maxlength: 'maxLength', minlength: 'minLength', colspan: 'colSpan', rowspan: 'rowSpan',
  frameborder: 'frameBorder', allowfullscreen: 'allowFullScreen', datetime: 'dateTime', enctype: 'encType', autocomplete: 'autoComplete',
  spellcheck: 'spellCheck', referrerpolicy: 'referrerPolicy', fetchpriority: 'fetchPriority', novalidate: 'noValidate', accesskey: 'accessKey',
  contenteditable: 'contentEditable', inputmode: 'inputMode', enterkeyhint: 'enterKeyHint',
  itemprop: 'itemProp', itemscope: 'itemScope', itemtype: 'itemType', srcdoc: 'srcDoc', cellpadding: 'cellPadding', cellspacing: 'cellSpacing',
};
const KNOWN = new Set(['id', 'class', 'style', 'href', 'src', 'alt', 'title', 'role', 'type', 'name', 'target', 'rel', 'loading', 'sizes', 'width',
  'height', 'lang', 'dir', 'placeholder', 'action', 'method', 'for', 'tabindex', 'value', 'checked', 'selected', 'disabled', 'required', 'autoplay',
  'muted', 'loop', 'playsinline', 'poster', 'preload', 'controls', 'async', 'defer', 'crossorigin', 'integrity', 'download', 'hidden', 'colspan',
  'rowspan', 'srcset', 'maxlength', 'minlength', 'min', 'max', 'step', 'pattern', 'autocomplete', 'multiple', 'accept', 'allow', 'allowfullscreen',
  'frameborder', 'scrolling', 'datetime', 'content', 'charset', 'media', 'label', 'open', 'wrap', 'rows', 'cols', 'readonly', 'spellcheck',
  'draggable', 'contenteditable', 'start', 'reversed', 'span', 'headers', 'scope', 'form', 'list', 'enctype', 'novalidate', 'referrerpolicy',
  'fetchpriority', 'decoding', 'inputmode', 'enterkeyhint', 'accesskey', 'itemprop', 'itemscope', 'itemtype', 'sandbox', 'srcdoc', 'cellpadding',
  'cellspacing', 'translate', 'nonce', 'xmlns']);
const BOOL = new Set(['autoplay', 'muted', 'loop', 'playsinline', 'async', 'defer', 'hidden', 'disabled', 'required', 'multiple', 'selected', 'checked',
  'open', 'allowfullscreen', 'novalidate', 'readonly', 'itemscope', 'controls', 'reversed']);
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr']);
const jsxStr = (v) => (/^[^"&{}<>\\\n]*$/.test(v) ? `"${v}"` : `{${JSON.stringify(v)}}`);
const jsxText = (v) => (/^[^&{}<>\n\r\t]*$/.test(v) && v.trim() === v && v.length ? v : `{${JSON.stringify(v)}}`);
const styleObj = (s) => {
  const parts = [];
  for (const decl of s.split(/;(?![^(]*\))/)) {
    const p = decl.trim(); if (!p) continue;
    const i = p.indexOf(':'); if (i < 0) continue;
    let k = p.slice(0, i).trim(); const v = p.slice(i + 1).trim();
    if (k.startsWith('--')) { parts.push(`${JSON.stringify(k)}: ${JSON.stringify(v)}`); continue; }
    k = k.toLowerCase();
    if (k.startsWith('-ms-')) k = 'ms-' + k.slice(4);
    else if (k.startsWith('-')) k = k.slice(1).replace(/^./, (c) => c.toUpperCase());
    k = k.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    parts.push(`${k}: ${JSON.stringify(v)}`);
  }
  return `{{ ${parts.join(', ')} }}`;
};
const svgAttr = (name) => {
  if (name === 'class') return 'className';
  if (name.startsWith('data-') || name.startsWith('aria-')) return name;
  if (name === 'xlink:href') return 'xlinkHref';
  if (name === 'xml:space') return 'xmlSpace';
  if (name === 'xmlns:xlink') return 'xmlnsXlink';
  return name.replace(/[-:]([a-z])/g, (_, c) => c.toUpperCase());
};

function attrsJsx(n) {
  const out = []; const spread = {};
  const isSvg = n.namespaceURI === 'http://www.w3.org/2000/svg';
  for (const a of n.attrs) {
    if (a.name === 'style') { out.push(`style=${styleObj(a.value)}`); continue; }
    if (/^on[a-z]+$/.test(a.name)) { out.push(`data-oc-${a.name}=${jsxStr(a.value)}`); continue; } // restored by the runtime
    if (isSvg) { out.push(`${svgAttr(a.name)}=${jsxStr(a.value)}`); continue; }
    if (n.tagName === 'option' && a.name === 'selected') continue; // → <select defaultValue>
    if (n.tagName === 'textarea' && a.name === 'value') continue;
    let name = ATTR[a.name] || a.name;
    if (n.tagName === 'input' && a.name === 'value') name = 'defaultValue';
    if (n.tagName === 'input' && a.name === 'checked') { out.push('defaultChecked'); continue; }
    if (BOOL.has(a.name)) { out.push(name); continue; }
    if (!a.name.includes('-') && !KNOWN.has(a.name)) { spread[a.name] = a.value; continue; } // custom hooks (animate, scroll …)
    out.push(`${name}=${jsxStr(a.value)}`);
  }
  if (n.tagName === 'select') {
    const sel = kids(n).find((o) => o.tagName === 'option' && o.attrs.some((a) => a.name === 'selected'));
    if (sel) out.push(`defaultValue=${jsxStr(attr(sel, 'value') ?? text(sel))}`);
  }
  if (Object.keys(spread).length) out.push(`{...${JSON.stringify(spread)}}`);
  return out;
}
function stripScripts(n) {
  return { ...n, childNodes: (n.childNodes || []).filter((c) => c.nodeName !== 'script' && c.nodeName !== 'noscript').map((c) => (c.tagName ? stripScripts(c) : c)) };
}
function toJsx(n, ind) {
  const pad = '  '.repeat(ind);
  if (n.nodeName === '#text') return pad + jsxText(n.value);
  if (n.nodeName === '#comment' || n.nodeName === 'script' || n.nodeName === 'noscript') return null;
  const tag = n.tagName;
  const a = attrsJsx(n);
  const open = (extra = []) => `<${tag}${[...a, ...extra].length ? ' ' + [...a, ...extra].join(' ') : ''}`;
  // raw-HTML islands: Webflow embeds, inline SVG, <style>, and parents of <video> (React would drop the \`muted\`
  // attribute from server HTML, which blocks autoplay)
  if (hasClass(n, 'w-embed') || tag === 'svg' || tag === 'style' || kids(n).some((k) => k.tagName === 'video')) {
    const inner = serialize(stripScripts(n));
    return `${pad}${open(inner.trim() ? [`dangerouslySetInnerHTML={{ __html: ${JSON.stringify(inner)} }}`] : [])} />`;
  }
  if (tag === 'textarea') { const v = text(n); return `${pad}${open(v ? [`defaultValue=${jsxStr(v)}`] : [])} />`; }
  if (VOID.has(tag)) return `${pad}${open()} />`;
  const ch = (n.childNodes || []).map((c) => toJsx(c, ind + 1)).filter((x) => x !== null);
  if (!ch.length) return `${pad}${open()} />`;
  if (ch.length === 1 && n.childNodes.filter((c) => c.nodeName !== '#comment').length === 1 && n.childNodes.find((c) => c.nodeName !== '#comment').nodeName === '#text') return `${pad}${open()}>${ch[0].trim()}</${tag}>`;
  return `${pad}${open()}>\n${ch.join('\n')}\n${pad}</${tag}>`;
}

/* ───────────── 5. sections ───────────── */
const NAME_RULES = [
  [(n) => attr(n, 'id') === 'preloader', 'Preloader'], [(n) => hasClass(n, 'light') && n.tagName === 'img', 'Light'],
  [(n) => hasClass(n, 'nav-wrap'), 'Nav'], [(n) => n.tagName === 'header' && hasClass(n, 'header-new'), 'Header'],
  [(n) => hasClass(n, 'hero-height-new'), 'Hero'], [(n) => hasClass(n, 'bg-dark') && hasClass(n, 'cards'), 'Stats'],
  [(n) => hasClass(n, 'case--new-heading-wrap'), 'StagesHeading'], [(n) => hasClass(n, 'is-cases-new'), 'Stages'],
  [(n) => hasClass(n, 'is-cases'), 'Services'], [(n) => hasClass(n, 'is-clients'), 'Clients'], [(n) => hasClass(n, 'is-testimonial'), 'Testimonials'],
  [(n) => hasClass(n, 'bg-style'), 'AwardsNews'], [(n) => hasClass(n, 'is-faq'), 'Faq'], [(n) => hasClass(n, 'is-cta'), 'Cta'],
  [(n) => hasClass(n, 'contact-book-a-call'), 'BookACall'], [(n) => n.tagName === 'footer', 'Footer'], [(n) => hasClass(n, 'global-styles') || (hasClass(n, 'w-embed') && kids(n).length > 0 && kids(n).every((k) => k.tagName === 'style')), 'GlobalStyles'],
  [(n) => hasClass(n, 'cookies'), 'Cookies'],
];
const GENERIC = new Set(['section', 'w-embed', 'w-script', 'hide', 'container', 'dark', 'home', 'none', 'hidden', 'white', 'black']);
const pascal = (s) => s.replace(/(^|[^a-zA-Z0-9])([a-zA-Z0-9])/g, (_, __, c) => c.toUpperCase()).replace(/^(\d)/, 'S$1');
function nameOf(n) {
  for (const [t, name] of NAME_RULES) if (t(n)) return name;
  const c = classes(n).find((x) => !GENERIC.has(x) && !/^w-/.test(x) && !/^_\d+$/.test(x));
  if (c) return pascal(c);
  if (attr(n, 'id')) return pascal(attr(n, 'id'));
  return pascal(n.tagName);
}
const isMain = (n) => n.tagName === 'main' || hasClass(n, 'main');

/** Splits a page body into a layout tree: wrappers stay inline in the page, everything else becomes a section component. */
function layout(body) {
  const items = [];
  for (const c of kids(body)) {
    if (['script', 'noscript', 'style', 'link'].includes(c.tagName)) continue;
    if (kids(c).length >= 2 && (hasClass(c, 'page-wrapper') || body.childNodes.filter((x) => x.tagName && !['script', 'noscript'].includes(x.tagName)).length <= 3)) {
      items.push({ wrap: c, children: kids(c).filter((g) => !['script', 'noscript'].includes(g.tagName)).map((g) => (isMain(g) && kids(g).length >= 2 ? { wrap: g, children: kids(g).filter((x) => !['script', 'noscript'].includes(x.tagName)).map((x) => ({ node: x })) } : { node: g })) });
    } else items.push({ node: c });
  }
  return items;
}

/* ───────────── 6. pages ───────────── */
const sectionBodies = new Map(); // body → { names:Set, pages:Set }
const pageData = [];
let wModJs = '';
for (const pg of PAGES) {
  const variants = pg.files.map((f) => {
    const doc = parse(rewrite(fs.readFileSync(path.join(SCRAPE, f), 'utf8')));
    const htmlEl = doc.childNodes.find((n) => n.nodeName === 'html');
    const head = htmlEl.childNodes.find((n) => n.nodeName === 'head');
    const body = htmlEl.childNodes.find((n) => n.nodeName === 'body');
    return { doc, htmlEl, head, body, tree: layout(body) };
  });
  const v0 = variants[0];
  const { scripts, wMod } = collectScripts(v0.doc);
  if (wMod) wModJs = wMod;
  const head = v0.head;
  const metaBy = (pred) => attr(head.childNodes.find((n) => n.nodeName === 'meta' && pred(n)) || { attrs: [] }, 'content');
  const htmlAttrs = Object.fromEntries(v0.htmlEl.attrs.filter((a) => !['lang', 'data-wf-domain', 'data-wf-site'].includes(a.name)).map((a) => [a.name, a.value]));
  const data = {
    meta: {
      title: text(head.childNodes.find((n) => n.nodeName === 'title') || { childNodes: [] }),
      description: metaBy((n) => attr(n, 'name') === 'description'),
      ogTitle: metaBy((n) => attr(n, 'property') === 'og:title'), ogDescription: metaBy((n) => attr(n, 'property') === 'og:description'),
      ogImage: metaBy((n) => attr(n, 'property') === 'og:image'),
    },
    headStyles: head.childNodes.filter((n) => n.nodeName === 'style').map((n) => text(n)),
    runtime: { htmlAttrs, scripts },
  };
  // section components (per variant), keyed by content so identical sections are shared
  const nameCount = {};
  const used = [];
  const renderTree = (items, ind, vi) => items.map((it) => {
    const pad = '  '.repeat(ind);
    if (it.wrap) {
      const a = attrsJsx(it.wrap);
      return `${pad}<${it.wrap.tagName}${a.length ? ' ' + a.join(' ') : ''}>\n${renderTree(it.children, ind + 1, vi).join('\n')}\n${pad}</${it.wrap.tagName}>`;
    }
    const bodyJsx = toJsx(it.node, 2);
    if (bodyJsx === null) return '';
    const base = nameOf(it.node);
    const slot = `${base}#${(it.slotIndex ??= (nameCount[base + vi] = (nameCount[base + vi] || 0) + 1))}`;
    const entry = sectionBodies.get(bodyJsx) || { names: new Set(), pages: new Set(), body: bodyJsx };
    entry.names.add(base); entry.pages.add(pg.key); sectionBodies.set(bodyJsx, entry);
    used.push({ vi, slot, body: bodyJsx });
    return `${pad}{{SLOT:${slot}}}`;
  }).filter(Boolean);
  const layouts = variants.map((v, vi) => renderTree(v.tree, 3, vi).join('\n'));
  if (new Set(layouts.map((l) => l)).size > 1) console.warn(pg.key, 'variant layouts differ');
  pageData.push({ pg, data, layout: layouts[0], used, nVariants: variants.length });
}

// decide component names / locations
rmrf(path.join(COMP, 'shared'));
for (const pg of PAGES) rmrf(path.join(COMP, pg.key));
for (const f of fs.readdirSync(COMP)) if (/\.tsx$/.test(f) && !['Runtime.tsx', 'HeadStyles.tsx'].includes(f)) fs.rmSync(path.join(COMP, f));
for (const f of ['head.ts', 'scripts.ts']) rmrf(path.join(COMP, f));
mk(path.join(COMP, 'shared'));
const sharedNames = new Set();
const compFor = new Map(); // body → { importPath, name }
const pickName = (set, base) => { let n = base, i = 2; while (set.has(n)) n = base + i++; set.add(n); return n; };
for (const [body, e] of sectionBodies) {
  if (e.pages.size < 2) continue;
  const name = pickName(sharedNames, [...e.names][0]);
  compFor.set(body, { name, importPath: `@/components/outcrowd/shared/${name}`, file: path.join(COMP, 'shared', name + '.tsx'), pages: [...e.pages] });
}
const header = (doc) => `/* eslint-disable */
// ${doc}
// Generated from the original outcrowd.io markup (tools/outcrowd-replica/generate.mjs): classes, data-w-id anchors used by the
// Webflow interaction engine and initial inline styles are kept exactly.
`;
const writeComp = (c, body) => fs.writeFileSync(c.file, `${header(c.doc)}export default function ${c.name}() {
  return (
    <>
${body}
    </>
  );
}
`);
for (const [body, c] of compFor) writeComp({ ...c, doc: `Shared section, used on: ${c.pages.map((k) => '/' + PAGES.find((p) => p.key === k).route).join(', ')}` }, body);

const routes = [];
for (const { pg, data, layout: lay, used, nVariants } of pageData) {
  const dir = path.join(COMP, pg.key); mk(dir);
  const names = new Set(sharedNames);
  const imports = new Map(); // name → path
  const slotComp = {}; // slot → [component name per variant]
  for (const u of used) {
    let c = compFor.get(u.body);
    if (!c) {
      const base = [...sectionBodies.get(u.body).names][0] + (nVariants > 1 && u.vi > 0 ? `Page${u.vi + 1}` : '');
      const name = pickName(names, base);
      c = { name, importPath: `@/components/outcrowd/${pg.key}/${name}`, file: path.join(dir, name + '.tsx') };
      compFor.set(u.body, c);
      writeComp({ ...c, doc: `/${pg.route}${nVariants > 1 ? ` (list page ${u.vi + 1})` : ''}` }, u.body);
    } else if (!c.importPath.includes('/shared/') && !c.importPath.includes(`/${pg.key}/`)) throw new Error('cross-page non-shared component');
    imports.set(c.name, c.importPath);
    (slotComp[u.slot] ||= [])[u.vi] = c.name;
  }
  fs.writeFileSync(path.join(dir, 'data.ts'), `// Generated: <head> content, metadata and scripts of https://www.outcrowd.io/${pg.route} (analytics removed).
import type { OcPageData } from '@/components/outcrowd/types';
export const data: OcPageData = ${JSON.stringify(data, null, 2)};
`);
  // page route
  const varied = Object.entries(slotComp).filter(([, arr]) => new Set(arr).size > 1);
  let body = lay;
  for (const [slot, arr] of Object.entries(slotComp)) {
    body = body.replace(`{{SLOT:${slot}}}`, new Set(arr).size > 1 ? `<${'V_' + pascal(slot.replace('#', ''))} />` : `<${arr[0]} />`);
  }
  const variantDecls = varied.map(([slot, arr]) => `  const ${'V_' + pascal(slot.replace('#', ''))} = [${arr.join(', ')}][page - 1] ?? ${arr[0]};`).join('\n');
  const isDyn = nVariants > 1;
  const routeDir = path.join(APP, pg.route); mk(routeDir);
  fs.writeFileSync(path.join(routeDir, 'page.tsx'), `// Generated by tools/outcrowd-replica/generate.mjs — https://www.outcrowd.io/${pg.route}
import OutcrowdRuntime from '@/components/outcrowd/Runtime';
import HeadStyles from '@/components/outcrowd/HeadStyles';
import { pageMetadata } from '@/components/outcrowd/metadata';
import { data } from '@/components/outcrowd/${pg.key}/data';
${[...imports].map(([n, p]) => `import ${n} from '${p}';`).join('\n')}

export const metadata = pageMetadata(data.meta);

export default ${isDyn ? 'async ' : ''}function Page(${isDyn ? `{ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }` : ''}) {
${isDyn ? `  // Webflow CMS pagination (?${pg.variantParam}=N), fetched by Finsweet CMS Load for "View more"
  const page = Number((await searchParams)[${JSON.stringify(pg.variantParam)}]) || 1;
${variantDecls}
` : ''}  return (
    <>
      <HeadStyles styles={data.headStyles} />
${body}
      <OutcrowdRuntime {...data.runtime} />
    </>
  );
}
`);
  routes.push('/' + pg.route);
}
fs.writeFileSync(path.join(COMP, 'wmod.ts'), `// Generated: Webflow's head snippet that adds html.w-mod-js / w-mod-touch before first paint.\nexport const wModJs = ${JSON.stringify(wModJs)};\n`);
console.log('routes:', routes.join(' '));
console.log('shared components:', [...sharedNames].join(', '));
console.log('inline scripts:', inlineFiles.size);
// leftovers: absolute Webflow CDN URLs still in generated code
const left = new Set();
for (const d of [COMP, APP]) (function w(p) { for (const f of fs.readdirSync(p)) { const q = path.join(p, f); if (fs.statSync(q).isDirectory()) w(q); else for (const m of fs.readFileSync(q, 'utf8').matchAll(/https?:\/\/(cdn\.prod\.website-files\.com|dl\.dropboxusercontent\.com)[^"'\s)\\]*/g)) left.add(m[0]); } })(d);
if (left.size) console.warn('URLs not localised:', [...left].slice(0, 20));

// Beyondlogik branding (logo, name, contact, Sirpi nav link) on top of the exact replica — see brand.mjs
const { pathToFileURL } = await import('url');
const { applyBrand } = await import(pathToFileURL(path.join(ROOT, 'tools/outcrowd-replica/brand.mjs')).href);
console.log('brand:', JSON.stringify(applyBrand(ROOT)));
