'use client';
/**
 * Under each insight: reactions, share, and comments. Reading needs no account; reacting and commenting ask for Google
 * sign-in (Firebase, lib/firebase-client.ts). Comments by Beyondlogik admins carry a "Beyondlogik" badge.
 */
import { useEffect, useState } from 'react';
import { REACTIONS, type PublicComment, type ReactionType } from '@/lib/insights-shared';
import { api, signInConfigured, signInWithGoogle, signOutSite, whoAmI, type Me } from '@/lib/firebase-client';
import { openAvatarMaker } from '@/lib/avatar-maker';

const ICONS: Record<ReactionType, React.ReactNode> = {
  like: <path d="M7 10v10H4V10h3zm2 10V10l4-7c1.2 0 2 1 1.8 2.2L14 9h5.2a2 2 0 0 1 2 2.4l-1.5 7A2 2 0 0 1 17.7 20H9z" />,
  insightful: <><path d="M9 18h6M10 21h4" /><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.5 1.1 1.3 1.1 2.2h5c0-.9.4-1.7 1.1-2.2A6 6 0 0 0 12 3z" /></>,
  love: <path d="M12 20s-7.5-4.6-9-9.3C2 7.6 4 5 6.8 5c1.9 0 3.3 1 4.2 2.4h2C13.9 6 15.3 5 17.2 5 20 5 22 7.6 21 10.7 19.5 15.4 12 20 12 20z" />,
  celebrate: <><path d="M4 20l5-13 8 8-13 5z" /><path d="M14 4c0 1.5 1 2 2 2M18 8c1.5 0 2 1 2 2M17 3l.5 1M21 6l-1 .5" /></>,
};
const Icon = ({ t }: { t: ReactionType }) => <svg viewBox="0 0 24 24" aria-hidden="true">{ICONS[t]}</svg>;

const ago = (iso: string) => {
  const s = (Date.now() - Date.parse(iso)) / 1000;
  if (s < 60) return 'just now';
  const units: [number, string][] = [[60, 'minute'], [3600, 'hour'], [86400, 'day'], [604800, 'week'], [2629800, 'month'], [31557600, 'year']];
  let u = units[0];
  for (const x of units) if (s >= x[0]) u = x;
  const n = Math.floor(s / u[0]);
  return `${n} ${u[1]}${n > 1 ? 's' : ''} ago`;
};

export default function Engage({ slug, title, commentsOpen }: { slug: string; title: string; commentsOpen: boolean }) {
  const [me, setMe] = useState<Me | null>(null);
  const [counts, setCounts] = useState<{ byType: Partial<Record<ReactionType, number>>; total: number; mine: ReactionType | null }>({ byType: {}, total: 0, mine: null });
  const [list, setList] = useState<PublicComment[] | null>(null);
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ msg: string; error?: boolean } | null>(null);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    whoAmI().then(setMe).catch(() => setMe({ user: null, admin: [] }));
    api<typeof counts>(`/api/insights/${slug}/reactions`).then(setCounts).catch(() => {});
    if (commentsOpen) api<{ comments: PublicComment[] }>(`/api/insights/${slug}/comments`).then((r) => setList(r.comments)).catch(() => setList([]));
  }, [slug, commentsOpen]);

  const flash = (msg: string, error = false) => { setNote({ msg, error }); window.setTimeout(() => setNote(null), 4000); };

  /** run fn signed in: if needed, sign in with Google first */
  async function withUser(fn: () => Promise<void>) {
    if (me?.user) return fn();
    if (!signInConfigured()) return flash('Sign-in is not available yet.', true);
    try {
      setBusy(true);
      const m = await signInWithGoogle();
      setMe(m);
      await fn();
    } catch (e) {
      if (!(e as { cancelled?: boolean }).cancelled) flash((e as Error).message, true);
    } finally { setBusy(false); }
  }

  const react = (t: ReactionType) => withUser(async () => {
    const prev = counts;
    const mine = counts.mine === t ? null : t; // optimistic
    const byType = { ...counts.byType };
    if (counts.mine) byType[counts.mine] = Math.max(0, (byType[counts.mine] || 0) - 1);
    if (mine) byType[mine] = (byType[mine] || 0) + 1;
    setCounts({ byType, mine, total: counts.total + (mine ? 1 : 0) - (counts.mine ? 1 : 0) });
    try { setCounts(await api(`/api/insights/${slug}/reactions`, { body: { type: t } })); }
    catch (e) { setCounts(prev); flash((e as Error).message, true); }
  });

  const post = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.trim();
    if (t.length < 2) return;
    const run = async () => {
      setBusy(true);
      try {
        const r = await api<{ comment: PublicComment }>(`/api/insights/${slug}/comments`, { body: { text: t } });
        setList((l) => [...(l || []), r.comment]);
        setText('');
      } catch (err) { flash((err as Error).message, true); }
      finally { setBusy(false); }
    };
    withUser(run);
  };

  const remove = async (id: string) => {
    try {
      await api(`/api/insights/${slug}/comments/${id}`, { method: 'DELETE' });
      setList((l) => (l || []).filter((c) => c.id !== id));
    } catch (e) { flash((e as Error).message, true); }
  };

  const share = async () => {
    const url = location.origin + `/insights/${slug}`;
    if (navigator.share) { try { await navigator.share({ title, url }); return; } catch { return; } }
    try { await navigator.clipboard.writeText(url); setCopied(true); window.setTimeout(() => setCopied(false), 2000); } catch { flash('Copy the address from the address bar.'); }
  };
  const enc = encodeURIComponent;
  const [pageUrl, setPageUrl] = useState(''); // set after hydration, so server and browser render the same links
  useEffect(() => { setPageUrl(location.origin + `/insights/${slug}`); }, [slug]);
  const isAdmin = !!me?.admin?.length;

  return (
    <section className="bl-engage" aria-label="Reactions and comments">
      <div className="bl-react-row">
        <div className="bl-reactions" role="group" aria-label="React to this insight">
          {REACTIONS.map((r) => (
            <button key={r.type} type="button" className={`bl-react${counts.mine === r.type ? ' is-on' : ''}`} aria-pressed={counts.mine === r.type}
              onClick={() => react(r.type)} disabled={busy} title={r.label}>
              <Icon t={r.type} /><span className="bl-react-label">{r.label}</span>
              {(counts.byType[r.type] || 0) > 0 && <span className="bl-react-n">{counts.byType[r.type]}</span>}
            </button>
          ))}
        </div>
        <div className="bl-share">
          <a href={`https://www.linkedin.com/sharing/share-offsite/?url=${enc(pageUrl)}`} target="_blank" rel="noopener noreferrer" aria-label="Share on LinkedIn">
            <svg viewBox="0 0 24 24"><path d="M5 9h3v10H5zM6.5 4.5a1.75 1.75 0 1 1 0 3.5 1.75 1.75 0 0 1 0-3.5zM10 9h2.9v1.4c.4-.8 1.4-1.6 3-1.6 3.1 0 3.6 2 3.6 4.7V19h-3v-4.8c0-1.1 0-2.6-1.6-2.6s-1.9 1.2-1.9 2.5V19H10z" /></svg>
          </a>
          <a href={`https://wa.me/?text=${enc(title + ' ' + pageUrl)}`} target="_blank" rel="noopener noreferrer" aria-label="Share on WhatsApp">
            <svg viewBox="0 0 24 24"><path d="M12 3a9 9 0 0 0-7.8 13.5L3 21l4.6-1.2A9 9 0 1 0 12 3zm0 16.4a7.4 7.4 0 0 1-3.8-1l-.3-.2-2.7.7.7-2.6-.2-.3A7.4 7.4 0 1 1 12 19.4zm4.1-5.5c-.2-.1-1.3-.7-1.5-.7-.2-.1-.4-.1-.5.1l-.7.9c-.1.2-.3.2-.5.1a6 6 0 0 1-3-2.6c-.2-.4.2-.4.6-1.2.1-.1 0-.3 0-.4l-.7-1.6c-.2-.4-.4-.4-.5-.4h-.5a.9.9 0 0 0-.6.3 2.7 2.7 0 0 0-.9 2c0 1.2.9 2.4 1 2.5.1.2 1.7 2.7 4.2 3.7 1.6.7 2.2.7 3 .6.5-.1 1.3-.5 1.5-1.1.2-.5.2-1 .1-1.1l-.5-.2z" /></svg>
          </a>
          <button type="button" onClick={share} aria-label="Share or copy link">
            <svg viewBox="0 0 24 24"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 1 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 1 0 5.7 5.7l1-1" /></svg>
            <span>{copied ? 'Link copied' : 'Share'}</span>
          </button>
        </div>
      </div>

      {commentsOpen && (
        <div className="bl-comments" id="comments">
          <div className="bl-comments-head">
            <h2>{list === null ? 'Comments' : list.length === 0 ? 'Comments' : `${list.length} comment${list.length > 1 ? 's' : ''}`}</h2>
            {me?.user && (
              <span className="bl-me">
                {me.user.picture && <img src={me.user.picture} alt="" width={28} height={28} referrerPolicy="no-referrer" />}
                {me.user.name}
                <button type="button" onClick={async () => {
                  const r = await openAvatarMaker({ mode: me.user?.picture?.startsWith('/api/avatar/') ? 'edit' : 'new', title: 'Your avatar', lede: 'Shown next to your comments here and everything you post on beyondlogik.com.' });
                  if (r && me.user) setMe({ ...me, user: { ...me.user, picture: r.picture } });
                }}>Avatar</button>
                <button type="button" onClick={() => signOutSite().then(() => setMe({ user: null, admin: [] })).catch(() => {})}>Sign out</button>
              </span>
            )}
          </div>
          <form className="bl-comment-form" onSubmit={post}>
            <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={me?.user ? 'Share your thoughts…' : 'Share your thoughts… (you will sign in with Google)'}
              rows={3} maxLength={2000} aria-label="Your comment" />
            <div className="bl-comment-actions">
              <span className="bl-count">{text.length > 1800 ? `${2000 - text.length} left` : ''}</span>
              <button type="submit" disabled={busy || text.trim().length < 2}>
                {!me?.user && <svg viewBox="0 0 48 48" aria-hidden="true" className="bl-g"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.8 6C12.3 13.4 17.7 9.5 24 9.5z" /><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" /><path fill="#FBBC05" d="M10.4 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.3.8-4.7l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.7l7.8-6z" /><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.7-3.9-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z" /></svg>}
                {busy ? 'Posting…' : me?.user ? 'Post comment' : 'Sign in & post'}
              </button>
            </div>
          </form>
          {list === null ? <p className="bl-muted">Loading comments…</p> : list.length === 0 ? <p className="bl-muted">No comments yet. Start the conversation.</p> : (
            <ul className="bl-comment-list">
              {list.map((c) => (
                <li key={c.id} className="bl-comment">
                  {c.author.picture ? <img src={c.author.picture} alt="" width={40} height={40} referrerPolicy="no-referrer" /> : <span className="bl-initial">{c.author.name.slice(0, 1)}</span>}
                  <div>
                    <p className="bl-comment-head">
                      <strong>{c.author.name}</strong>{c.team && <span className="bl-team">Beyondlogik</span>}
                      <time dateTime={c.createdAt} title={new Date(c.createdAt).toLocaleString()}>{ago(c.createdAt)}</time>
                      {(c.mine || isAdmin) && <button type="button" className="bl-del" onClick={() => remove(c.id)}>Delete</button>}
                    </p>
                    <p className="bl-comment-text">{c.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
      {note && <p className={`bl-note-msg${note.error ? ' is-error' : ''}`} role="status">{note.msg}</p>}
    </section>
  );
}
