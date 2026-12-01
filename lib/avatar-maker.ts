/**
 * The avatar maker: a dialog where a signed-in person builds their avatar (lib/avatar.ts) from visual choices and saves
 * it (/api/me/avatar). Plain DOM with its own scoped styles, so the Sirpi page (no React) and React pages share it.
 *   openAvatarMaker({ mode: 'new' })  → first time (offers "Skip for now")
 *   openAvatarMaker({ mode: 'edit' }) → change it later (offers "Use my Google photo" when they have one)
 * Resolves with the new picture URL, or null if they closed it without saving.
 */
import { AVATAR_COLORS, AVATAR_PARTS, avatarSvg, randomAvatar, sanitizeAvatar, type AvatarConfig } from './avatar';

type Opts = { mode: 'new' | 'edit'; mount?: HTMLElement; title?: string; lede?: string };
type Result = { picture: string | null } | null;

type Group = { key: keyof AvatarConfig; label: string; kind: 'part' | 'color'; zoom?: boolean };
const TABS: { id: string; label: string; groups: Group[] }[] = [
  { id: 'face', label: 'Face', groups: [
    { key: 'skin', label: 'Skin tone', kind: 'color' }, { key: 'eyes', label: 'Eyes', kind: 'part', zoom: true },
    { key: 'brows', label: 'Eyebrows', kind: 'part', zoom: true }, { key: 'mouth', label: 'Mouth', kind: 'part', zoom: true },
  ] },
  { id: 'hair', label: 'Hair', groups: [
    { key: 'hair', label: 'Style', kind: 'part' }, { key: 'hairColor', label: 'Colour', kind: 'color' }, { key: 'facial', label: 'Facial hair', kind: 'part', zoom: true },
  ] },
  { id: 'extras', label: 'Extras', groups: [
    { key: 'glasses', label: 'Glasses', kind: 'part', zoom: true }, { key: 'hat', label: 'Headwear', kind: 'part' }, { key: 'earrings', label: 'Earrings', kind: 'part', zoom: true },
  ] },
  { id: 'colours', label: 'Colours', groups: [
    { key: 'bg', label: 'Background', kind: 'color' }, { key: 'shirt', label: 'Outfit', kind: 'color' },
  ] },
];
const partNames = (k: keyof AvatarConfig): string[] => (AVATAR_PARTS as Record<string, string[]>)[k] || [];
const colours = (k: keyof AvatarConfig): string[] => (AVATAR_COLORS as Record<string, string[]>)[k] || [];
const svg = (c: AvatarConfig, size: number, zoom = false) => {
  const s = avatarSvg(c, size);
  return zoom ? s.replace('viewBox="0 0 120 120"', 'viewBox="28 26 64 64"') : s;
};

const CSS = `
.blav{border:0;padding:0;border-radius:22px;width:min(860px,94vw);max-height:92vh;background:#fff;color:#0b0b10;box-shadow:0 40px 120px rgba(0,0,0,.45);font-size:15px;line-height:1.45;font-family:inherit;overflow:hidden}
.blav[open]{display:flex;flex-direction:column}
.blav::backdrop{background:rgba(8,8,8,.55);-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}
.blav *{box-sizing:border-box}
.blav__head{position:relative;padding:22px 64px 14px 26px;border-bottom:1px solid #eceef2}
.blav__head h3{margin:0;font-size:26px;line-height:1.1;letter-spacing:-.02em;color:#0b0b10}
.blav__head p{margin:6px 0 0;color:#6b7280;font-size:14px}
.blav__x{position:absolute;right:14px;top:14px;width:38px;height:38px;border-radius:50%;border:0;background:#f3f4f6;color:#0b0b10;font-size:22px;line-height:1;cursor:pointer}
.blav__x:hover{background:#e5e7eb}
.blav__body{display:grid;grid-template-columns:260px minmax(0,1fr);min-height:0;flex:1}
.blav__stage{padding:22px;display:flex;flex-direction:column;align-items:center;gap:14px;background:radial-gradient(circle at 50% 35%,#fff7ed,#f6f7f9 70%);border-right:1px solid #eceef2}
.blav__big{width:200px;height:200px;border-radius:50%;box-shadow:0 14px 34px rgba(11,11,16,.18);overflow:hidden;background:#fff}
.blav__big svg{width:100%;height:100%;display:block}
.blav__btns{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.blav__btn{display:inline-flex;align-items:center;gap:6px;border:1px solid #e5e7eb;background:#fff;color:#0b0b10;border-radius:999px;padding:8px 14px;font:inherit;font-size:14px;cursor:pointer}
.blav__btn:hover{border-color:#0b0b10}
.blav__note{margin:0;color:#6b7280;font-size:12.5px;text-align:center}
.blav__panel{display:flex;flex-direction:column;min-height:0}
.blav__tabs{display:flex;gap:4px;padding:12px 18px 0;border-bottom:1px solid #eceef2;overflow-x:auto}
.blav__tab{border:0;background:none;padding:10px 14px;border-bottom:2px solid transparent;font:inherit;font-size:14px;color:#6b7280;cursor:pointer;white-space:nowrap}
.blav__tab[aria-selected=true]{color:#0b0b10;border-bottom-color:#fe4a23}
.blav__opts{padding:14px 18px 18px;overflow:auto;max-height:min(52vh,460px)}
.blav__group+.blav__group{margin-top:16px}
.blav__label{display:block;margin:0 0 8px;font-size:12px;letter-spacing:.06em;text-transform:uppercase;color:#6b7280}
.blav__grid{display:flex;flex-wrap:wrap;gap:8px}
.blav__opt{position:relative;width:60px;height:60px;padding:0;border-radius:14px;border:2px solid #eceef2;background:#fff;cursor:pointer;overflow:hidden;transition:border-color .15s,transform .15s}
.blav__opt:hover{border-color:#9ca3af;transform:translateY(-1px)}
.blav__opt[aria-pressed=true]{border-color:#fe4a23;box-shadow:0 0 0 3px rgba(254,74,35,.18)}
.blav__opt svg{width:100%;height:100%;display:block}
.blav__sw{width:40px;height:40px;border-radius:50%;border:2px solid #fff;box-shadow:0 0 0 1px #d1d5db;cursor:pointer;padding:0}
.blav__sw[aria-pressed=true]{box-shadow:0 0 0 2px #fff,0 0 0 4px #fe4a23}
.blav__foot{display:flex;gap:10px;align-items:center;padding:14px 22px;border-top:1px solid #eceef2;flex-wrap:wrap}
.blav__foot .blav__sp{flex:1}
.blav__link{border:0;background:none;padding:0;color:#6b7280;font:inherit;font-size:14px;text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.blav__link:hover{color:#0b0b10}
.blav__save{border:0;border-radius:999px;background:#fe4a23;color:#fff;padding:12px 24px;font:inherit;font-size:15px;cursor:pointer}
.blav__save:hover{background:#0b0b10}
.blav__save[disabled]{opacity:.6;cursor:progress}
.blav__msg{margin:0;color:#dc2626;font-size:13px}
.blav :focus-visible{outline:2px solid #1f4bff;outline-offset:2px}
@media (max-width:720px){
  .blav{width:100vw;max-width:100vw;max-height:100dvh;height:100dvh;border-radius:0}
  .blav__body{grid-template-columns:1fr;overflow:auto}
  .blav__stage{flex-direction:row;padding:14px 18px;border-right:0;border-bottom:1px solid #eceef2;justify-content:flex-start}
  .blav__big{width:96px;height:96px;flex:none}
  .blav__btns{justify-content:flex-start}
  .blav__note{display:none}
  .blav__opts{max-height:none}
  .blav__head{padding:16px 60px 12px 18px}.blav__head h3{font-size:22px}
}`;

function injectCss() {
  if (document.getElementById('blav-css')) return;
  const s = document.createElement('style');
  s.id = 'blav-css';
  s.textContent = CSS;
  document.head.appendChild(s);
}

async function call<T>(method: string, body?: unknown): Promise<T> {
  const r = await fetch('/api/me/avatar', { method, credentials: 'same-origin', headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `request failed (${r.status})`);
  return j as T;
}

export async function openAvatarMaker(opts: Opts): Promise<Result> {
  injectCss();
  let saved: AvatarConfig | null = null, google: string | null = null;
  let cfg: AvatarConfig;
  try {
    const r = await call<{ avatar: AvatarConfig | null; suggestion: AvatarConfig; google: string | null }>('GET');
    saved = sanitizeAvatar(r.avatar); google = r.google;
    cfg = saved || sanitizeAvatar(r.suggestion) || randomAvatar();
  } catch { cfg = randomAvatar(); }

  const d = document.createElement('dialog');
  d.className = 'blav';
  d.setAttribute('data-lenis-prevent', ''); // the Sirpi page's smooth scrolling leaves the dialog alone
  d.setAttribute('aria-labelledby', 'blav-title');
  d.innerHTML = `
    <div class="blav__head">
      <h3 id="blav-title"></h3><p class="blav__lede"></p>
      <button type="button" class="blav__x" data-close aria-label="Close">×</button>
    </div>
    <div class="blav__body">
      <div class="blav__stage">
        <div class="blav__big" role="img" aria-label="Your avatar"></div>
        <div class="blav__btns"><button type="button" class="blav__btn" data-shuffle>⟳ Surprise me</button></div>
        <p class="blav__note">Shown next to everything you post on beyondlogik.com, instead of your Google photo.</p>
      </div>
      <div class="blav__panel">
        <div class="blav__tabs" role="tablist" aria-label="Parts"></div>
        <div class="blav__opts" role="tabpanel"></div>
      </div>
    </div>
    <div class="blav__foot">
      <button type="button" class="blav__link" data-alt hidden></button>
      <p class="blav__msg" role="status"></p>
      <span class="blav__sp"></span>
      <button type="button" class="blav__save" data-save>Save avatar</button>
    </div>`;
  const q = <T extends HTMLElement = HTMLElement>(s: string) => d.querySelector(s) as T;
  q('#blav-title').textContent = opts.title || (opts.mode === 'new' ? 'Make your avatar' : 'Your avatar');
  q('.blav__lede').textContent = opts.lede || (opts.mode === 'new' ? 'Before your first post: build the face people will see next to your problems and votes. Takes ten seconds.' : 'Change anything; it updates everywhere you appear.');
  const alt = q<HTMLButtonElement>('[data-alt]');
  if (opts.mode === 'new') { alt.hidden = false; alt.textContent = 'Skip for now'; alt.dataset.alt = 'skip'; }
  else if (saved && google) { alt.hidden = false; alt.textContent = 'Use my Google photo instead'; alt.dataset.alt = 'google'; }
  const big = q('.blav__big'), tabs = q('.blav__tabs'), panel = q('.blav__opts'), msg = q('.blav__msg');
  let tab = TABS[0].id;

  const paintBig = () => { big.innerHTML = svg(cfg, 200); };
  const paintTabs = () => {
    tabs.innerHTML = '';
    for (const t of TABS) {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'blav__tab'; b.role = 'tab'; b.textContent = t.label; b.dataset.tab = t.id;
      b.setAttribute('aria-selected', String(t.id === tab));
      tabs.appendChild(b);
    }
  };
  const paintOpts = () => {
    const t = TABS.find((x) => x.id === tab)!;
    panel.innerHTML = '';
    for (const g of t.groups) {
      const wrap = document.createElement('div');
      wrap.className = 'blav__group';
      const lab = document.createElement('span');
      lab.className = 'blav__label'; lab.textContent = g.label;
      const grid = document.createElement('div');
      grid.className = 'blav__grid'; grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', g.label);
      const n = g.kind === 'color' ? colours(g.key).length : partNames(g.key).length;
      for (let i = 0; i < n; i++) {
        const b = document.createElement('button');
        b.type = 'button';
        b.dataset.key = g.key; b.dataset.val = String(i);
        b.setAttribute('aria-pressed', String(cfg[g.key] === i));
        if (g.kind === 'color') {
          b.className = 'blav__sw'; b.style.background = colours(g.key)[i];
          b.setAttribute('aria-label', `${g.label} ${i + 1}`);
        } else {
          b.className = 'blav__opt';
          b.innerHTML = svg({ ...cfg, [g.key]: i }, 60, g.zoom);
          b.setAttribute('aria-label', `${g.label}: ${partNames(g.key)[i]}`);
          b.title = partNames(g.key)[i];
        }
        grid.appendChild(b);
      }
      wrap.append(lab, grid);
      panel.appendChild(wrap);
    }
  };
  paintBig(); paintTabs(); paintOpts();

  (opts.mount || document.body).appendChild(d);
  d.showModal();
  q<HTMLButtonElement>('[data-save]').focus();

  return new Promise<Result>((resolve) => {
    let done = false;
    const finish = (r: Result) => { if (done) return; done = true; d.close(); d.remove(); resolve(r); };
    d.addEventListener('cancel', (e) => { e.preventDefault(); finish(null); });
    d.addEventListener('click', async (e) => {
      const t = e.target as HTMLElement;
      if (e.target === d) { const r = d.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) finish(null); return; }
      if (t.closest('[data-close]')) { finish(null); return; }
      const tb = t.closest<HTMLElement>('[data-tab]');
      if (tb) { tab = tb.dataset.tab!; paintTabs(); paintOpts(); return; }
      const opt = t.closest<HTMLElement>('[data-key]');
      if (opt) {
        const k = opt.dataset.key as keyof AvatarConfig;
        cfg = { ...cfg, [k]: Number(opt.dataset.val) };
        paintBig();
        panel.querySelectorAll<HTMLElement>(`[data-key="${k}"]`).forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.val === opt.dataset.val)));
        // other groups' thumbnails show the current face, so redraw them
        panel.querySelectorAll<HTMLElement>('.blav__opt').forEach((b) => {
          const kk = b.dataset.key as keyof AvatarConfig;
          if (kk === k) return;
          const g = TABS.flatMap((x) => x.groups).find((x) => x.key === kk);
          b.innerHTML = svg({ ...cfg, [kk]: Number(b.dataset.val) }, 60, g?.zoom);
        });
        return;
      }
      if (t.closest('[data-shuffle]')) { cfg = randomAvatar(); paintBig(); paintOpts(); return; }
      const a = t.closest<HTMLElement>('[data-alt]');
      if (a?.dataset.alt === 'skip') { finish(null); return; }
      const busy = (b: boolean) => { const s = q<HTMLButtonElement>('[data-save]'); s.disabled = b; s.textContent = b ? 'Saving…' : 'Save avatar'; };
      if (a?.dataset.alt === 'google') {
        busy(true); msg.textContent = '';
        try { const r = await call<{ picture: string | null }>('DELETE'); finish({ picture: r.picture }); }
        catch (err) { msg.textContent = (err as Error).message; busy(false); }
        return;
      }
      if (t.closest('[data-save]')) {
        busy(true); msg.textContent = '';
        try { const r = await call<{ picture: string }>('PUT', { avatar: cfg }); finish({ picture: r.picture }); }
        catch (err) { msg.textContent = (err as Error).message; busy(false); }
      }
    });
  });
}
