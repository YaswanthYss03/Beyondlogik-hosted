/**
 * Beyondlogik avatars: an illustrated face drawn as SVG from a small config of choices (indexes into the option lists
 * below). Shared by the avatar maker (browser), the avatar image route (/api/avatar/<uid>) and the admin.
 * No Node imports. Saved per person in users.avatar; shown wherever the person appears.
 */
export interface AvatarConfig {
  bg: number; skin: number; hair: number; hairColor: number; eyes: number; brows: number; mouth: number;
  facial: number; glasses: number; hat: number; earrings: number; shirt: number;
}

export const AVATAR_COLORS = {
  bg: ['#1f4bff', '#fe4a23', '#ffc62e', '#00b894', '#8b5cf6', '#ee7fac', '#0b0b10', '#e5e7eb', '#7dd3fc', '#fde68a'],
  skin: ['#ffe0c4', '#f5c9a5', '#e8b48a', '#d29a6a', '#b07444', '#8d5524', '#5c3a21'],
  hairColor: ['#1a1a1a', '#3b2314', '#6b3f22', '#a0652e', '#d9a95b', '#f1d38c', '#b23b2e', '#9ca3af', '#f5f5f5', '#1f4bff', '#fe4a23', '#8b5cf6'],
  shirt: ['#1f4bff', '#fe4a23', '#111827', '#ffffff', '#10b981', '#8b5cf6', '#f59e0b', '#ec4899'],
};
export const AVATAR_PARTS = {
  hair: ['None', 'Short', 'Side part', 'Buzz', 'Curly', 'Long', 'Bun', 'Ponytail', 'Spiky', 'Afro', 'Bob'],
  eyes: ['Open', 'Happy', 'Wink', 'Calm', 'Wide', 'Sparkle'],
  brows: ['Natural', 'Raised', 'Focused', 'None'],
  mouth: ['Smile', 'Grin', 'Laugh', 'Calm', 'Smirk', 'Surprised', 'Tongue'],
  facial: ['None', 'Stubble', 'Beard', 'Moustache', 'Goatee'],
  glasses: ['None', 'Round', 'Square', 'Sunglasses', 'Cat-eye'],
  hat: ['None', 'Cap', 'Beanie', 'Headband', 'Turban'],
  earrings: ['None', 'Studs', 'Hoops'],
};

const LIMITS: Record<keyof AvatarConfig, number> = {
  bg: AVATAR_COLORS.bg.length, skin: AVATAR_COLORS.skin.length, hair: AVATAR_PARTS.hair.length, hairColor: AVATAR_COLORS.hairColor.length,
  eyes: AVATAR_PARTS.eyes.length, brows: AVATAR_PARTS.brows.length, mouth: AVATAR_PARTS.mouth.length, facial: AVATAR_PARTS.facial.length,
  glasses: AVATAR_PARTS.glasses.length, hat: AVATAR_PARTS.hat.length, earrings: AVATAR_PARTS.earrings.length, shirt: AVATAR_COLORS.shirt.length,
};
export const AVATAR_KEYS = Object.keys(LIMITS) as (keyof AvatarConfig)[];

/** a valid config from anything (out-of-range or missing values become 0) */
export function sanitizeAvatar(v: unknown): AvatarConfig | null {
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const out = {} as AvatarConfig;
  for (const k of AVATAR_KEYS) {
    const n = Number(o[k]);
    out[k] = Number.isInteger(n) && n >= 0 && n < LIMITS[k] ? n : 0;
  }
  return out;
}

/** a cheerful random avatar (seeded, so a person's first suggestion is stable) */
export function randomAvatar(seed = Math.random() * 1e9): AvatarConfig {
  let s = Math.floor(seed) % 2147483647 || 7;
  const r = (n: number) => { s = (s * 48271) % 2147483647; return s % n; };
  const pickNot = (n: number, avoid: number[]) => { let x = r(n); for (let i = 0; i < 4 && avoid.includes(x); i++) x = r(n); return x; };
  return {
    bg: r(LIMITS.bg), skin: r(LIMITS.skin), hair: pickNot(LIMITS.hair, [0]), hairColor: r(7), eyes: r(LIMITS.eyes), brows: r(3),
    mouth: pickNot(LIMITS.mouth, [5, 6]), facial: r(5) < 3 ? 0 : r(LIMITS.facial), glasses: r(4) < 3 ? 0 : 1 + r(LIMITS.glasses - 1),
    hat: r(5) < 4 ? 0 : 1 + r(LIMITS.hat - 1), earrings: r(4) < 3 ? 0 : 1 + r(2), shirt: r(LIMITS.shirt),
  };
}

const shade = (hex: string, f: number) => {
  const n = parseInt(hex.slice(1), 16);
  const c = (x: number) => Math.max(0, Math.min(255, Math.round(x * f))).toString(16).padStart(2, '0');
  return `#${c(n >> 16)}${c((n >> 8) & 255)}${c(n & 255)}`;
};

/** the avatar as an SVG document (viewBox 0 0 120 120, round) */
export function avatarSvg(cfg: AvatarConfig, size = 120): string {
  const c = sanitizeAvatar(cfg) || randomAvatar(1);
  const bg = AVATAR_COLORS.bg[c.bg], skin = AVATAR_COLORS.skin[c.skin], skinD = shade(skin, 0.86), hair = AVATAR_COLORS.hairColor[c.hairColor];
  const shirt = AVATAR_COLORS.shirt[c.shirt], ink = '#1d1b1a', line = `stroke="${ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"`;
  const p: string[] = [];
  const id = 'a' + AVATAR_KEYS.map((k) => c[k]).join('');
  p.push(`<defs><clipPath id="${id}"><circle cx="60" cy="60" r="60"/></clipPath></defs><g clip-path="url(#${id})">`);
  p.push(`<rect width="120" height="120" fill="${bg}"/>`);
  // hair behind the head
  const back: Record<number, string> = {
    5: `<path d="M33 50c-3 26 1 44 9 54h36c8-10 12-28 9-54z" fill="${hair}"/>`,
    7: `<path d="M80 40c14 6 18 24 10 40-3 6-8 7-9 3 6-13 4-27-6-35z" fill="${hair}"/>`,
    9: `<circle cx="60" cy="44" r="33" fill="${hair}"/>`,
    10: `<path d="M32 46c-2 22 2 34 8 40h40c6-6 10-18 8-40z" fill="${hair}"/>`,
  };
  if (back[c.hair]) p.push(back[c.hair]);
  // body, neck, ears, head
  p.push(`<path d="M16 120c2-22 20-33 44-33s42 11 44 33z" fill="${shirt}"/>`);
  p.push(`<path d="M49 88l11 12 11-12z" fill="${skinD}"/>`);
  p.push(`<rect x="51" y="70" width="18" height="21" rx="7" fill="${skinD}"/>`);
  p.push(`<circle cx="36" cy="56" r="5.5" fill="${skin}"/><circle cx="84" cy="56" r="5.5" fill="${skin}"/>`);
  p.push(`<ellipse cx="60" cy="53" rx="24.5" ry="27.5" fill="${skin}"/>`);
  if (c.earrings === 1) p.push(`<circle cx="35" cy="62" r="2" fill="#fbbf24"/><circle cx="85" cy="62" r="2" fill="#fbbf24"/>`);
  if (c.earrings === 2) p.push(`<circle cx="35" cy="64" r="3.6" stroke="#fbbf24" stroke-width="1.8" fill="none"/><circle cx="85" cy="64" r="3.6" stroke="#fbbf24" stroke-width="1.8" fill="none"/>`);
  // facial hair (under the mouth)
  const facial: Record<number, string> = {
    1: `<path d="M38 60c1 18 10 27 22 27s21-9 22-27c-4 9-12 13-22 13s-18-4-22-13z" fill="${hair}" opacity=".28"/>`,
    2: `<path d="M37 56c0 22 10 33 23 33s23-11 23-33c-3 10-9 15-15 15-3-2-5-3-8-3s-5 1-8 3c-6 0-12-5-15-15z" fill="${hair}"/>`,
    3: `<path d="M50 65c4-4 8-4 10-1 2-3 6-3 10 1-4 3-7 3-10 1-3 2-6 2-10-1z" fill="${hair}"/>`,
    4: `<path d="M53 72c2 7 5 11 7 11s5-4 7-11c-2 2-4 3-7 3s-5-1-7-3z" fill="${hair}"/><path d="M51 65c4-3 7-3 9-1 2-2 5-2 9 1-4 2-6 2-9 1-3 1-5 1-9-1z" fill="${hair}"/>`,
  };
  if (facial[c.facial]) p.push(facial[c.facial]);
  // brows
  const browY = c.brows === 1 ? 41 : 44;
  if (c.brows === 0 || c.brows === 1) p.push(`<path d="M44 ${browY + 1}q6-4 12 0M64 ${browY + 1}q6-4 12 0" stroke="${shade(hair, 0.8)}" stroke-width="2.8" stroke-linecap="round" fill="none"/>`);
  if (c.brows === 2) p.push(`<path d="M44 43l12 3M76 43l-12 3" stroke="${shade(hair, 0.8)}" stroke-width="2.8" stroke-linecap="round" fill="none"/>`);
  // eyes
  const eyes: Record<number, string> = {
    0: `<circle cx="50" cy="53" r="3.2" fill="${ink}"/><circle cx="70" cy="53" r="3.2" fill="${ink}"/>`,
    1: `<path d="M46 54q4-5 8 0M66 54q4-5 8 0" ${line}/>`,
    2: `<circle cx="50" cy="53" r="3.2" fill="${ink}"/><path d="M66 54q4-4 8 0" ${line}/>`,
    3: `<path d="M46 54h8M66 54h8" ${line}/>`,
    4: `<circle cx="50" cy="53" r="5" fill="#fff"/><circle cx="70" cy="53" r="5" fill="#fff"/><circle cx="50.5" cy="53.5" r="2.6" fill="${ink}"/><circle cx="70.5" cy="53.5" r="2.6" fill="${ink}"/>`,
    5: `<circle cx="50" cy="53" r="4" fill="${ink}"/><circle cx="70" cy="53" r="4" fill="${ink}"/><circle cx="51.4" cy="51.6" r="1.4" fill="#fff"/><circle cx="71.4" cy="51.6" r="1.4" fill="#fff"/>`,
  };
  p.push(eyes[c.eyes]);
  p.push(`<path d="M60 56q2.6 6-1.5 7.6" stroke="${shade(skin, 0.72)}" stroke-width="2" stroke-linecap="round" fill="none"/>`);
  // mouth
  const mouth: Record<number, string> = {
    0: `<path d="M52 68q8 7 16 0" ${line}/>`,
    1: `<path d="M51 67q9 10 18 0z" fill="#fff" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/>`,
    2: `<path d="M50 66q10 14 20 0z" fill="#5a1d1d" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/><path d="M54 73q6 3 12 0" stroke="#e86a6a" stroke-width="3" stroke-linecap="round" fill="none"/>`,
    3: `<path d="M54 70h12" ${line}/>`,
    4: `<path d="M53 70q8 2 14-5" ${line}/>`,
    5: `<ellipse cx="60" cy="70" rx="4.2" ry="5" fill="#5a1d1d" stroke="${ink}" stroke-width="2"/>`,
    6: `<path d="M51 67q9 9 18 0z" fill="#5a1d1d" stroke="${ink}" stroke-width="2.2" stroke-linejoin="round"/><path d="M56 71q4 8 8 0" fill="#e86a6a"/>`,
  };
  p.push(mouth[c.mouth]);
  // hair on top
  const front: Record<number, string> = {
    1: `<path d="M35 52c-2-21 10-31 25-31s27 10 25 31c-5-11-13-17-25-17s-20 6-25 17z" fill="${hair}"/>`,
    2: `<path d="M35 54c-3-23 11-33 27-32 16 1 25 11 23 32-3-10-10-17-19-20-8 7-19 10-31 20z" fill="${hair}"/>`,
    3: `<path d="M37 47c1-16 11-22 23-22s22 6 23 22c-6-8-14-11-23-11s-17 3-23 11z" fill="${hair}" opacity=".9"/>`,
    4: `<g fill="${hair}"><circle cx="40" cy="40" r="9"/><circle cx="50" cy="31" r="10"/><circle cx="62" cy="28" r="10.5"/><circle cx="74" cy="32" r="10"/><circle cx="82" cy="42" r="9"/><circle cx="37" cy="50" r="6.5"/><circle cx="84" cy="51" r="6.5"/></g>`,
    5: `<path d="M35 56c-3-24 11-34 26-34 16 0 27 11 24 34-4-12-12-18-24-19-11 1-21 7-26 19z" fill="${hair}"/>`,
    6: `<circle cx="60" cy="19" r="10" fill="${hair}"/><path d="M35 52c-2-21 10-30 25-30s27 9 25 30c-5-11-13-16-25-16s-20 5-25 16z" fill="${hair}"/>`,
    7: `<path d="M35 52c-2-21 10-30 25-30s27 9 25 30c-5-11-13-16-25-16s-20 5-25 16z" fill="${hair}"/>`,
    8: `<path d="M35 50l4-14 6 6 5-15 7 11 6-13 6 13 7-9 3 13 6-3-1 15c-6-9-14-13-25-13s-18 4-24 9z" fill="${hair}"/>`,
    9: `<path d="M34 50c0-8 4-13 9-15 10 4 24 4 34 0 5 2 9 7 9 15-6-7-15-10-26-10s-20 3-26 10z" fill="${shade(hair, 0.9)}"/>`,
    10: `<path d="M34 58c-3-26 12-36 26-36s29 10 26 36c-4-14-13-21-26-21s-22 7-26 21z" fill="${hair}"/>`,
  };
  if (front[c.hair]) p.push(front[c.hair]);
  // glasses
  const glasses: Record<number, string> = {
    1: `<g stroke="${ink}" stroke-width="2" fill="rgba(255,255,255,.18)"><circle cx="50" cy="53" r="7.5"/><circle cx="70" cy="53" r="7.5"/></g><path d="M57.5 53h5M42.5 52l-6-2M77.5 52l6-2" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>`,
    2: `<g stroke="${ink}" stroke-width="2" fill="rgba(255,255,255,.18)"><rect x="41.5" y="47" width="16" height="12" rx="3"/><rect x="62.5" y="47" width="16" height="12" rx="3"/></g><path d="M57.5 52h5M41.5 51l-5-2M78.5 51l5-2" stroke="${ink}" stroke-width="2" stroke-linecap="round"/>`,
    3: `<path d="M40 48h18v6c0 5-4 7-9 7s-9-2-9-7zM62 48h18v6c0 5-4 7-9 7s-9-2-9-7z" fill="#111827"/><path d="M58 50h4M40 49l-4-2M80 49l4-2" stroke="#111827" stroke-width="2" stroke-linecap="round"/><path d="M44 51l4-2M66 51l4-2" stroke="#fff" stroke-width="1.6" stroke-linecap="round" opacity=".6"/>`,
    4: `<path d="M40 49q9-5 18 1-1 9-9 9t-9-10zM62 50q9-6 18-1 0 10-9 10t-9-9z" fill="rgba(255,255,255,.2)" stroke="${ink}" stroke-width="2" stroke-linejoin="round"/><path d="M58 52h4" stroke="${ink}" stroke-width="2"/>`,
  };
  if (glasses[c.glasses]) p.push(glasses[c.glasses]);
  // headwear
  const hats: Record<number, string> = {
    1: `<path d="M34 42c0-16 12-24 26-24s26 8 26 24z" fill="${shirt === '#ffffff' ? '#1f4bff' : shade(shirt, 0.85)}"/><path d="M60 42h34c0 4-4 6-10 6H60z" fill="${shade(shirt === '#ffffff' ? '#1f4bff' : shirt, 0.7)}"/><circle cx="60" cy="19" r="2.4" fill="${shade(shirt === '#ffffff' ? '#1f4bff' : shirt, 0.7)}"/>`,
    2: `<path d="M33 44c0-17 12-27 27-27s27 10 27 27z" fill="#fe4a23"/><rect x="32" y="40" width="56" height="9" rx="4.5" fill="${shade('#fe4a23', 0.78)}"/><circle cx="60" cy="15" r="5" fill="#fff"/>`,
    3: `<path d="M35 41q25-9 50 0v6q-25-9-50 0z" fill="#ffc62e"/>`,
    4: `<path d="M33 46c0-20 12-30 27-30s27 10 27 30c-8-5-17-7-27-7s-19 2-27 7z" fill="#f59e0b"/><path d="M38 38c8-10 30-14 44 0M44 30c6-6 22-8 32 2" stroke="${shade('#f59e0b', 0.75)}" stroke-width="2.2" fill="none" stroke-linecap="round"/>`,
  };
  if (hats[c.hat]) p.push(hats[c.hat]);
  p.push('</g>');
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 120 120" width="${size}" height="${size}">${p.join('')}</svg>`;
}

export const avatarDataUri = (cfg: AvatarConfig) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(avatarSvg(cfg));
/** where a person's saved avatar is served (the version busts caches when they change it) */
export const avatarUrl = (uid: string, version: number) => `/api/avatar/${encodeURIComponent(uid)}?v=${version}`;
