/**
 * Sirpi (/sirpi) — layer 1 and the page-level motion.
 *  film     – 1185 frames (parts 1–5 of the film, public/sirpi/frames/{d,m}) scrubbed by scroll on a fixed canvas.
 *             Frames load progressively (opening seconds, then a coarse pass over the whole film, then finer passes).
 *             Only frames listed in ./frames.ts are requested (run tools/sirpi-frames.mjs after adding frames). Where a frame
 *             is missing or still loading, the two nearest frames around it are cross-dissolved (with a slight zoom), so the
 *             film keeps moving through gaps instead of freezing. Desktop uses the 1600 px set only when it is complete.
 *             Smoothness (phones especially): frames are fetched as files and decoded into bitmaps OFF the main thread
 *             (createImageBitmap), only in a window around the current frame (ahead in the direction of scrolling), so
 *             nothing is ever decoded mid-scroll. The canvas is sized to the frames' own detail (2 canvas px per source px)
 *             instead of the screen's, except while the big title is on screen; the image detail is the same, the work
 *             far less. Positions are measured once (and on resize), not every frame, and idle frames do no work.
 *  title    – the giant "Sirpi" is painted into the canvas so it can "difference"-blend with the film.
 *  beats    – story lines fade in and out at fixed fractions of the film (one per part).
 *  parallax – when the film ends it leaves FASTER (×1.65) than layer 2 scrolls in; [data-speed] blocks inside layer 2 lag.
 *  reveal   – the "We are all Sirpi" layer behind the page drifts into place as layer 2 lifts off it; its word cycles
 *             through "sculptor" in 18 languages.
 * Smooth scroll is Lenis with the same settings as the home and About pages. Returns a cleanup for client navigation.
 */
import Lenis from '@studio-freight/lenis';
import { TAMIL_SIRPI, TAMIL_SIRPI_GLYPHS } from './tamil';
import { FRAME_SETS } from './frames';
import { isContestHash } from './promo';

// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

export type Ctx = {
  root: HTMLElement;
  reduce: boolean;
  on: (t: EventTarget, type: string, fn: Any, opts?: Any) => void;
  later: (fn: () => void, ms: number) => void;
  every: (fn: () => void, ms: number) => void;
  frame: (fn: (t: number) => void) => void; // registers a per-frame callback on the shared loop
  lenis: Any;
  dead: () => boolean;
};

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));

/** Shared plumbing: listeners, timers, one rAF loop and Lenis, all torn down by the returned cleanup. */
export function createCtx(root: HTMLElement): { ctx: Ctx; destroy: () => void } {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const offs: Array<() => void> = [];
  const callbacks: Array<(t: number) => void> = [];
  let dead = false;
  let lenis: Any = null;
  // smooth wheel scrolling only: on touch screens Lenis would leave the finger's native scrolling alone anyway
  // (smoothTouch: false) while still reading the scroll position on every scroll event, which costs phones frames
  const touchOnly = matchMedia('(hover: none) and (pointer: coarse)').matches;
  if (!reduce && !touchOnly) {
    lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.7, gestureOrientation: 'vertical', normalizeWheel: false, smoothTouch: false } as Any);
  }
  let raf = 0;
  const loop = (t: number) => {
    if (lenis) lenis.raf(t);
    for (const cb of callbacks) cb(t);
    raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
  const ctx: Ctx = {
    root,
    reduce,
    lenis,
    on: (t, type, fn, opts) => { t.addEventListener(type, fn, opts); offs.push(() => t.removeEventListener(type, fn, opts)); },
    later: (fn, ms) => { const id = window.setTimeout(() => { if (!dead) fn(); }, ms); offs.push(() => clearTimeout(id)); },
    every: (fn, ms) => { const id = window.setInterval(fn, ms); offs.push(() => clearInterval(id)); },
    frame: (fn) => { callbacks.push(fn); },
    dead: () => dead,
  };
  return {
    ctx,
    destroy: () => {
      dead = true;
      cancelAnimationFrame(raf);
      offs.forEach((f) => f());
      if (lenis) lenis.destroy();
    },
  };
}

// Five parts of the film, back to back.
const CHAPTERS = [
  { name: 'Stone', len: 300 },   // part 1
  { name: 'Wheel', len: 285 },   // part 2
  { name: 'Machine', len: 285 }, // part 3
  { name: 'Silicon', len: 285 }, // part 4
  { name: 'Sky', len: 30 },      // part 5
].map((c, i, a) => ({ ...c, start: a.slice(0, i).reduce((s, x) => s + x.len, 0) }));
const FRAME_COUNT = CHAPTERS.reduce((s, c) => s + c.len, 0); // 1185
const FILM_SPEED = 1.65; // layer 1 leaves this much faster than layer 2 (1.0)

// Tamil first (in the classical Ka Setham face, see lib/sirpi/tamil.ts), then Malayalam, then the rest
// "We are all ___": Tamil first, then the other South Indian languages, then North Indian, then the rest of the world;
// the transliterated "Sirpi" closes the loop back into Tamil.
const WORDS: Array<[string, string]> = [
  [TAMIL_SIRPI, 'Tamil'],
  ['ശില്പി', 'Malayalam'], ['శిల్పి', 'Telugu'], ['ಶಿಲ್ಪಿ', 'Kannada'],
  ['शिल्पी', 'Hindi'],
  ['Sculptor', 'English'], ['彫刻家', 'Japanese'], ['Escultor', 'Spanish'], ['نحّات', 'Arabic'], ['Sculpteur', 'French'],
  ['조각가', 'Korean'], ['Bildhauer', 'German'], ['雕塑家', 'Chinese'], ['Scultore', 'Italian'], ['Скульптор', 'Russian'], ['Γλύπτης', 'Greek'],
  ['Sirpi', 'Tamil · transliterated'],
];
const GLYPHS = Array.from('அஆஇஈஉஊஎஏஐஒகஙசஞடணதநபமயரலவழளறனअआइईउऊएऐओकखगघचछजझटठडढणतथदधनపమయరలవకఖగഅആഇഈഉകഖഗಅಆಇಈಕಖಗঅআইকখগabcdefghijklmnopqrstuvwxyz01');

export function initFilm(ctx: Ctx) {
  const { root, reduce, on, later, every, frame, lenis } = ctx;
  const $ = (s: string) => root.querySelector(s) as HTMLElement;
  const $$ = (s: string) => Array.from(root.querySelectorAll(s)) as HTMLElement[];

  const film = $('#sp-film');
  const canvas = $('#sp-filmCanvas') as unknown as HTMLCanvasElement;
  const c2d = canvas.getContext('2d');
  const hero = $('.sp-hero');
  const heroSticky = $('.sp-hero__sticky');
  const beats = $$('.sp-beat');
  const layer2 = $('#sp-layer2');
  const footerBg = $('#sp-footerBg');
  const siteFooter = $('.sp-site-footer');
  const loader = $('#sp-loader');
  const titleEl = $('.sp-hero__word');

  const phone = Math.min(screen.width, innerWidth) < 900;
  const present = (set: 'd' | 'm') => {
    const a = new Uint8Array(FRAME_COUNT);
    for (const [from, to] of FRAME_SETS[set]) for (let n = from; n <= Math.min(to, FRAME_COUNT); n++) a[n - 1] = 1;
    return a;
  };
  const total = (a: Uint8Array) => a.reduce((n, x) => n + x, 0);
  const inD = present('d'), inM = present('m');
  // 1600 px on desktop only if that set is at least as complete as the 960 px one (mixing sets would flicker sharp/soft)
  const SET: 'd' | 'm' = !phone && total(inD) >= total(inM) ? 'd' : 'm';
  const exists = SET === 'd' ? inD : inM;
  const PX_PER_FRAME = phone ? 6 : 9;
  const framePath = (i: number) => `/sirpi/frames/${SET}/${String(i + 1).padStart(4, '0')}.webp`;

  /* ── loader: hold scrolling until the opening frames and a coarse pass are in ── */
  const html = document.documentElement;
  const prevOverflow = html.style.overflow;
  // arriving to post or vote (a #sp-contest / #sp-write link): no loading screen, the page is usable at once
  const direct = isContestHash(location.hash);
  if (direct) loader.classList.add('sp-is-done');
  else {
    html.style.overflow = 'hidden';
    if (lenis) lenis.stop();
  }
  let released = direct;
  const release = () => {
    if (released) return;
    released = true;
    later(() => {
      loader.classList.add('sp-is-done');
      html.style.overflow = prevOverflow;
      if (lenis) lenis.start();
    }, 250);
  };
  const restoreScroll = () => { html.style.overflow = prevOverflow; };

  /* ── progressive preload ── */
  // With createImageBitmap, frames are kept as files (blobs, ~20 KB each) and decoded off the main thread into a small
  // window of bitmaps (below). Without it (old browsers), as <img> elements, decoded by the browser when drawn.
  const BITMAPS = typeof createImageBitmap === 'function' && typeof fetch === 'function';
  const frames: HTMLImageElement[] = new Array(FRAME_COUNT);
  const blobs: (Blob | undefined)[] = new Array(FRAME_COUNT);
  const ready = new Uint8Array(FRAME_COUNT); // downloaded
  const queued = new Uint8Array(FRAME_COUNT);
  const queue: number[] = [];
  const push = (i: number) => { if (i < FRAME_COUNT && exists[i] && !queued[i]) { queued[i] = 1; queue.push(i); } };
  for (let i = 0; i < 90; i++) push(i);
  for (let i = 0; i < FRAME_COUNT; i += 16) push(i);
  const GATE = Math.max(1, queue.length); // opening frames + the coarse pass
  for (const step of [8, 4, 2, 1]) for (let i = 0; i < FRAME_COUNT; i += step) push(i);
  let loadedCount = 0;
  let current = 0;
  const loaderBar = $('#sp-loaderBar');
  const loaderPct = $('#sp-loaderPct');
  const loaded = (i: number, ok: boolean) => {
    if (ctx.dead()) return;
    if (ok) ready[i] = 1;
    loadedCount++;
    if (!released) {
      const pct = Math.min(100, Math.round((loadedCount / GATE) * 100));
      loaderBar.style.width = pct + '%';
      loaderPct.textContent = String(pct);
      if (loadedCount >= GATE) release();
    }
    if (BITMAPS) pump();
    else if (i === 0 || Math.abs(i - Math.round(current)) < 20) drawFrame(Math.round(current), true);
    loadNext();
  };
  const loadNext = () => {
    if (ctx.dead()) return;
    const i = queue.shift();
    if (i === undefined) return;
    if (BITMAPS) {
      fetch(framePath(i)).then((r) => (r.ok ? r.blob() : null)).then((b) => { if (b) blobs[i] = b; loaded(i, !!b); }, () => loaded(i, false));
      return;
    }
    const img = new Image();
    img.decoding = 'async';
    img.onload = img.onerror = () => loaded(i, !!img.naturalWidth);
    img.src = framePath(i);
    frames[i] = img;
  };

  /* ── decoded frames: a moving window of bitmaps around the current frame ── */
  const bitmaps: (ImageBitmap | undefined)[] = new Array(FRAME_COUNT);
  const decoding = new Uint8Array(FRAME_COUNT);
  const MAX_BITMAPS = phone ? 32 : 80; // a 960 px frame is ~2 MB decoded: ~64 MB at most on phones
  const AHEAD = phone ? 22 : 40, BEHIND = 6, MAX_INFLIGHT = 3;
  let bitmapCount = 0, inflight = 0, heading = 1, lastK = 0;
  const evict = () => {
    const k = Math.round(current);
    while (bitmapCount > MAX_BITMAPS) {
      let far = -1, fd = -1;
      for (let i = 0; i < FRAME_COUNT; i++) if (bitmaps[i] && i !== drawnA && i !== drawnB) { const d = Math.abs(i - k); if (d > fd) { fd = d; far = i; } }
      if (far < 0) break;
      bitmaps[far]!.close(); bitmaps[far] = undefined; bitmapCount--;
    }
  };
  const decode = (i: number) => {
    decoding[i] = 1; inflight++;
    createImageBitmap(blobs[i]!).then((bm) => {
      if (ctx.dead()) { bm.close(); return; }
      bitmaps[i] = bm; bitmapCount++;
      evict();
    }, () => { /* a broken file: it stays undrawable, its neighbours stand in */ }).finally(() => { decoding[i] = 0; inflight--; if (!ctx.dead()) pump(); });
  };
  /** decode what is needed next: the current frame, then ahead in the direction of travel, then a little behind */
  function pump() {
    if (!BITMAPS) return;
    const k = Math.round(current);
    if (k !== lastK) { heading = k > lastK ? 1 : -1; lastK = k; }
    for (let d = 0; d <= AHEAD && inflight < MAX_INFLIGHT; d++) {
      const cands = d === 0 ? [k] : d <= BEHIND ? [k + heading * d, k - heading * d] : [k + heading * d];
      for (const i of cands) {
        if (i < 0 || i >= FRAME_COUNT || !ready[i] || bitmaps[i] || decoding[i]) continue;
        decode(i);
        if (inflight >= MAX_INFLIGHT) break;
      }
    }
  }
  /** can frame i be drawn right now without decoding on the main thread? */
  const drawable = (i: number) => (BITMAPS ? !!bitmaps[i] : !!ready[i]);
  const source = (i: number): CanvasImageSource => (BITMAPS ? bitmaps[i]! : frames[i]);
  const startLoading = () => { for (let k = 0; k < 8; k++) loadNext(); };
  if (direct) later(startLoading, 2500); // let the contest come in first
  else startLoading();
  later(release, 15000); // never hold the page hostage on a slow network

  const prevReady = (i: number) => { for (let k = Math.min(i, FRAME_COUNT - 1); k >= 0; k--) if (drawable(k)) return k; return -1; };
  const nextReady = (i: number) => { for (let k = Math.max(i, 0); k < FRAME_COUNT; k++) if (drawable(k)) return k; return -1; };

  /* ── canvas ── */
  let cw = 0, ch = 0, drawn = -1, drawnKey = '', drawnA = -1, drawnB = -1;
  let titleAlpha = 1, titleAt = -1;
  function drawTitle() {
    if (titleAlpha <= 0.001 || !titleEl) return;
    const dpr = cw / innerWidth;
    const cs = getComputedStyle(titleEl);
    const size = parseFloat(cs.fontSize) * dpr;
    const r = titleEl.getBoundingClientRect();
    c2d.save();
    c2d.globalCompositeOperation = 'difference';
    c2d.globalAlpha = titleAlpha;
    c2d.fillStyle = '#fff';
    c2d.font = `500 ${size}px "Itcavantgardestd Md", sans-serif`;
    if ('letterSpacing' in c2d) (c2d as Any).letterSpacing = `${parseFloat(cs.letterSpacing || '0') * dpr}px`;
    c2d.textBaseline = 'alphabetic';
    c2d.fillText(titleEl.textContent || '', r.left * dpr, r.bottom * dpr - size * 0.06);
    c2d.restore();
  }
  const dims = (src: CanvasImageSource) => (src instanceof HTMLImageElement ? [src.naturalWidth, src.naturalHeight] : [(src as ImageBitmap).width, (src as ImageBitmap).height]);
  function paint(src: CanvasImageSource, alpha: number, zoom: number) {
    const [iw, ih] = dims(src);
    const s = Math.max(cw / iw, ch / ih) * zoom;
    const w = iw * s, h = ih * s;
    c2d.globalAlpha = alpha;
    c2d.drawImage(src, (cw - w) / 2, (ch - h) * 0.4, w, h);
    c2d.globalAlpha = 1;
  }
  /** how bright the film is at a point of the screen (0..1), from the frame's own pixels (no canvas readback); the nav
   *  uses it to pick its black or white logo (components/sirpi/SirpiNav.tsx) */
  const probe = document.createElement('canvas');
  probe.width = probe.height = 1;
  const probeCtx = probe.getContext('2d', { willReadFrequently: true });
  const lumAt = (x: number, y: number): number | null => {
    if (drawnA < 0 || !probeCtx || !drawable(drawnA)) return null;
    const src = source(drawnA), [iw, ih] = dims(src);
    const k = cw / innerWidth, s = Math.max(cw / iw, ch / ih);
    const sx = (x * k - (cw - iw * s) / 2) / s, sy = (y * k - (ch - ih * s) * 0.4) / s;
    if (sx < 0 || sy < 0 || sx >= iw || sy >= ih) return null;
    try {
      probeCtx.drawImage(src, sx, sy, 1, 1, 0, 0, 1, 1);
      const d = probeCtx.getImageData(0, 0, 1, 1).data;
      return (0.2126 * d[0] + 0.7152 * d[1] + 0.0722 * d[2]) / 255;
    } catch { return null; }
  };
  (window as Any).__spFilmLum = lumAt;
  /** for the nav: the film's brightness at a point of the screen, or null when the film is not what is there (layer 2
   *  has scrolled over it). Uses only remembered positions, so it never forces the page to be measured. */
  const filmAt = (x: number, y: number): number | null => {
    if (film.classList.contains('sp-is-gone') || layer2Top - Math.max(0, lastY) <= y) return null;
    return lumAt(x, y);
  };
  (window as Any).__spFilmAt = filmAt;
  /** draws frame `want` (fractional while scrubbing); through a gap, dissolves between the frames on either side */
  function drawFrame(want: number, force = false) {
    const k = Math.round(want);
    let a = k, b = k, t = 0;
    if (!drawable(k)) { // not downloaded, or (bitmaps) not decoded yet: the nearest frames that are stand in
      a = prevReady(k); b = nextReady(k);
      if (a < 0) a = b;
      if (b < 0) b = a;
      if (a < 0) return;
      t = a === b ? 0 : clamp((want - a) / (b - a));
    }
    if (!drawable(a) || !drawable(b)) return;
    const key = `${a}:${b}:${Math.round(t * 240)}`;
    if (key === drawnKey && !force) return;
    drawnKey = key;
    drawn = k; drawnA = a; drawnB = b;
    const zoom = 1 + 0.035 * Math.sin(Math.PI * t); // a gentle push-in across the gap, back to 1 at both ends
    c2d.fillStyle = '#efede8';
    c2d.fillRect(0, 0, cw, ch);
    paint(source(a), 1, zoom);
    if (b !== a && t > 0.002) paint(source(b), t, zoom);
    drawTitle();
  }
  // Canvas resolution: the screen's (up to 2x) while the big title is on screen, so the lettering stays crisp; after that,
  // 2 canvas pixels per pixel of the frame, which keeps every bit of the frame's detail (it is being enlarged anyway on
  // phones) while drawing far fewer pixels. On a desktop showing the 1600 px frames, this is the same as before.
  let hiRes = true;
  const SRC = SET === 'd' ? [1600, 900] : [960, 540];
  function sizeCanvas() {
    const screenDpr = Math.min(window.devicePixelRatio || 1, 2);
    const vw = film.clientWidth || innerWidth, vh = film.clientHeight || innerHeight;
    const cover = Math.max(vw / SRC[0], vh / SRC[1]); // CSS px per frame px
    const dpr = hiRes ? screenDpr : Math.min(screenDpr, Math.max(1, 2 / cover));
    cw = canvas.width = Math.round(vw * dpr);
    ch = canvas.height = Math.round(vh * dpr);
    c2d.imageSmoothingEnabled = true;
    c2d.imageSmoothingQuality = 'high';
    drawFrame(drawn < 0 ? 0 : drawn, true);
  }
  const sizeHero = () => { hero.style.height = FRAME_COUNT * PX_PER_FRAME + innerHeight + 'px'; };

  /* ── layer-2 parallax targets ── */
  let parallax: Array<{ el: HTMLElement; speed: number; center: number }> = [];
  // where things sit on the page (document coordinates), measured here instead of on every frame
  let heroTop = 0, heroH = 0, layer2Top = 0, layer2Bottom = 0, footerTop = 0, moved = true;
  function measure() {
    const k = innerWidth < 900 ? 0.35 : 1; // gentler on phones, where blocks stack
    parallax = $$('[data-speed]').map((el) => {
      el.style.transform = '';
      const r = el.getBoundingClientRect();
      return { el, speed: (parseFloat(el.dataset.speed || '0') || 0) * k, center: r.top + scrollY + r.height / 2 };
    });
    measurePositions();
  }
  function measurePositions() {
    const y = scrollY;
    heroTop = hero.getBoundingClientRect().top + y;
    heroH = hero.offsetHeight;
    const l2 = layer2.getBoundingClientRect();
    layer2Top = l2.top + y;
    layer2Bottom = l2.bottom + y;
    footerTop = siteFooter.getBoundingClientRect().top + y;
    moved = true;
  }
  // the page grows when the contest, problems or solutions load: re-measure then (not on every frame)
  const ro = new ResizeObserver(() => { if (!ctx.dead()) measurePositions(); });
  ro.observe(layer2);
  const beatState = new Map<HTMLElement, string>();
  let lastY = -1, lastVh = -1;

  /* ── the per-frame update ── */
  frame(() => {
    const vh = innerHeight;
    const y = scrollY;
    const heroEnd = heroTop + heroH - vh;
    const p = clamp((y - heroTop) / (heroEnd - heroTop));

    // 1) scrub
    const target = p * (FRAME_COUNT - 1);
    current = reduce ? target : current + (target - current) * 0.18;
    if (Math.abs(target - current) < 0.01) current = target;
    pump();
    const tA = clamp(1 - p / 0.05);
    const wantHi = tA > 0.001;
    if (wantHi !== hiRes) { hiRes = wantHi; sizeCanvas(); } // full resolution only while the title is visible
    const titleChanged = (tA > 0.001 && Math.abs(p - titleAt) > 0.0002) || Math.abs(tA - titleAlpha) > 0.002;
    titleAlpha = tA; titleAt = p;
    drawFrame(current, titleChanged);

    // nothing below depends on anything but the scroll position: skip it while the page is still
    if (y === lastY && vh === lastVh && !moved) return;
    lastY = y; lastVh = vh; moved = false;

    // 2) story beats
    for (const b of beats) {
      const a = parseFloat(b.dataset.in), z = parseFloat(b.dataset.out);
      const t = (p - a) / (z - a);
      let o = 0;
      if (t >= 0 && t <= 1) o = Math.min(a === 0 ? 1 : clamp(t / 0.25), clamp((1 - t) / 0.25));
      const op = o.toFixed(3);
      const shift = a === 0 ? -t * 120 : (0.5 - t) * 80;
      const tf = o > 0 ? `translate3d(0, ${shift.toFixed(1)}px, 0)` : '';
      const st = op + tf;
      if (beatState.get(b) === st) continue; // unchanged (most beats are hidden most of the time)
      beatState.set(b, st);
      b.style.opacity = op;
      if (o > 0 || b.style.transform) b.style.transform = tf;
      // fully faded out: hidden for real, so its frosted-glass blur is not computed over the moving film
      b.style.visibility = o > 0 ? '' : 'hidden';
    }

    // 3) layer 1 leaves faster than layer 2 arrives
    const d = Math.max(0, y - heroEnd);
    if (d > 0) {
      const k = clamp(d / vh);
      film.style.transform = `translate3d(0, ${(-d * FILM_SPEED).toFixed(1)}px, 0) scale(${(1 - k * 0.06).toFixed(4)})`;
      film.style.borderRadius = `0 0 ${Math.round(k * 40)}px ${Math.round(k * 40)}px`;
      heroSticky.style.transform = `translate3d(0, ${(-d * (FILM_SPEED - 1)).toFixed(1)}px, 0)`;
      film.classList.toggle('sp-is-gone', d * FILM_SPEED > vh * 1.15);
    } else {
      film.style.transform = '';
      film.style.borderRadius = '';
      heroSticky.style.transform = '';
      film.classList.remove('sp-is-gone');
    }

    // 4) per-block parallax inside layer 2 (positive speed = lags behind)
    if (!reduce) {
      const mid = y + vh / 2;
      for (const it of parallax) {
        if (Math.abs(it.center - mid) < vh * 1.6) it.el.style.transform = `translate3d(0, ${((it.center - mid) * it.speed).toFixed(1)}px, 0)`;
      }
    }

    // 5) "We are all Sirpi" drifts into place as layer 2 lifts off it
    const r = clamp((vh - (layer2Bottom - y)) / vh);
    // …and moves up again with the site footer, so the footer never covers the word
    const overlap = Math.max(0, vh - (footerTop - y));
    footerBg.style.transform = `translate3d(0, ${((r - 1) * vh * 0.35 - overlap * 0.6).toFixed(1)}px, 0)`;
    footerBg.style.opacity = (0.15 + r * 0.85).toFixed(3);
  });

  /* ── "We are all ___" ── */
  const wordEl = $('#sp-sirpiWord');
  const langEl = $('#sp-sirpiLang');
  let wi = 0;
  const fitWord = () => {
    wordEl.style.fontSize = '';
    const max = footerBg.clientWidth - parseFloat(getComputedStyle(footerBg).paddingLeft) * 2;
    const w = wordEl.scrollWidth;
    if (w > max) wordEl.style.fontSize = (parseFloat(getComputedStyle(wordEl).fontSize) * max) / w + 'px';
  };
  const showWord = (i: number) => {
    const [w, lang] = WORDS[i];
    const ta = w === TAMIL_SIRPI; // Tamil: the classical face, in its own encoding (studio.css .sp-ta)
    wordEl.textContent = ta ? TAMIL_SIRPI_GLYPHS : w;
    wordEl.setAttribute('aria-label', w);
    wordEl.lang = ta ? 'ta' : '';
    wordEl.dir = lang === 'Arabic' ? 'rtl' : 'ltr';
    wordEl.classList.toggle('sp-ta', ta);
    langEl.textContent = lang;
    fitWord();
  };
  // the cycle starts from Tamil every time the reveal comes into view, and pauses while it is off screen
  // (the layer sits fixed behind the page the whole time, so "in view" = how far layer 2 has lifted off it)
  // One steady rhythm for every word: fade out (FADE), swap, fade in (FADE), stay (HOLD). Chained timeouts rather than a
  // polling interval, so each word gets exactly the same time; the CSS transition reads FADE from --sp-word-fade.
  const FADE = 650, HOLD = reduce ? 3200 : 2300;
  wordEl.style.setProperty('--sp-word-fade', `${FADE}ms`);
  let wordOn = false, cycle = 0;
  const step = (id: number) => {
    if (id !== cycle) return;
    wordEl.classList.add('sp-is-out');
    later(() => {
      if (id !== cycle) return;
      wi = (wi + 1) % WORDS.length;
      showWord(wi);
      wordEl.classList.add('sp-is-in'); // jump below, unseen…
      wordEl.classList.remove('sp-is-out');
      void wordEl.offsetWidth;
      wordEl.classList.remove('sp-is-in'); // …and glide into place
      later(() => step(id), FADE + HOLD);
    }, FADE);
  };
  const checkWord = () => {
    const on = (innerHeight - (layer2Bottom - scrollY)) / innerHeight > 0.4;
    if (on && !wordOn) {
      const id = ++cycle;
      wi = 0;
      wordEl.classList.remove('sp-is-out', 'sp-is-in');
      showWord(0);
      later(() => step(id), FADE + HOLD); // the same time on screen as every other word
    } else if (!on && wordOn) {
      cycle++; // stop; it restarts from Tamil next time
    }
    wordOn = on;
  };
  every(checkWord, 250);

  /* ── Yali: a field of glyphs from many scripts, lighting up ── */
  const glyphBox = $('#sp-glyphs');
  const buildGlyphs = () => {
    const r = glyphBox.getBoundingClientRect();
    const n = Math.ceil((r.width + 12) / 34) * Math.ceil((r.height + 12) / 34);
    glyphBox.textContent = '';
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const s = document.createElement('span');
      s.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0];
      frag.appendChild(s);
    }
    glyphBox.appendChild(frag);
  };
  let glyphsOn = false;
  const io = new IntersectionObserver(([e]) => { glyphsOn = e.isIntersecting && !reduce; });
  io.observe(glyphBox);
  every(() => {
    if (!glyphsOn) return;
    const spans = glyphBox.children;
    if (!spans.length) return;
    for (let k = 0; k < 5; k++) {
      const s = spans[(Math.random() * spans.length) | 0] as HTMLElement;
      s.textContent = GLYPHS[(Math.random() * GLYPHS.length) | 0];
      const cls = Math.random() < 0.15 ? 'sp-gold' : 'sp-on';
      s.classList.add(cls);
      later(() => s.classList.remove(cls), 120 + Math.random() * 300);
    }
  }, 90);

  /* ── decorative CSS animations run only where they can be seen ──
     The product cards (marquee, orbs, road, bars…) and the contest's prize keep animating while the film plays far above
     them; several animate properties the browser must restyle on every frame. Off screen they are paused (studio.css
     .sp-paused); they carry on where they were when they come back into view. */
  const pausable = $$('#sp-layer2 > section:not(.sp-products), #sp-layer2 .sp-products article, #sp-layer2 .sp-products__head');
  const pauser = new IntersectionObserver((es) => { for (const e of es) e.target.classList.toggle('sp-paused', !e.isIntersecting); }, { rootMargin: '200px 0px' });
  pausable.forEach((el) => { el.classList.add('sp-paused'); pauser.observe(el); });

  /* ── boot ── */
  let lastW = innerWidth, lastH = innerHeight;
  const onResize = () => { lastW = innerWidth; lastH = innerHeight; sizeHero(); sizeCanvas(); measure(); buildGlyphs(); fitWord(); };
  let rt = 0;
  on(window, 'resize', () => {
    // a phone's address bar sliding in or out while scrolling changes only the height, a little: the film already covers
    // the tallest screen (studio.css), so just re-measure; rebuilding everything mid-scroll is what made it stutter
    if (innerWidth === lastW && Math.abs(innerHeight - lastH) < 160) { measurePositions(); return; }
    clearTimeout(rt); rt = window.setTimeout(onResize, 120);
  });
  on(window, 'load', measure);
  document.fonts?.ready.then(() => { if (!ctx.dead()) { measure(); fitWord(); drawFrame(drawn < 0 ? 0 : drawn, true); } });
  onResize();

  return () => {
    io.disconnect(); ro.disconnect(); pauser.disconnect(); clearTimeout(rt); restoreScroll();
    for (const b of bitmaps) b?.close();
    if ((window as Any).__spFilmLum === lumAt) (window as Any).__spFilmLum = undefined;
    if ((window as Any).__spFilmAt === filmAt) (window as Any).__spFilmAt = undefined;
  };
}
