'use client';
/**
 * Shared by the public problem pages (/sirpi/problems, /sirpi/problems/<id>): who is signed in, the Google sign-in
 * dialog (the site-wide sign-in), voting and a toast. Same API and rules as the contest on /sirpi (lib/sirpi/contest.ts).
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { signInConfigured, signInWithGoogle, signOutSite } from '@/lib/firebase-client';
import { openAvatarMaker } from '@/lib/avatar-maker';
import { captureRef, shareContest } from '@/lib/sirpi/share';

export type Quota = { postsUsed: number; postLimit: number; votesUsed: number; voteLimit: number; voteAllowance: number; shareBonus: number; shareEarned: boolean };
export type MailChoice = { activity: boolean; news: boolean | null; tz: string | null };
export type Me = { id: string; name: string; firstName: string; picture: string | null; hasAvatar?: boolean; quota: Quota | null; refCode: string | null; mail?: MailChoice | null } | null;
const myZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;
/** email choices (/api/mail/prefs): reminders only if they said yes; the time zone, so emails arrive by day */
const savePrefs = (patch: { news?: boolean }) => fetch('/api/mail/prefs', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ tz: myZone(), ...patch }) })
  .then((r) => (r.ok ? r.json() : null)).then((j) => (j?.prefs ? { activity: j.prefs.activity, news: j.prefs.news, tz: j.prefs.tz } as MailChoice : null)).catch(() => null);

const G = <svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.4 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" /><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.8-6z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.7-3.9-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z" /></svg>;

export async function sirpiApi<T>(path: string, body?: unknown): Promise<T> {
  const r = await fetch('/api/sirpi' + path, {
    method: body === undefined ? 'GET' : 'POST', credentials: 'same-origin',
    headers: body === undefined ? {} : { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || (r.status >= 500 ? 'the contest server is not reachable' : `HTTP ${r.status}`)), { status: r.status });
  return j as T;
}
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

export function useSirpi() {
  const [me, setMe] = useState<Me>(null);
  const [ready, setReady] = useState(false);
  const [login, setLogin] = useState<string | null>(null); // why we ask them to sign in
  const [msg, setMsg] = useState('');
  const [toastMsg, setToast] = useState<{ text: string; error: boolean } | null>(null);
  const pending = useRef<(() => void) | null>(null);
  const toastT = useRef(0);
  const dlg = useRef<HTMLDialogElement>(null);

  const news = useRef<HTMLInputElement>(null);
  const setMail = useCallback((mail: MailChoice | null) => { if (mail) setMe((m) => (m ? { ...m, mail } : m)); }, []);
  useEffect(() => {
    captureRef();
    sirpiApi<{ user: Me }>('/me').then((r) => { setMe(r.user); if (r.user?.mail && r.user.mail.tz !== myZone()) savePrefs({}).then(setMail); }).catch(() => {}).finally(() => setReady(true));
  }, [setMail]);
  useEffect(() => { const d = dlg.current; if (!d) return; if (login && !d.open) d.showModal(); if (!login && d.open) d.close(); }, [login]);

  const toast = useCallback((text: string, error = false) => {
    setToast({ text, error });
    clearTimeout(toastT.current);
    toastT.current = window.setTimeout(() => setToast(null), 3600);
  }, []);
  const requireLogin = useCallback((why: string, then: () => void) => {
    if (me) { then(); return; }
    pending.current = then; setMsg(''); if (news.current) news.current.checked = false; setLogin(why);
  }, [me]);
  const signIn = async () => {
    setMsg('Signing you in…');
    try {
      await signInWithGoogle();
      const r = await sirpiApi<{ user: Me }>('/me');
      if (!r.user) throw new Error('Sign-in did not complete. Please try again.');
      setMe(r.user); setLogin(null); toast(`Welcome, ${r.user.firstName}!`);
      if (news.current?.checked) savePrefs({ news: true }).then(setMail);
      else if (r.user.mail?.news === null) savePrefs({ news: false }).then(setMail); // asked and left unticked
      const p = pending.current; pending.current = null;
      p?.();
    } catch (e) { setMsg((e as { cancelled?: boolean }).cancelled ? '' : (e as Error).message); }
  };
  const signOut = async () => { try { await signOutSite(); } catch { /* the cookie expires anyway */ } setMe(null); toast('Signed out.'); };
  const editAvatar = async () => {
    if (!me) return;
    const r = await openAvatarMaker({ mode: me.hasAvatar ? 'edit' : 'new', mount: document.querySelector('.bl-sirpi') as HTMLElement });
    if (r) { setMe({ ...me, picture: r.picture, hasAvatar: !!r.picture?.startsWith('/api/avatar/') }); toast('Avatar saved.'); }
  };
  /** vote or take it back; returns the new state, or null if it failed (they were told why) */
  const vote = useCallback(async (id: string) => {
    try {
      const r = await sirpiApi<{ votes: number; voted: boolean; me: Quota }>(`/problems/${encodeURIComponent(id)}/vote`, {});
      if (r.me) setMe((m) => (m ? { ...m, quota: r.me } : m));
      return r;
    }
    catch (e) {
      const err = e as { status?: number; message: string };
      if (err.status === 401) { setMe(null); toast('Please sign in again.', true); } else toast(cap(err.message), true);
      return null;
    }
  }, [toast]);

  const ui = (
    <>
      <dialog className="sp-dialog sp-login" ref={dlg} aria-labelledby="sp-loginTitle" onClose={() => setLogin(null)}
        onClick={(e) => { if (e.target === e.currentTarget) setLogin(null); }}>
        <button type="button" className="sp-dialog__x" aria-label="Close" onClick={() => setLogin(null)}>×</button>
        <h3 id="sp-loginTitle">Sign in to {login || 'vote'}</h3>
        <p className="sp-login__lede">One Google account, one vote per problem. Only your first name, last initial and your photo (or the avatar you make) appear next to what you post.</p>
        <label className="sp-login__news"><input type="checkbox" ref={news} /><span>Also email me reminders: new contests, the last day, and news.</span></label>
        <div className="sp-login__google">
          {signInConfigured() ? <button type="button" className="sp-gsign" onClick={signIn}>{G}Continue with Google</button> : <p>Google sign-in is not switched on yet.</p>}
        </div>
        <p className="sp-login__fine">We email you when your own problems get votes or win. Change any email in <a href="/sirpi/email">Email settings</a>.</p>
        <p className="sp-login__msg sp-mono" role="status">{msg}</p>
      </dialog>
      <div className={`sp-toast${toastMsg ? ' sp-is-show' : ''}${toastMsg?.error ? ' sp-is-error' : ''}`} role="status" aria-live="polite">{toastMsg?.text}</div>
    </>
  );
  const share = async () => {
    if (!me?.refCode) return;
    const r = await shareContest(me.refCode);
    if (r === 'copied') toast('Link copied. Send it to a friend: your extra vote unlocks when they open it.');
    if (r === 'shared') toast('Shared! Your extra vote unlocks when your friend opens the link.');
    if (r === 'manual') toast(`Send this link to a friend: ${location.origin}/sirpi?ref=${me.refCode}`);
  };
  const setNews = (yes: boolean) => savePrefs({ news: yes }).then((mail) => { setMail(mail); if (mail) toast(yes ? 'Done. We’ll remind you.' : 'No reminders. You can change this in Email settings.'); });
  return { me, ready, requireLogin, signIn: () => requireLogin('vote', () => {}), signOut, editAvatar, vote, share, toast, setNews, ui };
}

/** a ballot box that takes an ink tick once you have voted, with the count beside it (as on /sirpi, lib/sirpi/contest.ts) */
export function VoteButton({ votes, voted, mine, open, onClick, big, text }: { votes: number; voted: boolean; mine: boolean; open: boolean; onClick: () => void; big?: boolean; text?: string }) {
  const disabled = mine || !open;
  const n = `${votes} ${votes === 1 ? 'vote' : 'votes'}`;
  const what = text ? `: ${text.length > 80 ? text.slice(0, 78) + '…' : text}` : '';
  const label = mine ? `Your problem, ${n}` : !open ? `${n}, voting has closed` : `${voted ? 'Take back your vote' : 'Vote'}${what} (${n})`;
  return (
    <button type="button" className={`sp-vote${voted ? ' sp-is-voted' : ''}${big ? ' sp-vote--big' : ''}`} disabled={disabled} aria-pressed={voted} aria-label={label}
      title={mine ? 'You can’t vote for your own problem' : !open ? 'Voting for this month has closed' : voted ? 'Take your vote back' : 'Vote for this problem'} onClick={onClick}>
      <span className="sp-vote__box" aria-hidden="true"><svg viewBox="0 0 24 24"><path pathLength={1} d="M4.6 12.9c1.8 1.3 3.3 2.9 4.6 4.9C11.7 12.4 15.4 7.9 20.2 4.4" /></svg></span>
      <span className="sp-vote__n">{votes}</span>
      <small>{mine ? 'yours' : voted ? 'voted' : votes === 1 ? 'vote' : 'votes'}</small>
    </button>
  );
}

export function Account({ s }: { s: ReturnType<typeof useSirpi> }) {
  if (!s.ready) return <div className="sp-account" aria-live="polite" />;
  return (
    <div className="sp-account" aria-live="polite">
      {s.me ? (
        <>
          {s.me.picture && <button type="button" className="sp-account__ava" onClick={s.editAvatar} title="Change your avatar"><img src={s.me.picture} alt="Your avatar" referrerPolicy="no-referrer" /></button>}
          <span>Signed in as <b>{s.me.firstName}</b></span>
          <button type="button" className="sp-linkbtn" onClick={s.editAvatar}>{s.me.hasAvatar ? 'Change avatar' : 'Make your avatar'}</button>
          <a className="sp-linkbtn" href="/sirpi/email">Email settings</a>
          <button type="button" className="sp-linkbtn" onClick={s.signOut}>Sign out</button>
          {s.me.mail && s.me.mail.news === null && (
            <div className="sp-account__news">
              <span>Want a reminder when a new contest opens and on its last day?</span>
              <button type="button" className="sp-account__yes" onClick={() => s.setNews(true)}>Yes, email me</button>
              <button type="button" className="sp-linkbtn" onClick={() => s.setNews(false)}>No thanks</button>
            </div>
          )}
          {s.me.quota && <VotesBar q={s.me.quota} canShare={!!s.me.refCode} onShare={s.share} />}
        </>
      ) : (
        <><button type="button" className="sp-gsign" onClick={s.signIn}>{G}Sign in with Google</button><span>to vote</span></>
      )}
    </div>
  );
}

/** votes left this month, and the extra vote for sharing (as on /sirpi) */
export function VotesBar({ q, canShare, onShare }: { q: Quota; canShare: boolean; onShare: () => void }) {
  const left = Math.max(0, q.voteAllowance - q.votesUsed);
  return (
    <div className="sp-votesbar sp-votesbar--inline">
      <span className="sp-votesbar__label sp-mono">Your ballot</span>
      <span className="sp-votesbar__dots" aria-hidden="true">
        {Array.from({ length: q.voteAllowance }, (_, i) => <i key={i} className={`${i < q.votesUsed ? 'is-used' : ''}${i >= q.voteLimit ? ' is-bonus' : ''}`} />)}
      </span>
      <span className="sp-votesbar__text"><b>{left}</b> of {q.voteAllowance} votes left this month</span>
      {q.shareBonus > 0 && canShare && (q.shareEarned
        ? <span className="sp-votesbar__earned">Extra vote earned for sharing</span>
        : <button type="button" className="sp-votesbar__share" onClick={onShare}>Share with a friend · +{q.shareBonus} vote{q.shareBonus === 1 ? '' : 's'}</button>)}
    </div>
  );
}
