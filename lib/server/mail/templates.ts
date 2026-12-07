/**
 * The Sirpi emails: one function per kind (lib/server/mail/kinds.ts), each returning a subject and the HTML and plain
 * text versions. Everything people typed (problem text, names, titles) is escaped. Sample data for the admin's preview
 * and test emails: sampleData().
 *
 * The design: the Beyondlogik logo, a coloured panel with one big thing to look at (the vote count, the prize, the
 * winner's stamp), the problem, where it stands, one clear button and share buttons. Email-safe HTML (tables, inline
 * styles). Two looks in one email:
 *   light  the inline styles (what every mail app shows by default, and Gmail always)
 *   dark   the <style> rules below, used by apps that support them (Apple Mail, Outlook, Samsung Mail), with the white
 *          logo. Gmail ignores them: on the web it shows the light design; its phone app darkens the light design itself,
 *          which is why the light logo has a fine white edge (logo.ts).
 */
import { sirpiContact } from '@/lib/content';
import { abs } from '@/lib/seo';
import { KINDS, type Kind } from './kinds';
import { LOGO_DARK_CID, LOGO_LIGHT_CID, LOGO_SIZE, logoAttachments } from './logo';
import { oneClickUrl, settingsUrl } from './prefs';

export type Problem = { id: string; text: string; votes: number; delta?: number; rank?: number; total?: number; author?: string };
type Standing = { leader?: number; daysLeft?: number };
type PrizeInfo = { prize: string | null; prizeImage?: string | null };
export interface MailData {
  welcome: PrizeInfo & { monthLabel: string; postLimit: number; voteLimit: number; shareBonus: number };
  winner: PrizeInfo & { monthLabel: string; problem: Problem; cash: boolean };
  milestone: Standing & { items: Problem[]; milestone: { type: 'votes'; n: number } | { type: 'top1' } | { type: 'top5' }; ref: string | null };
  votes_first: Standing & { items: Problem[]; ref: string | null };
  votes_digest: Standing & { items: Problem[]; ref: string | null };
  close_race: { problem: Problem; gap: number; daysLeft: number; ref: string | null };
  solution_for_you: { problem: { id: string; text: string }; title: string; builder: string };
  solution_staged: { problem: { id: string; text: string }; title: string };
  referral: { bonus: number; ref: string | null };
  month_open: PrizeInfo & { monthLabel: string; lastLabel: string; winner: Problem | null; top: Problem[]; postLimit: number; voteLimit: number };
  last_day_post: PrizeInfo & { monthLabel: string; votesLeft: number; top: Problem[] };
  last_day_vote: { monthLabel: string; votesLeft: number; top: Problem[] };
  nudge_new: { monthLabel: string; top: Problem[] };
  inactive_7: { newCount: number; top: Problem[]; mine: Problem[] };
  inactive_30: PrizeInfo & { monthLabel: string; top: Problem[] };
  inactive_90: Record<string, never>;
}
export interface Person { uid: string; firstName: string }

// ── colours: light (inline) and dark (the <style> block) ──
const INK = '#0b0b0b', MUTE = '#5f5f5f', LINE = '#e8e6e2', PAGE = '#f4f3f0', SOFT = '#f6f5f2', CARD = '#ffffff';
const ACCENT = '#fe4a23', BUTTON = '#cf3a0c', RED = '#c2361a';
const TONES = { orange: { bg: '#fff0ea', dark: '#2b1710' }, gold: { bg: '#fff4d6', dark: '#2a220d' }, blue: { bg: '#edf1ff', dark: '#131a33' } };
type Tone = keyof typeof TONES;
const FONT = `'Century Gothic', CenturyGothic, AppleGothic, Futura, 'Trebuchet MS', Arial, sans-serif`;

const DARK_RULES: [string, string][] = [
  ['.e-page', `background:#0d0d0d !important`], ['.e-card', `background:#171717 !important`], ['.e-soft', `background:#222222 !important`],
  ['.e-ink', `color:#f4f4f4 !important`], ['.e-mute', `color:#a9a9a9 !important`], ['.e-line', `border-color:#333333 !important`],
  ['.e-track', `background:#333333 !important`], ['.e-accent', `color:#ff7a57 !important`],
  ...Object.entries(TONES).map(([k, t]) => [`.e-tone-${k}`, `background:${t.dark} !important`] as [string, string]),
  ['.e-logo-light', `display:none !important`], ['.e-logo-dark', `display:block !important;max-height:none !important;overflow:visible !important`],
];
const STYLE = `:root{color-scheme:light dark;supported-color-schemes:light dark}
@media (prefers-color-scheme:dark){${DARK_RULES.map(([s, r]) => `${s}{${r}}`).join('')}}
${DARK_RULES.map(([s, r]) => `[data-ogsc] ${s},[data-ogsb] ${s}{${r}}`).join('')}
@media (max-width:520px){.e-pad{padding-left:20px !important;padding-right:20px !important}.e-h1{font-size:28px !important}.e-big{font-size:64px !important}.e-btn{width:100% !important}.e-btn a{display:block !important;text-align:center !important}.e-stat{font-size:20px !important}}`;

// ── small helpers ──
const esc = (s: unknown) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));
const clip = (s: string, n = 220) => (s.length > n ? s.slice(0, n - 1).trimEnd() + '…' : s);
const n = (k: number, one: string, many = one + 's') => `${k} ${k === 1 ? one : many}`;
const ordinal = (k: number) => { const s = ['th', 'st', 'nd', 'rd'], v = k % 100; return k + (s[(v - 20) % 10] || s[v] || s[0]); };
const link = (path: string) => abs(path);
const problemUrl = (id: string) => link(`/sirpi/problems/${id}`);
const contestUrl = () => link('/sirpi#sp-contest');
const writeUrl = () => link('/sirpi#sp-write');
const shareUrl = (ref: string | null, id?: string) => (id ? link(`/sirpi/problems/${id}${ref ? `?ref=${ref}` : ''}`) : link(`/sirpi${ref ? `?ref=${ref}` : ''}#sp-contest`));
const days = (d?: number) => (d && d > 0 ? n(d, 'day') + ' left' : '');

// ── building blocks: each returns [html, text] ──
type Block = [string, string];
const wrap = (html: string, margin = '0 0 20px') => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:${margin}"><tr><td>${html}</td></tr></table>`;
const p = (s: string): Block => [`<p class="e-ink" style="margin:0 0 16px;font:16px/1.65 ${FONT};color:${INK}">${esc(s)}</p>`, s];
const small = (s: string): Block => [`<p class="e-mute" style="margin:0 0 14px;font:13px/1.6 ${FONT};color:${MUTE}">${esc(s)}</p>`, s];
const label = (s: string): Block => [`<p class="e-mute" style="margin:4px 0 8px;font:bold 12px ${FONT};letter-spacing:.1em;text-transform:uppercase;color:${MUTE}">${esc(s)}</p>`, s];

/** the problem, in their own words */
const quote = (pr: { id: string; text: string }, meta = ''): Block => [
  wrap(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="e-soft" style="background:${SOFT};border-radius:10px">
<tr><td width="5" style="background:${ACCENT};border-radius:10px 0 0 10px;font-size:0">&nbsp;</td><td style="padding:18px 20px">
<a href="${esc(problemUrl(pr.id))}" class="e-ink" style="font:18px/1.45 ${FONT};color:${INK};text-decoration:none">“${esc(clip(pr.text))}”</a>
${meta ? `<div class="e-mute" style="margin-top:10px;font:12px/1.4 ${FONT};letter-spacing:.05em;text-transform:uppercase;color:${MUTE}">${esc(meta)}</div>` : ''}</td></tr></table>`),
  `"${clip(pr.text)}"${meta ? `\n(${meta})` : ''}\n${problemUrl(pr.id)}`,
];

/** where it stands: your votes against first place */
const race = (votes: number, leader: number | undefined, rank?: number): Block => {
  if (!leader) return ['', ''];
  const first = rank === 1 || votes >= leader;
  const bar = (who: string, v: number, color: string) => `<tr><td class="e-mute" style="padding:0 0 4px;font:13px ${FONT};color:${MUTE}">${esc(who)}</td><td align="right" class="e-ink" style="padding:0 0 4px;font:bold 13px ${FONT};color:${INK}">${esc(n(v, 'vote'))}</td></tr>
<tr><td colspan="2" style="padding:0 0 12px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="e-track" style="background:${LINE};border-radius:99px"><tr><td width="${Math.max(7, Math.round((v / leader) * 100))}%" height="10" style="background:${color};border-radius:99px;font-size:0;line-height:10px">&nbsp;</td><td style="font-size:0">&nbsp;</td></tr></table></td></tr>`;
  const need = leader - votes + 1;
  const caption = first ? 'You’re in first place. Hold it!' : `${n(need, 'more vote')} ${need === 1 ? 'puts' : 'put'} you in first place`;
  return [
    wrap(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${first ? bar('Your problem', votes, ACCENT) : bar('Your problem', votes, ACCENT) + bar('First place', leader, '#9a9a9a')}</table>
<div class="e-accent" style="font:bold 15px ${FONT};color:${RED}">${esc(caption)}</div>`),
    caption,
  ];
};

/** up to three numbers side by side */
const stats = (items: [string, string][]): Block => [
  wrap(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>${items.map(([v, k], i) =>
    `${i ? '<td width="10" style="font-size:0">&nbsp;</td>' : ''}<td class="e-soft" align="center" width="${Math.floor(100 / items.length)}%" style="background:${SOFT};border-radius:10px;padding:14px 6px"><div class="e-ink e-stat" style="font:bold 24px ${FONT};color:${INK}">${esc(v)}</div><div class="e-mute" style="margin-top:4px;font:11px ${FONT};letter-spacing:.08em;text-transform:uppercase;color:${MUTE}">${esc(k)}</div></td>`).join('')}</tr></table>`),
  items.map(([v, k]) => `${k}: ${v}`).join(' · '),
];

const list = (items: Problem[]): Block => [
  wrap(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items.map((it, i) =>
    `<tr><td class="e-line" valign="top" width="40" style="padding:14px 0;border-top:1px solid ${LINE};font:bold 20px ${FONT};color:${i === 0 ? ACCENT : '#a0a0a0'}">${i + 1}</td>
<td class="e-line" style="padding:14px 10px 14px 0;border-top:1px solid ${LINE}"><a class="e-ink" href="${esc(problemUrl(it.id))}" style="font:15px/1.5 ${FONT};color:${INK};text-decoration:none">${esc(clip(it.text, 150))}</a></td>
<td class="e-line" valign="top" align="right" style="padding:14px 0;border-top:1px solid ${LINE};white-space:nowrap"><span class="e-soft e-ink" style="display:inline-block;padding:4px 10px;background:${SOFT};border-radius:99px;font:bold 12px ${FONT};color:${INK}">▲ ${it.votes}</span></td></tr>`).join('')}</table>`),
  items.map((it, i) => `${i + 1}. ${clip(it.text, 150)} (${n(it.votes, 'vote')}) ${problemUrl(it.id)}`).join('\n'),
];

/** numbered steps (welcome, claiming a prize) */
const steps = (items: [string, string][]): Block => [
  wrap(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${items.map(([t, d], i) =>
    `<tr><td valign="top" width="46" style="padding:0 0 14px"><div style="width:32px;height:32px;border-radius:16px;background:${ACCENT};color:#ffffff;font:bold 15px/32px ${FONT};text-align:center">${i + 1}</div></td>
<td style="padding:0 0 14px"><div class="e-ink" style="font:bold 16px ${FONT};color:${INK}">${esc(t)}</div><div class="e-mute" style="font:14px/1.55 ${FONT};color:${MUTE}">${esc(d)}</div></td></tr>`).join('')}</table>`, '4px 0 10px'),
  items.map(([t, d], i) => `${i + 1}. ${t}: ${d}`).join('\n'),
];

const button = (text: string, href: string): Block => [
  `<table role="presentation" class="e-btn" cellpadding="0" cellspacing="0" style="margin:4px 0 20px"><tr><td style="background:${BUTTON};border-radius:99px"><a href="${esc(href)}" style="display:inline-block;padding:16px 34px;font:bold 16px ${FONT};color:#ffffff;text-decoration:none">${esc(text)} &rarr;</a></td></tr></table>`,
  `${text}: ${href}`,
];
const textLink = (text: string, href: string): Block => [`<p style="margin:0 0 16px;font:14px/1.6 ${FONT}"><a class="e-accent" href="${esc(href)}" style="color:${RED}">${esc(text)}</a></p>`, `${text}: ${href}`];

/** one tap to share it where friends are */
const share = (url: string, words: string, title = 'Get more votes: share it'): Block => {
  const e = encodeURIComponent;
  const links: [string, string][] = [
    ['WhatsApp', `https://wa.me/?text=${e(`${words} ${url}`)}`],
    ['X', `https://twitter.com/intent/tweet?text=${e(words)}&url=${e(url)}`],
    ['LinkedIn', `https://www.linkedin.com/sharing/share-offsite/?url=${e(url)}`],
  ];
  return [
    wrap(`<div class="e-mute" style="margin:0 0 8px;font:13px ${FONT};color:${MUTE}">${esc(title)}</div>${links.map(([k, h]) =>
      `<a class="e-ink e-line" href="${esc(h)}" style="display:inline-block;margin:0 8px 8px 0;padding:10px 18px;border:1px solid ${LINE};border-radius:99px;font:bold 13px ${FONT};color:${INK};text-decoration:none">${k}</a>`).join('')}`, '0 0 8px'),
    `${title}: ${url}`,
  ];
};
const quoted = (t: string) => `“${clip(t, 140)}”`;
const voteWords = (t: string) => `${quoted(t)} Vote for it in the Stupid Problem Prize:`;

// ── what sits in the coloured panel ──
const big = (value: string, caption: string) => `<div class="e-big e-ink" style="font:bold 76px/1 ${FONT};letter-spacing:-.03em;color:${INK}">${esc(value)}</div><div class="e-accent" style="margin-top:6px;font:bold 13px ${FONT};letter-spacing:.14em;text-transform:uppercase;color:${RED}">${esc(caption)}</div>`;
/** a ballot box with its tick, beside the number: the contest's own mark (orange: reads in light and dark) */
const ballot = (value: string, caption: string) => `<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr>
<td valign="middle" style="padding-right:18px"><div style="width:62px;height:62px;border:3px solid ${ACCENT};border-radius:8px;text-align:center;font:bold 46px/60px ${FONT};color:${ACCENT}">&#10003;</div></td>
<td valign="middle" align="left">${big(value, caption)}</td></tr></table>`;
const stamp = (text: string) => `<div class="e-accent" style="display:inline-block;padding:10px 22px;border:3px double ${RED};border-radius:6px;font:bold 17px ${FONT};letter-spacing:.2em;text-transform:uppercase;color:${RED}">&#9733; ${esc(text)} &#9733;</div>`;
const prizeShot = (info: PrizeInfo, caption: string) => info.prizeImage
  ? `<table role="presentation" cellpadding="0" cellspacing="0" align="center"><tr><td align="center" style="background:#ffffff;border-radius:14px;padding:10px"><img src="${esc(info.prizeImage)}" width="190" alt="${esc(info.prize || 'The prize')}" style="display:block;border:0;width:190px;height:auto;font:14px ${FONT};color:${INK}"></td></tr></table>
<div class="e-accent" style="margin-top:12px;font:bold 13px ${FONT};letter-spacing:.14em;text-transform:uppercase;color:${RED}">${esc(caption)}</div>`
  : info.prize ? big(info.prize, caption) : ballot('1', 'winner a month');

type Built = { subject: string; preheader: string; why: string; hero: { tone: Tone; eyebrow: string; art: string; title: string; sub: string }; blocks: Block[] };

const BUILD: { [K in Kind]: (d: MailData[K], who: Person) => Built } = {
  welcome: (d, who) => ({
    subject: `${who.firstName ? who.firstName + ', your' : 'Your'} stupid problem could win`,
    preheader: d.prize ? `This month’s prize: ${d.prize}. Post a problem, people vote.` : 'Post a problem, people vote, we build a fix for the winner.',
    why: 'you signed in to the Sirpi contest',
    hero: { tone: 'blue', eyebrow: 'Welcome to Sirpi', art: prizeShot(d, d.prize ? `${d.monthLabel} prize` : d.monthLabel), title: 'Your stupid problem could win.', sub: 'The silly everyday thing that annoys you? Post it. People vote. We build a fix for the winner.' },
    blocks: [
      steps([
        ['Post a problem', `Up to ${n(d.postLimit, 'problem')} a month, until 12:00 noon (India time) on the last day.`],
        ['Vote', `${n(d.voteLimit, 'vote')} a month for problems you have lived${d.shareBonus ? `, plus ${d.shareBonus} when a friend opens your share link` : ''}.`],
        ['Win', 'At midnight on the last day the most voted problem wins, and we build a fix for it.'],
      ]),
      button('Post your first problem', writeUrl()),
      textLink('Or see what others posted this month', link('/sirpi/problems')),
    ],
  }),
  winner: (d, who) => ({
    subject: `${who.firstName ? who.firstName + ', you' : 'You'} won! Claim your prize`,
    preheader: `Your problem got the most votes of ${d.monthLabel}. Reply within 14 days to claim ${d.prize || 'your prize'}.`,
    why: 'your problem won the contest',
    hero: { tone: 'gold', eyebrow: `${d.monthLabel} Stupid Problem Prize`, art: d.prizeImage ? prizeShot(d, 'Yours now') : stamp('Winner'), title: `You won${who.firstName ? ', ' + who.firstName : ''}!`, sub: `Your problem got the most votes${d.prize ? `. ${d.cash ? d.prize : d.prize.replace(/^the /, 'The ')} is yours` : ''}.` },
    blocks: [
      quote(d.problem, `${n(d.problem.votes, 'vote')} · winner of ${d.monthLabel}`),
      label('Claim it in 3 steps'),
      steps([
        ['Reply to this email', 'Within 14 days, from the address this arrived at.'],
        [d.cash ? 'Send your bank details' : 'Send your delivery address', d.cash ? 'Your full name and an account in India in your name.' : 'Your full name, a delivery address in India and a phone number.'],
        ['We send it', 'And we start carving a fix for your problem.'],
      ]),
      small('We never ask for passwords or card numbers.'),
      textLink('Prize rules (contest terms, section 9)', link('/sirpi/terms#prize')),
      share(problemUrl(d.problem.id), `My problem won the ${d.monthLabel} Stupid Problem Prize!`, 'Tell your friends'),
    ],
  }),
  milestone: (d, who) => {
    const m = d.milestone, it = d.items[0];
    const art = m.type === 'top1' ? ballot('#1', 'first place') : m.type === 'top5' ? ballot(`#${it.rank}`, 'in the top five') : ballot(String(m.n), 'votes and counting');
    return {
      subject: m.type === 'top1' ? `${who.firstName ? who.firstName + ', you’re' : 'You’re'} in first place` : m.type === 'top5' ? 'Your problem made the top five' : `${m.n} people feel your problem`,
      preheader: `${n(it.votes, 'vote')}${it.rank ? `, ${ordinal(it.rank)} of ${it.total}` : ''}. Share it to ${m.type === 'top1' ? 'stay ahead' : 'climb higher'}.`,
      why: 'you posted a problem to the contest',
      hero: { tone: 'orange', eyebrow: 'Milestone', art, title: m.type === 'top1' ? 'You’re leading!' : m.type === 'top5' ? 'Top five!' : 'You’re on a roll!', sub: m.type === 'top1' ? 'Nobody’s problem has more votes than yours right now.' : 'People are recognising themselves in your problem.' },
      blocks: [
        quote(it, `${n(it.votes, 'vote')}${it.rank ? ` · ${ordinal(it.rank)} of ${it.total}` : ''}`),
        race(it.votes, d.leader, it.rank),
        button(m.type === 'top1' ? 'Keep the lead' : 'Share your problem', shareUrl(d.ref, it.id)),
        share(shareUrl(d.ref, it.id), voteWords(it.text)),
      ],
    };
  },
  votes_first: (d, who) => {
    const it = d.items[0];
    return {
      subject: `${who.firstName ? who.firstName + ', your' : 'Your'} problem got its first vote`,
      preheader: `Someone else has lived it too: ${clip(it.text, 70)}`,
      why: 'you posted a problem to the contest',
      hero: { tone: 'orange', eyebrow: 'New vote', art: ballot(String(it.votes), it.votes === 1 ? 'first vote' : 'votes'), title: 'It’s not just you.', sub: 'Someone else has lived your problem, and they voted for it.' },
      blocks: [
        quote(it, n(it.votes, 'vote')),
        ...(it.rank ? [stats([[String(it.votes), it.votes === 1 ? 'vote' : 'votes'], [`#${it.rank}`, `of ${it.total}`], ...(d.daysLeft ? [[String(d.daysLeft), d.daysLeft === 1 ? 'day left' : 'days left'] as [string, string]] : [])])] : []),
        race(it.votes, d.leader, it.rank),
        p('Send it to three people who have lived the same thing. That’s how problems climb.'),
        button('Share your problem', shareUrl(d.ref, it.id)),
        share(shareUrl(d.ref, it.id), voteWords(it.text)),
      ],
    };
  },
  votes_digest: (d, who) => {
    const added = d.items.reduce((a, b) => a + (b.delta || 0), 0), it = d.items[0];
    return {
      subject: `+${n(added, 'vote')}${who.firstName ? `, ${who.firstName}` : ''}: your problem is ${it.rank ? `now ${ordinal(it.rank)}` : 'climbing'}`,
      preheader: `${days(d.daysLeft) || 'Keep sharing'}. ${clip(it.text, 70)}`,
      why: 'you posted a problem to the contest',
      hero: { tone: 'orange', eyebrow: 'Today', art: ballot(`+${added}`, added === 1 ? 'new vote' : 'new votes'), title: 'Your problem is moving.', sub: it.rank ? `You’re ${ordinal(it.rank)} of ${it.total} this month${d.daysLeft ? `, with ${n(d.daysLeft, 'day')} to go` : ''}.` : 'More people are feeling it.' },
      blocks: [
        ...d.items.slice(0, 3).map((x) => quote(x, `+${x.delta || 0} today · ${n(x.votes, 'vote')}${x.rank ? ` · ${ordinal(x.rank)} of ${x.total}` : ''}`)),
        race(it.votes, d.leader, it.rank),
        button('Share your problem', shareUrl(d.ref, it.id)),
        share(shareUrl(d.ref, it.id), voteWords(it.text)),
      ],
    };
  },
  close_race: (d, who) => ({
    subject: `${who.firstName ? who.firstName + ', only' : 'Only'} ${n(d.gap + 1, 'vote')} to first place`,
    preheader: `${n(d.daysLeft, 'day')} left. A couple of friends could do it.`,
    why: 'you posted a problem to the contest',
    hero: { tone: 'orange', eyebrow: `${n(d.daysLeft, 'day')} to go`, art: big(String(d.gap + 1), d.gap + 1 === 1 ? 'vote to first place' : 'votes to first place'), title: 'So close.', sub: 'The prize goes to the most voted problem at midnight on the last day. Yours is right there.' },
    blocks: [
      quote(d.problem, `${n(d.problem.votes, 'vote')}${d.problem.rank ? ` · ${ordinal(d.problem.rank)} of ${d.problem.total}` : ''}`),
      race(d.problem.votes, d.problem.votes + d.gap, d.problem.rank),
      button('Share it now', shareUrl(d.ref, d.problem.id)),
      share(shareUrl(d.ref, d.problem.id), voteWords(d.problem.text), 'Ask your friends'),
    ],
  }),
  solution_for_you: (d) => ({
    subject: 'Someone built a fix for your problem',
    preheader: `“${clip(d.title, 60)}” by ${d.builder}`,
    why: 'you posted a problem to the contest',
    hero: { tone: 'blue', eyebrow: 'A fix, for you', art: ballot('1', 'fix built'), title: 'Someone solved it.', sub: `${d.builder} built “${clip(d.title, 60)}” for your problem.` },
    blocks: [quote(d.problem), button('See the fix', problemUrl(d.problem.id)), share(problemUrl(d.problem.id), `Someone built a fix for ${quoted(d.problem.text)}`, 'Show your friends')],
  }),
  solution_staged: (d) => ({
    subject: 'Your solution is live on Sirpi',
    preheader: `“${clip(d.title, 60)}” is on the contest page with your name.`,
    why: 'you sent a solution to the contest',
    hero: { tone: 'blue', eyebrow: 'Built by you', art: stamp('Staged'), title: 'You’re on stage.', sub: `“${clip(d.title, 60)}” is now on the contest page, with your credit.` },
    blocks: [quote(d.problem), button('See it live', problemUrl(d.problem.id)), share(problemUrl(d.problem.id), `I built “${clip(d.title, 60)}” for the Stupid Problem Prize:`, 'Share your build')],
  }),
  referral: (d) => ({
    subject: d.bonus === 1 ? 'You’ve got a bonus vote' : `You’ve got ${d.bonus} bonus votes`,
    preheader: 'A friend opened your link. Use it before midnight on the last day.',
    why: 'you shared the contest',
    hero: { tone: 'blue', eyebrow: 'Thanks for sharing', art: ballot(`+${d.bonus}`, d.bonus === 1 ? 'bonus vote' : 'bonus votes'), title: 'Your friend showed up.', sub: `You have ${d.bonus === 1 ? 'an extra vote' : `${d.bonus} extra votes`} this month.` },
    blocks: [button('Use it now', link('/sirpi/problems'))],
  }),
  month_open: (d) => ({
    subject: `New month, new prize${d.prize ? `: win ${d.prize}` : ''}`,
    preheader: d.winner ? `Last month’s winner: “${clip(d.winner.text, 70)}”` : `${d.monthLabel} is open. Post your problem.`,
    why: 'you asked for Sirpi reminders and news',
    hero: { tone: 'blue', eyebrow: `${d.monthLabel} is open`, art: prizeShot(d, d.prize ? 'This month’s prize' : d.monthLabel), title: 'Fresh month. Fresh votes.', sub: `${n(d.postLimit, 'problem')} to post and ${n(d.voteLimit, 'vote')} to give.` },
    blocks: [
      ...(d.winner ? [label(`${d.lastLabel} winner`), quote(d.winner, `${d.winner.author || ''} · ${n(d.winner.votes, 'vote')}`)] : []),
      ...(d.top.length ? [label(`${d.lastLabel}’s most voted`), list(d.top.slice(0, 3))] : []),
      button('Post a problem', writeUrl()),
    ],
  }),
  last_day_post: (d) => ({
    subject: 'Last chance: posting closes at noon',
    preheader: d.prize ? `Post today to win ${d.prize}.` : 'Post before 12:00 noon India time.',
    why: 'you asked for Sirpi reminders and news',
    hero: { tone: 'orange', eyebrow: 'Last day', art: big('12:00', 'noon today, India time'), title: 'Got one? Post it now.', sub: `${d.prize ? `${d.prize.replace(/^the /, 'The ')} is up for grabs. ` : ''}Voting stays open until midnight.` },
    blocks: [
      button('Post before noon', writeUrl()),
      ...(d.top.length ? [label('The ones to beat'), list(d.top)] : []),
      ...(d.votesLeft ? [small(`You also have ${n(d.votesLeft, 'vote')} left to give.`)] : []),
    ],
  }),
  last_day_vote: (d) => ({
    subject: `Tonight decides it: ${n(d.votesLeft, 'vote')} left`,
    preheader: 'The winner is chosen at midnight India time.',
    why: 'you asked for Sirpi reminders and news',
    hero: { tone: 'orange', eyebrow: 'Voting ends at midnight', art: ballot(String(d.votesLeft), d.votesLeft === 1 ? 'vote left' : 'votes left'), title: 'You decide the winner.', sub: `Unused votes disappear at midnight India time.` },
    blocks: [...(d.top.length ? [label('Leading right now'), list(d.top)] : []), button('Vote now', link('/sirpi/problems'))],
  }),
  nudge_new: (d) => ({
    subject: 'Which of these have you lived?',
    preheader: d.top[0] ? clip(d.top[0].text, 90) : 'See what people are posting.',
    why: 'you asked for Sirpi reminders and news',
    hero: { tone: 'blue', eyebrow: d.monthLabel, art: ballot('✓', 'your vote counts'), title: 'Sound familiar?', sub: 'Tap one to vote for it. Or post the one that drives you mad.' },
    blocks: [list(d.top), button('Vote', link('/sirpi/problems')), textLink('Post your own', writeUrl())],
  }),
  inactive_7: (d) => ({
    subject: d.newCount ? `${n(d.newCount, 'new problem')} since you left` : 'You missed a few good ones',
    preheader: d.top[0] ? clip(d.top[0].text, 90) : 'What people are voting for.',
    why: 'you asked for Sirpi reminders and news',
    hero: { tone: 'blue', eyebrow: 'This week on Sirpi', art: d.newCount ? big(String(d.newCount), d.newCount === 1 ? 'new problem' : 'new problems') : ballot('✓', 'fresh votes'), title: 'Here’s what you missed.', sub: 'Your votes are waiting.' },
    blocks: [
      ...(d.mine.length ? [label('Your problems'), list(d.mine)] : []),
      ...(d.top.length ? [label('Most voted this month'), list(d.top)] : []),
      button('Back to the contest', contestUrl()),
    ],
  }),
  inactive_30: (d) => ({
    subject: `${d.monthLabel}: ${d.prize ? `${d.prize} is up for grabs` : 'a new prize is up for grabs'}`,
    preheader: 'A new month and a fresh set of votes for you.',
    why: 'you asked for Sirpi reminders and news',
    hero: { tone: 'blue', eyebrow: 'It’s been a while', art: prizeShot(d, d.prize ? 'This month’s prize' : d.monthLabel), title: 'New month, new prize.', sub: 'And a fresh set of votes with your name on them.' },
    blocks: [...(d.top.length ? [label('Leading now'), list(d.top)] : []), button('See the problems', contestUrl())],
  }),
  inactive_90: () => ({
    subject: 'Should we keep emailing you?',
    preheader: 'We will stop reminders unless you say yes.',
    why: 'you asked for Sirpi reminders and news',
    hero: { tone: 'blue', eyebrow: 'A quick question', art: ballot('?', 'still in?'), title: 'Still with us?', sub: 'We have not seen you in about three months.' },
    blocks: [p('So we are stopping reminders and news. If you would like to keep getting them, tell us below. Nothing else changes.'), ['__KEEP__', '__KEEP__']],
  }),
};

export function renderMail<K extends Kind>(kind: K, data: MailData[K], who: Person) {
  const b = BUILD[kind](data as never, who);
  const category = KINDS[kind].category;
  const unsubCategory = category === 'news' ? 'news' : 'activity';
  const settings = settingsUrl(who.uid);
  const off = settingsUrl(who.uid, `&off=${unsubCategory}`);
  const keep = button('Yes, keep emailing me', settingsUrl(who.uid, '&keep=1'));
  const blocks = b.blocks.map((x) => (x[0] === '__KEEP__' ? keep : x)).filter((x) => x[0]);
  const hello = who.firstName ? `Hi ${who.firstName},` : 'Hi,';
  const footer = `You get this because ${b.why}.`;
  const h = b.hero;
  const social = `<a class="e-ink" href="${esc(sirpiContact.social.instagram.split('?')[0])}" style="color:${INK};font-weight:bold;text-decoration:none">Instagram</a> &nbsp;·&nbsp; <a class="e-ink" href="${esc(sirpiContact.social.youtube)}" style="color:${INK};font-weight:bold;text-decoration:none">YouTube</a>`;
  const logo = (cid: string, cls: string) => `<img class="${cls}" src="cid:${cid}" width="${LOGO_SIZE.width}" height="${LOGO_SIZE.height}" alt="Beyondlogik" style="display:block;border:0;font:bold 20px ${FONT};color:${INK}">`;

  const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark"><title>${esc(b.subject)}</title>
<style>${STYLE}</style></head>
<body class="e-page" style="margin:0;padding:0;background:${PAGE}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(b.preheader)}${'&#8199;&#847; '.repeat(40)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="e-page" style="background:${PAGE}"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="e-card" style="max-width:600px;background:${CARD};border-radius:16px;overflow:hidden">
<tr><td class="e-pad" style="padding:22px 32px 18px"><table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td><a href="${esc(link('/'))}" style="text-decoration:none">${logo(LOGO_LIGHT_CID, 'e-logo-light')}<!--[if !mso]><!--><div class="e-logo-dark" style="display:none;max-height:0;overflow:hidden;mso-hide:all">${logo(LOGO_DARK_CID, '')}</div><!--<![endif]--></a></td>
<td align="right" class="e-mute" style="font:bold 11px ${FONT};letter-spacing:.12em;text-transform:uppercase;color:${MUTE}">Sirpi</td></tr></table></td></tr>
<tr><td style="height:4px;background:${ACCENT};font-size:0;line-height:4px">&nbsp;</td></tr>
<tr><td align="center" class="e-pad e-tone-${h.tone}" style="padding:36px 32px 34px;background:${TONES[h.tone].bg}">
<div class="e-accent" style="margin:0 0 20px;font:bold 12px ${FONT};letter-spacing:.18em;text-transform:uppercase;color:${RED}">${esc(h.eyebrow)}</div>
${h.art}
<h1 class="e-ink e-h1" style="margin:22px 0 8px;font:bold 34px/1.12 ${FONT};letter-spacing:-.02em;color:${INK}">${esc(h.title)}</h1>
<p class="e-mute" style="margin:0 auto;max-width:430px;font:16px/1.55 ${FONT};color:${MUTE}">${esc(h.sub)}</p>
</td></tr>
<tr><td class="e-pad" style="padding:30px 32px 10px">
<p class="e-ink" style="margin:0 0 16px;font:16px/1.65 ${FONT};color:${INK}">${esc(hello)}</p>
${blocks.map((x) => x[0]).join('\n')}
</td></tr>
<tr><td class="e-pad e-line" style="padding:20px 32px 28px;border-top:1px solid ${LINE}">
<p class="e-mute" style="margin:0 0 10px;font:13px ${FONT};color:${MUTE}">Follow Sirpi: ${social}</p>
<p class="e-mute" style="margin:0;font:12px/1.7 ${FONT};color:${MUTE}">${esc(footer)}<br><a class="e-mute" href="${esc(settings)}" style="color:${MUTE}">Email settings</a> &nbsp;·&nbsp; <a class="e-mute" href="${esc(off)}" style="color:${MUTE}">Unsubscribe from ${unsubCategory === 'news' ? 'reminders and news' : 'emails about your activity'}</a><br>Sirpi is the studio of Beyondlogik, Coimbatore and Madurai, India.</p>
</td></tr>
</table></td></tr></table></body></html>`;

  const text = [h.title, h.sub, '', hello, '', ...blocks.map((x) => x[1] + '\n'), '--', footer, `Email settings: ${settings}`, `Unsubscribe: ${off}`, 'Sirpi, the studio of Beyondlogik, Coimbatore and Madurai, India.'].join('\n');
  const headers: Record<string, string> = {
    'List-Unsubscribe': `<${oneClickUrl(who.uid, unsubCategory)}>, <mailto:sirpi@beyondlogik.com?subject=unsubscribe>`,
    'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
  };
  return { subject: b.subject.replace(/[\r\n]+/g, ' '), html, text, headers, attachments: logoAttachments() };
}

/** made-up data for the admin's preview and "send me a test" */
export function sampleData<K extends Kind>(kind: K, prizeImage: string | null = null): MailData[K] {
  const pr = (id: string, text: string, votes: number, extra: Partial<Problem> = {}): Problem => ({ id, text, votes, ...extra });
  const top = [
    pr('000000000000000000000001', 'Everyone stops right at the top of the escalator to check their phone.', 14, { author: 'Priya K.' }),
    pr('000000000000000000000002', 'The queue forms in front of the door that does not open.', 9),
    pr('000000000000000000000003', 'People honk the moment the light turns green, as if that moves the car in front.', 7),
  ];
  const mine = pr('000000000000000000000004', 'The office lift stops on every floor because someone presses both buttons.', 6, { delta: 3, rank: 4, total: 21 });
  const won = { prize: 'the White Hoodie', prizeImage };
  const all: MailData = {
    welcome: { ...won, monthLabel: 'December 2026', postLimit: 20, voteLimit: 5, shareBonus: 1 },
    winner: { ...won, monthLabel: 'December 2026', problem: { ...mine, votes: 18 }, cash: false },
    milestone: { items: [{ ...mine, votes: 10, rank: 2 }], milestone: { type: 'votes', n: 10 }, leader: 12, daysLeft: 9, ref: 'sample' },
    votes_first: { items: [{ ...mine, votes: 1, delta: 1, rank: 8 }], leader: 5, daysLeft: 24, ref: 'sample' },
    votes_digest: { items: [mine], leader: 14, daysLeft: 12, ref: 'sample' },
    close_race: { problem: { ...mine, votes: 12, rank: 2 }, gap: 2, daysLeft: 2, ref: 'sample' },
    solution_for_you: { problem: mine, title: 'LiftSense', builder: 'Arun M.' },
    solution_staged: { problem: top[0], title: 'Step Aside' },
    referral: { bonus: 1, ref: 'sample' },
    month_open: { ...won, monthLabel: 'January 2027', lastLabel: 'December 2026', winner: top[0], top, postLimit: 20, voteLimit: 5 },
    last_day_post: { ...won, monthLabel: 'December 2026', votesLeft: 3, top },
    last_day_vote: { monthLabel: 'December 2026', votesLeft: 2, top },
    nudge_new: { monthLabel: 'December 2026', top },
    inactive_7: { newCount: 11, top, mine: [mine] },
    inactive_30: { ...won, monthLabel: 'January 2027', top },
    inactive_90: {},
  };
  return all[kind];
}
