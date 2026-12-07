'use client';
/** /sirpi/email: the two kinds of Sirpi email, and the confirmations the email links lead to (/api/mail/prefs). */
import { useState } from 'react';
import { api } from '@/lib/firebase-client';

type Prefs = { activity: boolean; news: boolean | null; stopped: boolean; email: string };
const OFF_TEXT = { activity: 'emails about your problems', news: 'reminders and news', all: 'all Sirpi emails' };

export default function EmailPrefs({ token, initial, off, keep }: { token: string; initial: Prefs; off: 'activity' | 'news' | 'all' | null; keep: boolean }) {
  const [activity, setActivity] = useState(initial.activity);
  const [news, setNews] = useState(initial.news === true);
  const [saved, setSaved] = useState({ activity: initial.activity, news: initial.news === true });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(initial.stopped ? 'Emails to this address stopped after delivery problems. Turn a choice on and save to try again.' : '');
  const [error, setError] = useState(false);
  const [asked, setAsked] = useState(true);

  const save = async (patch: { activity?: boolean; news?: boolean }, done: string) => {
    setBusy(true); setError(false); setMsg('Saving…');
    try {
      const r = await api<{ prefs: Prefs }>('/api/mail/prefs', { body: { t: token || undefined, tz: Intl.DateTimeFormat().resolvedOptions().timeZone, ...patch } });
      setActivity(r.prefs.activity); setNews(r.prefs.news === true); setSaved({ activity: r.prefs.activity, news: r.prefs.news === true });
      setMsg(done); setAsked(false);
    } catch (e) { setError(true); setMsg((e as Error).message); }
    finally { setBusy(false); }
  };
  const dirty = activity !== saved.activity || news !== saved.news;

  return (
    <>
      {asked && off && (
        <div className="sp-mail__confirm">
          <p>Unsubscribe from {OFF_TEXT[off]}?</p>
          <button type="button" className="sp-btn" disabled={busy} onClick={() => save(off === 'all' ? { activity: false, news: false } : { [off]: false }, `Done: you won’t get ${OFF_TEXT[off]} any more.`)}>Yes, unsubscribe</button>
        </div>
      )}
      {asked && keep && !off && (
        <div className="sp-mail__confirm">
          <p>Keep getting reminders and news?</p>
          <button type="button" className="sp-btn" disabled={busy} onClick={() => save({ news: true }, 'Great, we’ll keep you posted.')}>Yes, keep emailing me</button>
        </div>
      )}
      <ul className="sp-mail__list">
        <li><label className="sp-mail__row">
          <input type="checkbox" checked={activity} onChange={(e) => setActivity(e.target.checked)} />
          <span><b>About your problems</b><small>Votes on your problems, milestones, winning the prize, fixes built for you, and extra votes you earn.</small></span>
        </label></li>
        <li><label className="sp-mail__row">
          <input type="checkbox" checked={news} onChange={(e) => setNews(e.target.checked)} />
          <span><b>Reminders and news</b><small>When a new month opens, the last day to post and vote, and now and then what you missed.</small></span>
        </label></li>
      </ul>
      <div className="sp-mail__actions">
        <button type="button" className="sp-btn" disabled={busy || !dirty} onClick={() => save({ activity, news }, 'Saved.')}>Save</button>
        <p className={`sp-mail__status${error ? ' is-error' : ''}`} role="status" aria-live="polite">{msg}</p>
      </div>
      <p className="sp-mail__note">At most one email a day and three a week, sent in your daytime (winners hear from us at once). We never share your address. See the <a href="/privacy-policy">Privacy Policy</a>.</p>
    </>
  );
}
