/**
 * Sirpi contest (the monthly Stupid Problem Prize). Data: the site's own API (/api/sirpi, MongoDB; lib/server/sirpi.ts).
 *  · the calendar (contest time zone): posting closes at 12:00 noon on the last day, voting goes on until midnight, when
 *    the winner is announced. The countdown (components/sirpi/ContestClock.tsx) runs to whichever comes next and names
 *    the moment in the visitor's own time zone; the form closes at noon by itself.
 *  · the section is laid out as a register (app/(site)/sirpi/page.tsx, .sp-reg in studio.css): votes are ballot boxes
 *    that take a tick, the prize card (components/sirpi/PrizeCard.tsx, lib/sirpi/prize.ts) circles the prize in ink
 *  · limits per person a month (admin settings): problems, votes (each on a different problem, never their own; a vote
 *    taken back can go elsewhere), and an extra vote once a friend opens their share link (lib/sirpi/share.ts)
 *  · leaderboard (top 5), the latest winner, staged solutions ("Built by the crowd"); every problem: /sirpi/problems
 *  · a first-time poster is offered the avatar maker (lib/avatar-maker.ts); the account line can change it any time
 *  · posting and voting need Google sign-in: the site-wide sign-in (Firebase, lib/firebase-client.ts)
 *  · only real posts are ever shown. If the backend is unreachable the section says so. Terms: /sirpi/terms
 */
import type { Ctx } from './film';
import { signInWithGoogle, signOutSite } from '@/lib/firebase-client';
import { openAvatarMaker } from '@/lib/avatar-maker';
import { cld } from '@/lib/markdown';
import { showPrize, type Prize } from './prize';
import { captureRef, shareContest } from './share';
import { PROBLEM_MAX } from './limits';
import { CONTEST_SEEN, DRAFT, contestMonth, countPromo, isContestHash, remember } from './promo';

const API = '/api/sirpi';
type Quota = { postsUsed: number; postLimit: number; votesUsed: number; voteLimit: number; voteAllowance: number; shareBonus: number; shareEarned: boolean };
type MailChoice = { activity: boolean; news: boolean | null; tz: string | null };
type User = { id: string; name: string; firstName: string; picture: string | null; hasAvatar?: boolean; quota: Quota | null; refCode: string | null; mail?: MailChoice | null };
type Item = { id: string; text: string; place: string; votes: number; voted: boolean; mine: boolean; author: { name: string; picture: string | null } };
type Winner = { month: string; monthLabel: string; id: string; text: string; author: string; picture: string | null; votes: number; prize: Prize };
type Solution = { id: string; problemId: string; problemText: string; title: string; summary: string; url: string; builder: { name: string; picture: string | null } };
type Config = {
  signIn: boolean; prize: Prize; month: string; monthLabel: string; phase: 'posting' | 'voting' | 'closed'; postingClosesAt: string; closesAt: string;
  postLimit: number; voteLimit: number; shareBonus: number; lastWinner: Winner | null; solutions: Solution[];
};
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Any = any;

const GOOGLE_G = '<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.4 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.7-3.9-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>';
const dayIST = (iso: string) => new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: 'Asia/Kolkata' });
/** a moment in the visitor's own time zone, e.g. "Wed, 31 Dec, 12:00 pm GMT+5:30" (the contest runs on India time) */
const localMoment = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });

export function initContest(ctx: Ctx) {
  const { root, on, every } = ctx;
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector(s) as T;
  const account = $('#sp-account'), board = $('#sp-board'), boardNote = $('#sp-boardNote');
  const loginDlg = $<HTMLDialogElement>('#sp-login');
  const form = $<HTMLFormElement>('#sp-entryForm');
  const text = $<HTMLTextAreaElement>('#sp-entryText'), where = $<HTMLInputElement>('#sp-entryWhere'), note = $('#sp-entryNote');
  const postBtn = $<HTMLButtonElement>('#sp-entryForm button[type="submit"]');
  const votesBar = $('#sp-votesBar');
  const toastEl = $('#sp-toast');

  let cfg: Config | null = null, me: User | null = null, offline = false;
  const items = new Map<string, Item>(); // every item on the leaderboard, by id

  /* ── helpers ── */
  async function api<T = Any>(path: string, body?: unknown): Promise<T> {
    const r = await fetch(API + path, {
      method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin',
      headers: body === undefined ? {} : { 'Content-Type': 'application/json', 'X-Sirpi': '1' },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    let j: Any = {};
    try { j = await r.json(); } catch { /* not JSON: the proxy could not reach the backend */ }
    if (!r.ok) throw Object.assign(new Error(j.error || (r.status >= 500 ? 'the contest server is not reachable' : 'HTTP ' + r.status)), { status: r.status, data: j });
    return j;
  }
  let toastT = 0;
  const toast = (msg: string, error = false, ms = 3600) => {
    toastEl.textContent = msg;
    toastEl.classList.toggle('sp-is-error', error);
    toastEl.classList.add('sp-is-show');
    clearTimeout(toastT);
    toastT = window.setTimeout(() => toastEl.classList.remove('sp-is-show'), ms);
  };
  const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  /* ── the calendar: countdown to noon (posting closes), then to midnight (the winner) ── */
  const clockEls = Array.from(root.querySelectorAll('#sp-clock b')) as HTMLElement[];
  const clockLabel = $('#sp-clockLabel');
  let refreshing = false;
  const target = () => {
    if (!cfg) { const t = new Date(); return new Date(t.getFullYear(), t.getMonth() + 1, 1).getTime(); }
    return cfg.phase === 'posting' ? Date.parse(cfg.postingClosesAt) : Date.parse(cfg.closesAt);
  };
  const tick = () => {
    if (cfg) {
      const now = Date.now();
      if (cfg.phase === 'posting' && now >= Date.parse(cfg.postingClosesAt)) { cfg.phase = 'voting'; applyPhase(); }
      if (now >= Date.parse(cfg.closesAt) && !refreshing) { refreshing = true; ctx.later(() => boot().finally(() => { refreshing = false; }), 2500); } // a new month: the winner is in
    }
    const s = Math.max(0, Math.floor((target() - Date.now()) / 1000));
    [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60].forEach((v, i) => (clockEls[i].textContent = String(v).padStart(2, '0')));
  };
  tick();
  every(tick, 1000);

  /** what changes between posting and voting-only: the countdown's label, the form, the note under it */
  function applyPhase() {
    if (!cfg) return;
    const voting = cfg.phase !== 'posting';
    clockLabel.textContent = voting ? 'Winner announced in' : 'Posting closes in';
    root.querySelector('#sp-fab')!.firstChild!.textContent = voting ? 'Vote before midnight ' : 'Post your problem ';
    $('#sp-clockWhen').textContent = `${localMoment(voting ? cfg.closesAt : cfg.postingClosesAt)}, your time`;
    form.classList.toggle('sp-is-closed', voting);
    text.disabled = where.disabled = voting;
    text.placeholder = voting ? `Posting for ${cfg.monthLabel} has closed. Vote for your favourites before midnight.` : 'e.g. Everyone stops right at the top of the escalator to check their phone.';
    postBtn.disabled = voting;
    renderNote();
  }
  function renderNote() {
    if (!cfg) return;
    if (cfg.phase !== 'posting') { note.textContent = `Posting closed at 12:00 noon · voting is open until midnight, when the winner is announced`; return; }
    const until = `until ${dayIST(cfg.postingClosesAt)}, 12:00 noon`;
    const q = me?.quota;
    note.textContent = me
      ? `Posting as ${me.firstName} · ${q ? `${Math.max(0, q.postLimit - q.postsUsed)} of ${q.postLimit} problems left` : `up to ${cfg.postLimit} problems`} · ${until}`
      : `Sign in with Google to post · up to ${cfg.postLimit} problems a month · ${until}`;
  }

  /** the rules in the intro follow the settings */
  function renderRules() {
    if (!cfg) return;
    $('#sp-ruPost').textContent = String(cfg.postLimit);
    $('#sp-ruVote').textContent = String(cfg.voteLimit);
    const share = $('#sp-ruShare');
    share.hidden = !cfg.shareBonus;
    share.textContent = `Share the contest with a friend for ${cfg.shareBonus === 1 ? 'one more' : `${cfg.shareBonus} more`}.`;
  }

  /* ── account ── */
  function renderAccount() {
    if (offline) { account.innerHTML = '<span>The contest is offline right now. Please check back soon.</span>'; votesBar.hidden = true; return; }
    if (me) {
      account.innerHTML = `${me.picture ? `<button type="button" class="sp-account__ava" data-avatar title="Change your avatar"><img src="${esc(me.picture)}" alt="Your avatar" referrerpolicy="no-referrer" /></button>` : ''}<span>Signed in as <b>${esc(me.firstName)}</b></span><button type="button" class="sp-linkbtn" data-avatar>${me.hasAvatar ? 'Change avatar' : 'Make your avatar'}</button><a class="sp-linkbtn" href="/sirpi/email">Email settings</a><button type="button" class="sp-linkbtn" data-signout>Sign out</button>${me.mail && me.mail.news === null ? `<div class="sp-account__news"><span>Want a reminder when a new contest opens and on its last day?</span><button type="button" class="sp-account__yes" data-news="yes">Yes, email me</button><button type="button" class="sp-linkbtn" data-news="no">No thanks</button></div>` : ''}`;
    } else if (cfg && !cfg.signIn) {
      account.innerHTML = '<span>Sign-in opens soon — you can already read this month’s problems.</span>';
    } else {
      account.innerHTML = `<button type="button" class="sp-gsign" data-signin>${GOOGLE_G}Sign in with Google</button><span>to post and vote</span>`;
    }
    renderNote();
    renderVotes();
  }
  on(account, 'click', (e: Event) => {
    const t = e.target as HTMLElement;
    if (t.closest('[data-signin]')) requireLogin('post and vote', () => {});
    if (t.closest('[data-signout]')) signOut();
    if (t.closest('[data-avatar]')) makeAvatar(me?.hasAvatar ? 'edit' : 'new');
    const news = t.closest<HTMLElement>('[data-news]')?.dataset.news;
    if (news) saveMail({ news: news === 'yes' }).then(() => { toast(news === 'yes' ? 'Done. We’ll remind you.' : 'No reminders. You can change this in Email settings.'); });
  });

  /* ── email choices (/api/mail/prefs): reminders only if they said yes; their time zone, so emails arrive by day ── */
  const myZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
  async function saveMail(patch: { news?: boolean }) {
    try {
      const r = await fetch('/api/mail/prefs', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tz: myZone(), ...patch }) });
      const j = await r.json();
      if (r.ok && me && j.prefs) { me.mail = { activity: j.prefs.activity, news: j.prefs.news, tz: j.prefs.tz }; renderAccount(); }
    } catch { /* asked again next time */ }
  }
  const syncZone = () => { if (me?.mail && me.mail.tz !== myZone()) saveMail({}); };

  /* ── votes left, and the extra vote for sharing ── */
  function renderVotes() {
    const q = me?.quota;
    if (!me || !q || !cfg) { votesBar.hidden = true; return; }
    votesBar.hidden = false;
    const left = Math.max(0, q.voteAllowance - q.votesUsed);
    // one box per vote: ticked once used; the share vote has a dashed box
    const boxes = Array.from({ length: q.voteAllowance }, (_, i) => `<i class="${i < q.votesUsed ? 'is-used' : ''}${i >= q.voteLimit ? ' is-bonus' : ''}"></i>`).join('');
    const share = !q.shareBonus || !me.refCode ? ''
      : q.shareEarned ? `<span class="sp-votesbar__earned">Extra vote earned for sharing</span>`
      : `<button type="button" class="sp-votesbar__share" data-share>Share with a friend · +${q.shareBonus} vote${q.shareBonus === 1 ? '' : 's'}</button>`;
    votesBar.innerHTML = `<span class="sp-votesbar__label sp-mono">Your ballot</span><span class="sp-votesbar__dots" aria-hidden="true">${boxes}</span><span class="sp-votesbar__text"><b>${left}</b> of ${q.voteAllowance} votes left this month</span>${share}`;
  }
  on(votesBar, 'click', async (e: Event) => {
    if (!(e.target as HTMLElement).closest('[data-share]') || !me?.refCode) return;
    const r = await shareContest(me.refCode);
    if (r === 'copied') toast('Link copied. Send it to a friend: your extra vote unlocks when they open it.', false, 5200);
    if (r === 'shared') toast('Shared! Your extra vote unlocks when your friend opens the link.', false, 5200);
    if (r === 'manual') toast(`Send this link to a friend: ${location.origin}/sirpi?ref=${me.refCode}`, false, 9000);
  });
  const refreshMe = async () => { try { const r = await api<{ user: User | null }>('/me'); if (r.user) { me = r.user; renderAccount(); } } catch { /* keep what we have */ } };

  /* ── avatar ── */
  const skipKey = () => `bl_avatar_skip:${me?.id}`;
  async function makeAvatar(mode: 'new' | 'edit') {
    if (!me) return false;
    const r = await openAvatarMaker({ mode, mount: root });
    if (!r) { if (mode === 'new') try { localStorage.setItem(skipKey(), '1'); } catch { /* private mode */ } return false; }
    me.picture = r.picture;
    me.hasAvatar = !!r.picture && r.picture.startsWith('/api/avatar/');
    renderAccount();
    toast(me.hasAvatar ? 'Avatar saved. It now shows wherever you take part.' : 'Back to your Google photo.');
    loadTop();
    return true;
  }
  /** before someone's first post: offer the avatar maker once (they can skip) */
  async function offerAvatar() {
    if (!me || me.hasAvatar) return;
    try { if (localStorage.getItem(skipKey())) return; } catch { /* ignore */ }
    await makeAvatar('new');
  }

  /* ── rows ── */
  function row(it: Item, rank: number) {
    items.set(it.id, it);
    const li = document.createElement('li');
    li.dataset.id = String(it.id);
    if (it.mine) li.classList.add('sp-is-mine');
    const by = `${it.author.picture ? `<img src="${esc(it.author.picture)}" alt="" referrerpolicy="no-referrer" />` : ''}by ${esc(it.author.name)}${it.mine ? ' (you)' : ''}`;
    li.innerHTML = `<span class="sp-board__rank" aria-hidden="true">${String(rank).padStart(2, '0')}</span>
      <div class="sp-board__text"><a href="/sirpi/problems/${encodeURIComponent(it.id)}" class="sp-board__link">${esc(it.text)}</a><span class="sp-board__where">${it.place ? esc(it.place) + ' · ' : ''}<span class="sp-board__by">${by}</span></span></div>`;
    const v = document.createElement('button');
    v.type = 'button';
    v.className = 'sp-vote';
    paintVote(v, it);
    li.appendChild(v);
    return li;
  }
  function paintVote(v: HTMLButtonElement, it: Item) {
    v.classList.toggle('sp-is-voted', it.voted);
    v.disabled = it.mine || offline;
    v.setAttribute('aria-pressed', String(it.voted));
    const n = `${it.votes} ${it.votes === 1 ? 'vote' : 'votes'}`;
    const short = it.text.length > 80 ? it.text.slice(0, 78) + '…' : it.text;
    v.setAttribute('aria-label', it.mine ? `Your problem, ${n}` : `${it.voted ? 'Take back your vote for' : 'Vote for'}: ${short} (${n})`);
    v.title = it.mine ? 'You can’t vote for your own problem' : it.voted ? 'Take your vote back' : 'Vote for this problem';
    // a ballot box: ticked in ink once you have voted
    v.innerHTML = `<span class="sp-vote__box" aria-hidden="true"><svg viewBox="0 0 24 24"><path pathLength="1" d="M4.6 12.9c1.8 1.3 3.3 2.9 4.6 4.9C11.7 12.4 15.4 7.9 20.2 4.4"/></svg></span><span class="sp-vote__n">${it.votes}</span><small>${it.mine ? 'yours' : it.voted ? 'voted' : it.votes === 1 ? 'vote' : 'votes'}</small>`;
  }
  const repaint = (id: string) => {
    const it = items.get(id);
    root.querySelectorAll(`li[data-id="${CSS.escape(id)}"] .sp-vote`).forEach((b) => paintVote(b as HTMLButtonElement, it));
  };
  const onVoteClick = (e: Event) => {
    const b = (e.target as HTMLElement).closest('.sp-vote') as HTMLButtonElement | null;
    if (!b || b.disabled) return;
    const id = (b.closest('li') as HTMLElement).dataset.id;
    requireLogin('vote', () => vote(id));
  };
  on(board, 'click', onVoteClick);

  async function vote(id: string) {
    const it = items.get(id);
    if (!it || it.mine) return;
    try {
      const r = await api<{ votes: number; voted: boolean; me: Quota }>(`/problems/${encodeURIComponent(id)}/vote`, {});
      const delta = r.voted === it.voted ? 0 : r.voted ? 1 : -1;
      it.votes = r.votes; it.voted = r.voted;
      repaint(id);
      bumpStats(0, delta);
      if (me && r.me) { me.quota = r.me; renderVotes(); }
      if (!r.voted && delta) toast('Vote taken back. You can give it to another problem.');
    } catch (e) { handleError(e); }
  }

  /* ── stats + leaderboard ── */
  const statP = $('#sp-statProblems'), statV = $('#sp-statVotes'), allCount = $('#sp-allCount');
  let stats = { problems: 0, votes: 0 };
  const paintStats = () => {
    statP.textContent = String(stats.problems);
    statV.textContent = String(stats.votes);
    $('#sp-statProblemsW').textContent = stats.problems === 1 ? 'problem' : 'problems';
    $('#sp-statVotesW').textContent = stats.votes === 1 ? 'vote' : 'votes';
    allCount.textContent = stats.problems ? `(${stats.problems})` : '';
    if (!offline) boardNote.textContent = stats.problems ? `${stats.votes} ${stats.votes === 1 ? 'vote' : 'votes'} so far` : '';
  };
  const bumpStats = (dp: number, dv: number) => { stats = { problems: stats.problems + dp, votes: stats.votes + dv }; paintStats(); };

  async function loadTop() {
    try {
      const r = await api<{ items: Item[]; stats: typeof stats }>('/problems?sort=top&limit=5');
      stats = r.stats; paintStats();
      board.textContent = '';
      if (!r.items.length) {
        board.innerHTML = '<li class="sp-board__empty">No problems yet this month. Write the first one down.</li>';
      } else {
        r.items.forEach((it, i) => board.appendChild(row(it, i + 1)));
      }
    } catch { goOffline(); }
  }
  function goOffline() {
    offline = true;
    board.textContent = '';
    board.innerHTML = '<li class="sp-board__empty">The contest is offline right now. Please check back soon.</li>';
    boardNote.textContent = '';
    renderAccount();
  }

  /* ── the latest winner, and solutions staged by the team ── */
  function renderWinner() {
    const w = cfg?.lastWinner, box = $<HTMLAnchorElement>('#sp-lastWinner');
    box.hidden = !w;
    if (!w) return;
    box.href = `/sirpi/problems/${encodeURIComponent(w.id)}`;
    $('#sp-lastWinnerTag').textContent = `Winner · ${w.monthLabel}`;
    $('#sp-lastWinnerText').textContent = `“${w.text}”`;
    const prize = !w.prize ? '' : w.prize.type === 'cash' ? ` · won ${w.prize.label}` : ` · won ${w.prize.name}`;
    $('#sp-lastWinnerBy').textContent = `${w.author} · ${w.votes} ${w.votes === 1 ? 'vote' : 'votes'}${prize}`;
  }
  function renderBuilt() {
    const list = cfg?.solutions || [], box = $('#sp-built');
    box.hidden = !list.length;
    $('#sp-builtList').innerHTML = list.map((x) => `
      <li class="sp-built__item">
        <p class="sp-built__for sp-mono">For: <a href="/sirpi/problems/${encodeURIComponent(x.problemId)}">${esc(x.problemText)}</a></p>
        <h4>${esc(x.title)}</h4>
        <p class="sp-built__sum">${esc(x.summary)}</p>
        <div class="sp-built__foot">
          <span class="sp-built__by">${x.builder.picture ? `<img src="${esc(x.builder.picture.startsWith('https://res.cloudinary') ? cld(x.builder.picture, 80) : x.builder.picture)}" alt="" referrerpolicy="no-referrer" />` : ''}Built by <b>${esc(x.builder.name)}</b></span>
          <a class="sp-built__open" href="${esc(x.url)}" target="_blank" rel="noopener nofollow ugc">See the solution</a>
        </div>
      </li>`).join('');
  }

  // close buttons and clicks on the backdrop
  for (const d of [loginDlg]) {
    on(d, 'click', (e: MouseEvent) => {
      if ((e.target as HTMLElement).closest('[data-close]')) { d.close(); return; }
      const r = d.getBoundingClientRect();
      if (e.target === d && (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom)) d.close();
    });
  }

  /* ── sign in with Google (the site-wide sign-in) ── */
  let pending: (() => void) | null = null;
  async function signedIn() {
    const { user } = await api<{ user: User | null }>('/me');
    if (!user) throw new Error('Sign-in did not complete. Please try again.');
    me = user;
    loginDlg.close();
    renderAccount();
    const wants = $<HTMLInputElement>('#sp-loginNews').checked;
    if (wants) saveMail({ news: true }); // ticked: yes
    else if (me.mail?.news === null) saveMail({ news: false }); // asked and left unticked: don't ask again
    toast(`Welcome, ${user.firstName}!`);
    await loadTop();
    const p = pending; pending = null;
    p?.();
  }
  function requireLogin(why: string, then: () => void) {
    if (me) { then(); return; }
    if (offline) { toast('The contest is offline right now.', true); return; }
    pending = then;
    $('#sp-loginWhy').textContent = why;
    const msg = $('#sp-loginMsg'), gbtn = $('#sp-gbtn');
    msg.textContent = '';
    gbtn.innerHTML = '';
    $<HTMLInputElement>('#sp-loginNews').checked = false;
    loginDlg.showModal();
    if (!cfg?.signIn) { msg.textContent = 'Google sign-in is not switched on yet.'; return; }
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'sp-gsign';
    b.innerHTML = `${GOOGLE_G}Continue with Google`;
    b.addEventListener('click', async () => {
      b.disabled = true;
      msg.textContent = 'Signing you in…';
      try { await signInWithGoogle(); await signedIn(); }
      catch (e) { msg.textContent = (e as { cancelled?: boolean }).cancelled ? '' : (e as Error).message; }
      finally { b.disabled = false; }
    });
    gbtn.appendChild(b);
    b.focus();
  }
  async function signOut() {
    try { await signOutSite(); } catch { /* the cookie expires anyway */ }
    me = null;
    renderAccount();
    toast('Signed out.');
    loadTop();
  }

  /* ── the way here: a problem typed in the home page popup, links to the form, the floating button ── */
  let draft = '';
  try { draft = sessionStorage.getItem(DRAFT) || ''; } catch { /* storage blocked */ }
  const writeBox = $('#sp-write'), fab = $<HTMLAnchorElement>('#sp-fab');
  const goTo = (el: HTMLElement, smooth: boolean) => {
    const top = el.getBoundingClientRect().top + window.scrollY - 90;
    if (ctx.lenis) ctx.lenis.scrollTo(top, smooth ? { duration: 1.2 } : { immediate: true });
    else window.scrollTo({ top, behavior: smooth && !ctx.reduce ? 'smooth' : 'auto' });
  };
  /** once the contest has loaded (its height settles): bring a popup draft or a #sp-write link to the form */
  function arrive() {
    if (draft && !text.disabled) {
      text.value = draft.slice(0, PROBLEM_MAX); count();
      goTo(writeBox, false);
      toast('Here’s your problem. Sign in if asked, then press “Post it”.', false, 6000);
    } else if (location.hash === '#sp-write') goTo(writeBox, false);
  }
  // the floating button shows until the form is reached
  let fabAt = 0;
  const showFab = () => {
    if (Date.now() - fabAt < 120) return;
    fabAt = Date.now();
    fab.classList.toggle('sp-is-show', writeBox.getBoundingClientRect().top > window.innerHeight * 0.9);
  };
  on(window, 'scroll', showFab, { passive: true });
  ctx.later(showFab, isContestHash(location.hash) ? 0 : 1200);
  on(fab, 'click', (e: Event) => {
    e.preventDefault();
    if (cfg && cfg.phase !== 'posting') { goTo($('#sp-contest'), true); return; }
    goTo(writeBox, true);
    ctx.later(() => text.focus({ preventScroll: true }), 1300);
  });
  // they reached the contest this month: no popup on the home page
  const seenIo = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { remember(CONTEST_SEEN, cfg?.month || contestMonth()); seenIo.disconnect(); } });
  seenIo.observe($('#sp-contest'));

  /* ── post a problem ── */
  const counter = $('#sp-entryCount');
  const count = () => {
    const n = text.value.length;
    counter.textContent = `${n} / ${PROBLEM_MAX}`;
    counter.classList.toggle('sp-is-near', n >= PROBLEM_MAX - 50);
  };
  on(text, 'input', count);
  on(form, 'submit', (ev: Event) => {
    ev.preventDefault();
    if (cfg && cfg.phase !== 'posting') { toast('Posting has closed for this month. You can still vote until midnight.', true); return; }
    const t = text.value.trim().replace(/\s+/g, ' ');
    if (t.length < 8) { toast('Tell us a little more (at least 8 characters).', true); text.focus(); return; }
    requireLogin('post your problem', async () => {
      postBtn.disabled = true;
      try {
        await offerAvatar(); // first post: they can make an avatar to go with it
        await api('/problems', { text: t, place: where.value.trim() });
        text.value = ''; where.value = ''; count();
        if (draft) { countPromo('posted'); draft = ''; try { sessionStorage.removeItem(DRAFT); } catch { /* gone with the tab */ } }
        toast('Posted! It’s on the register. Now get people to vote.');
        await Promise.all([loadTop(), refreshMe()]);
      } catch (e) { handleError(e); }
      finally { postBtn.disabled = cfg?.phase !== 'posting'; }
    });
  });

  function handleError(e: unknown) {
    const err = e as { status?: number; message: string };
    if (err.status === 401) { me = null; renderAccount(); toast('Please sign in again.', true); return; }
    if (err.status === 403 && cfg) { cfg.phase = 'voting'; applyPhase(); } // posting closed while the page was open
    toast(err.message.charAt(0).toUpperCase() + err.message.slice(1), true, 6000);
  }

  /* ── boot ── */
  async function boot() {
    try {
      const [c, m] = await Promise.all([api<Config>('/config'), api<{ user: User | null }>('/me')]);
      if (ctx.dead()) return;
      cfg = c; me = m.user;
      $('#sp-contestMonth').textContent = `${c.monthLabel} edition`;
      showPrize(root, c.prize);
      renderRules();
      applyPhase();
      tick();
      renderAccount();
      renderWinner();
      renderBuilt();
      syncZone();
      await loadTop();
      arrive();
    } catch {
      if (!ctx.dead()) goOffline();
    }
  }
  const prizeBox = $('#sp-prizeBox');
  const inkIo = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { prizeBox.classList.add('sp-is-in'); inkIo.disconnect(); } }, { threshold: 0.4 });
  inkIo.observe(prizeBox);

  captureRef(); // opened through a friend's share link
  boot();
  account.innerHTML = '<span>Connecting to the contest…</span>';

  return () => { clearTimeout(toastT); inkIo.disconnect(); seenIo.disconnect(); if (loginDlg.open) loginDlg.close(); };
}
