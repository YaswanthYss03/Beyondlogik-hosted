/**
 * Beyondlogik brand layer for the generated outcrowd.io replica (idempotent — run after generate.mjs; generate.mjs calls it).
 *
 *   node tools/outcrowd-replica/brand.mjs .
 *
 * What it changes (in components/outcrowd/**, public/outcrowd/js/inline/*):
 *  - logo: the Outcrowd logo Lotties (nav, preloader, About hero) → public/brand/beyondlogik-logo.json, built here from
 *    public/img/logo-mark-168.webp (frame 0 = the logo at rest, so Webflow's hover / preloader playback shows a pulse)
 *  - name: "Outcrowd" → "Beyondlogik" in titles/meta, headings, the company's own copy and the copyright line.
 *    NOT changed on purpose (they state facts about Outcrowd or quote real people): client testimonials, "Outcrowd partnered
 *    with / transformed <client>" case texts, and the blog list items / article texts written by Outcrowd.
 *  - contact: email, social links, office address/phone (from BRAND below); "Book a call" opens BRAND.bookCall instead of
 *    Outcrowd's Calendly; the social-preview image
 *  - nav: a "Sirpi" link (→ /studio) after "About us", desktop and mobile; the nav pill is widened to fit it
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

export const BRAND = {
  name: 'Beyondlogik',
  email: 'hello@beyondlogik.com', // lib/content.ts → brand.email
  copyright: 'Copyright © 2026 Beyondlogik. All rights reserved.',
  bookCall: '/contact-us', // was a Calendly popup with Outcrowd's calendar
  social: { dribbble: '#', behance: '#', instagram: '#', x: '#', linkedin: '#' }, // lib/content.ts → social (placeholders)
  logo: 'public/img/logo-mark-168.webp',
  sirpi: { label: 'Sirpi', href: '/studio' },
  // office shown on /contact-us and in every footer (was Outcrowd's Lewes, Delaware office) — lib/content.ts → contact (placeholders)
  office: { city: 'City', street: 'Your street address', region: 'City, Country', footer: 'City - Country', mapsHref: '#',
    phone: '+00 000 000 0000', phoneHref: 'tel:+000000000000' },
  ogImage: '/brand/og-beyondlogik.png', // social-preview image (Outcrowd's Opengraph.png with the Beyondlogik logo)
};

// Text that states facts about Outcrowd or quotes real people: kept as written.
const PROTECTED = [/[^.!?<>"]*paths crossed with Outcrowd[^.!?<>"]*[.!?]?/g, /Outcrowd (?:has )?partnered with/g, /Outcrowd transformed/g];
// Folders whose list items / articles were written by Outcrowd: only the page heading is renamed there.
const ARTICLE_DIRS = ['blog', 'blog-posts'];

function replaceOutsideProtected(s, from, to) {
  const keep = [];
  let tmp = s;
  for (const re of PROTECTED) tmp = tmp.replace(re, (m) => { keep.push(m); return `\u0000${keep.length - 1}\u0000`; });
  tmp = tmp.split(from).join(to);
  return tmp.replace(/\u0000(\d+)\u0000/g, (_, i) => keep[+i]);
}

/** CW × CH = canvas: 200 × 200 leaves room for the overshoot (nav). The canvas must match the slot's shape — the preloader's logo
 *  mask is 173 × 118 with overflow hidden (made for Outcrowd's wide logo) → 293 × 200 — and a bigger canvas draws the 168 px image
 *  smaller in big slots (the About hero is ~634 px wide: canvas 380 → the logo renders ~280 px instead of a blurry ~530 px). */
function logoLottie(root, CW = 200, CH = CW) {
  const img = fs.readFileSync(path.join(root, BRAND.logo));
  const W = 168, H = 175; // image size
  const ease = (n) => ({ i: { x: Array(n).fill(0.4), y: Array(n).fill(1) }, o: { x: Array(n).fill(0.6), y: Array(n).fill(0) } });
  const kf = (t, s, n) => ({ t, s, ...ease(n) });
  const scale = [[0, 100], [10, 90], [24, 108], [36, 97], [46, 102], [60, 100]];
  const rot = [[0, 0], [10, -6], [24, 4], [36, -1], [60, 0]];
  return {
    v: '5.7.4', fr: 30, ip: 0, op: 60, w: CW, h: CH, nm: 'Beyondlogik logo', ddd: 0,
    assets: [{ id: 'logo', w: W, h: H, u: '', p: 'data:image/webp;base64,' + img.toString('base64'), e: 1 }],
    layers: [{
      ddd: 0, ind: 1, ty: 2, nm: 'logo', refId: 'logo', sr: 1, ao: 0, ip: 0, op: 60, st: 0, bm: 0,
      ks: {
        o: { a: 0, k: 100 },
        r: { a: 1, k: rot.map(([t, v], i) => (i === rot.length - 1 ? { t, s: [v] } : kf(t, [v], 1))) },
        p: { a: 0, k: [CW / 2, CH / 2, 0] },
        a: { a: 0, k: [W / 2, H / 2, 0] },
        s: { a: 1, k: scale.map(([t, v], i) => (i === scale.length - 1 ? { t, s: [v, v, 100] } : kf(t, [v, v, 100], 3))) },
      },
    }],
  };
}

const sirpiDesktop = (pad) => `${pad}<a internal-link="" href="${BRAND.sirpi.href}" className="footer-link w-inline-block">
${pad}  <div className="footer-flip-hover">
${pad}    <div className="footer-nav-link nav">${BRAND.sirpi.label}</div>
${pad}    <div className="footer-nav-link hover">${BRAND.sirpi.label}</div>
${pad}  </div>
${pad}</a>`;

export function applyBrand(root) {
  const COMP = path.join(root, 'components/outcrowd');
  const INLINE = path.join(root, 'public/outcrowd/js/inline');
  fs.mkdirSync(path.join(root, 'public/brand'), { recursive: true });
  fs.writeFileSync(path.join(root, 'public/brand/beyondlogik-logo.json'), JSON.stringify(logoLottie(root)));
  fs.writeFileSync(path.join(root, 'public/brand/beyondlogik-logo-large.json'), JSON.stringify(logoLottie(root, 380)));
  fs.writeFileSync(path.join(root, 'public/brand/beyondlogik-logo-preloader.json'), JSON.stringify(logoLottie(root, 293, 200)));

  const files = [];
  (function walk(d) { for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? walk(p) : /\.(tsx|ts)$/.test(f) && files.push(p); } })(COMP);
  const stats = {};
  const count = (k, n = 1) => (stats[k] = (stats[k] || 0) + n);
  for (const f of files) {
    if (/\/(Runtime|HeadStyles)\.tsx$|\/(types|metadata|wmod)\.ts$/.test(f)) continue;
    const rel = path.relative(COMP, f);
    const dir = rel.split(path.sep)[0];
    let s = fs.readFileSync(f, 'utf8');
    const before = s;
    // logo Lotties
    s = s.replace(/\/outcrowd\/lottie\/(66bdefa0_logo_white|66bdf91f_logo_dark)\.json/g, () => (count('logo'), '/brand/beyondlogik-logo.json'));
    s = s.replace(/(data-w-id="e03bb02e-34c0-a26d-6036-7530a5b4d258"[^>]*data-src=")[^"]*"/g, (m, a) => (count('logo-preloader'), `${a}/brand/beyondlogik-logo-preloader.json"`));
    s = s.replace(/\/outcrowd\/lottie\/66d6fe9f_logo_ABOUT_Us\.json|\/brand\/beyondlogik-logo\.json(?=" data-loop="0" data-direction="1" data-autoplay="0" data-renderer="svg" data-default-duration="2\.7333)/g, () => (count('logo-large'), '/brand/beyondlogik-logo-large.json'));
    // copyright, email, socials, self-links, booking
    s = s.replace(/Copyright © \d{4} Outcrowd Inc\. All rights reserved\./g, () => (count('copyright'), BRAND.copyright));
    s = s.replace(/hello@outcrowd\.io/g, () => (count('email'), BRAND.email));
    s = s.replace(/https:\/\/dribbble\.com\/outcrowd/g, BRAND.social.dribbble).replace(/https:\/\/www\.behance\.net\/outcrowd/g, BRAND.social.behance)
      .replace(/https:\/\/www\.instagram\.com\/outcrowdstudio\//g, BRAND.social.instagram).replace(/https:\/\/x\.com\/outcrowdstudio/g, BRAND.social.x)
      .replace(/https:\/\/www\.linkedin\.com\/company\/outcrowd-network\/\?originalSubdomain=ua/g, BRAND.social.linkedin);
    s = s.replace(/href="https:\/\/www\.outcrowd\.io\/?"/g, 'href="/"');
    const o = BRAND.office;
    s = s.replace(/>Lewes - USA</g, () => (count('office'), `>${o.footer}<`)).replace(/>Lewes<\/h3>/g, () => (count('office'), `>${o.city}</h3>`))
      .replace(/https:\/\/maps\.app\.goo\.gl\/2u8iA9Rpdj3g9inU8/g, o.mapsHref).replace(/>16192 Coastal Highway</g, `>${o.street}<`)
      .replace(/>Delaware 19958, USA</g, `>${o.region}<`).replace(/tel:\+13025202395/g, o.phoneHref).replace(/\+1 \(302\) 5202395/g, o.phone);
    s = s.replace(/"\/outcrowd\/images\/66c5fa54_Opengraph\.png"/g, () => (count('og-image'), `"${BRAND.ogImage}"`));
    s = s.replace(/href="#" target="_blank"/g, 'href="#"'); // placeholder links: don't open a copy of the page in a new tab
    s = s.replace(/Calendly\.initPopupWidget\(\{url: '[^']*'\}\);return false;/g, () => (count('book-a-call'), `window.location.href='${BRAND.bookCall}';return false;`));
    s = s.replace(/<link href=\\"https:\/\/assets\.calendly\.com\/assets\/external\/widget\.css\\" rel=\\"stylesheet\\">(\\n)?/g, '');
    // the name
    if (/\/data\.ts$/.test(f)) s = s.replace(/("(?:title|description|ogTitle|ogDescription)": ")([^"\n]*)"/g, (m, k, v) => (v.includes('Outcrowd') && count('meta'), `${k}${v.split('Outcrowd').join(BRAND.name)}"`));
    else if (ARTICLE_DIRS.includes(dir)) s = s.replace(/Outcrowd Blog/g, () => (count('name'), `${BRAND.name} Blog`));
    else {
      const t = replaceOutsideProtected(s, 'Outcrowd', BRAND.name);
      if (t !== s) count('name', (s.match(/Outcrowd/g) || []).length - (t.match(/Outcrowd/g) || []).length);
      s = t;
    }
    if (/\/data\.ts$/.test(f)) {
      // Outcrowd's Calendly widget is no longer used
      const n0 = s.length;
      s = s.replace(/\s*\{\s*"src": "https:\/\/assets\.calendly\.com\/assets\/external\/widget\.js",\s*"async": true\s*\},?/g, '');
      s = s.replace(/,(\s*\])/g, '$1');
      if (s.length !== n0) count('calendly-script');
    }
    // nav: Sirpi after "About us" (desktop flip link + mobile menu link)
    if (!s.includes(`href="${BRAND.sirpi.href}" className="footer-link`)) {
      s = s.replace(/^( *)<a internal-link="" href="\/about-us"(?: [a-z-]+="[^"]*")* className="footer-link w-inline-block[^"]*"[^>]*>\n[\s\S]*?\n\1<\/a>/m, (m, pad) => {
        if (!/nav-menu|nav-link-wrap/.test(s)) return m;
        count('sirpi-desktop');
        return m + '\n' + sirpiDesktop(pad);
      });
    }
    if (!s.includes(`href="${BRAND.sirpi.href}" className="mob-nav-link"`)) {
      s = s.replace(/^( *)<a href="\/about-us"(?: [a-z-]+="[^"]*")* className="mob-nav-link[^"]*"[^>]*>About us<\/a>/m, (m, pad) => (count('sirpi-mobile'), `${m}\n${pad}<a href="${BRAND.sirpi.href}" className="mob-nav-link">${BRAND.sirpi.label}</a>`));
    }
    if (s !== before) fs.writeFileSync(f, s);
  }
  // nav collapse script: expanded widths grow by the Sirpi link
  for (const f of fs.readdirSync(INLINE)) {
    const p = path.join(INLINE, f);
    let s = fs.readFileSync(p, 'utf8');
    if (!s.includes('.nav-link-wrap') || !s.includes("style.width = '41rem'")) continue;
    s = s.replace("style.width = '20rem'", `style.width = '${20 + NAV_EXTRA_REM}rem'`).replace("style.width = '41rem'", `style.width = '${41 + NAV_EXTRA_REM}rem'`);
    fs.writeFileSync(p, s);
    count('nav-script');
  }
  return stats;
}

/** rem the expanded nav grows by for the extra link: label width at 1rem font + the links' 2.36rem gap (measured: "Sirpi" ≈ 2.05rem) */
export const NAV_EXTRA_REM = 4.5;

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  console.log('brand:', JSON.stringify(applyBrand(path.resolve(process.argv[2] || '.'))));
}
