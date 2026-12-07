'use client';
/**
 * The home page's popup for the Sirpi contest: this month's prize, a box to type a problem right here (it is carried to
 * the contest form, /sirpi#sp-write, where they sign in and post), and the problems others posted.
 *   · appears after a third of the page is scrolled or after 10 seconds, once the cookie question is answered (or 30 s)
 *   · once per contest month, and not to people who already reached the contest this month
 *   · desktop: a dialog in the middle; phones: a sheet at the bottom, leaving the page visible (no dimmed screen)
 *   · switched on or off in the admin (Prize & rules); /?sirpi-popup shows it at once, to look at it (not counted)
 */
import { useEffect, useRef, useState } from 'react';
import { CLARITY_ID, EVENT, analyticsChoice } from '@/lib/consent';
import { cld } from '@/lib/markdown';
import { PROBLEM_MAX } from '@/lib/sirpi/limits';
import { CONTEST_SEEN, DRAFT, PROMO_SHOWN, contestMonth, countPromo, recall, remember } from '@/lib/sirpi/promo';
import './sirpi-promo.css';

type Prize = null | { type: 'cash'; label: string } | { type: 'goody'; name: string; image: string };
type View = { on: boolean; month: string; monthLabel: string; phase: 'posting' | 'voting' | 'closed'; postingClosesAt: string; prize: Prize; problems: number };

export default function SirpiPromo() {
  const [view, setView] = useState<View | null>(null);
  const ref = useRef<HTMLDialogElement>(null);
  const text = useRef<HTMLTextAreaElement>(null);
  const preview = useRef(false);

  // when to show it
  useEffect(() => {
    let alive = true;
    const cleanups: (() => void)[] = [];
    const wait = (ms: number) => new Promise<void>((r) => { const t = window.setTimeout(r, ms); cleanups.push(() => clearTimeout(t)); });
    const listen = (target: EventTarget, type: string, fn: () => void) => { target.addEventListener(type, fn, { passive: true } as AddEventListenerOptions); cleanups.push(() => target.removeEventListener(type, fn)); };

    const run = async () => {
      preview.current = new URLSearchParams(location.search).has('sirpi-popup');
      if (!preview.current) {
        const month = contestMonth();
        if (recall(PROMO_SHOWN) === month || recall(CONTEST_SEEN) === month) return;
        if (document.readyState !== 'complete') await new Promise<void>((r) => listen(window, 'load', () => r()));
        if (CLARITY_ID && analyticsChoice() === null) await Promise.race([new Promise<void>((r) => listen(window, EVENT, () => r())), wait(30000)]);
        await Promise.race([wait(10000), new Promise<void>((r) => {
          const check = () => { const room = document.documentElement.scrollHeight - innerHeight; if (room > 0 && scrollY / room > 0.33) r(); };
          listen(window, 'scroll', check);
        })]);
        if (document.hidden) await new Promise<void>((r) => listen(document, 'visibilitychange', () => { if (!document.hidden) r(); }));
      }
      if (!alive) return;
      const v = (await fetch('/api/sirpi/promo').then((r) => (r.ok ? r.json() : null)).catch(() => null)) as View | null;
      if (!alive || !v?.on || document.querySelector('dialog[open]')) return;
      if (!preview.current) { remember(PROMO_SHOWN, v.month); countPromo('shown'); }
      setView(v);
    };
    run();
    return () => { alive = false; cleanups.forEach((f) => f()); };
  }, []);

  // open it: a dialog in the middle on wide screens, a sheet at the bottom on phones
  useEffect(() => {
    const d = ref.current;
    if (!view || !d || d.open) return;
    if (matchMedia('(max-width: 767px)').matches) d.show(); else d.showModal();
    d.focus();
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') d.close(); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [view]);

  if (!view) return null;
  const posting = view.phase === 'posting';
  const left = Math.max(0, Date.parse(view.postingClosesAt) - Date.now());
  const days = Math.ceil(left / 86400000);
  const when = !posting ? 'Posting has closed; the winner is chosen at midnight India time' : left < 86400000 ? 'Last day to post: closes at 12:00 noon India time' : `${days} days left to post`;
  const used = () => { if (!preview.current) { countPromo('clicked'); remember(CONTEST_SEEN, view.month); } };

  const post = (e: React.FormEvent) => {
    e.preventDefault();
    const t = text.current?.value.trim() || '';
    try { if (t) sessionStorage.setItem(DRAFT, t.slice(0, PROBLEM_MAX)); } catch { /* storage blocked: they type it again */ }
    used();
    location.href = '/sirpi#sp-write';
  };

  return (
    <dialog ref={ref} className="bl-promo" aria-labelledby="bl-promo-title" tabIndex={-1} data-lenis-prevent
      onClick={(e) => { if (e.target === ref.current) ref.current?.close(); }}>
      <div className="bl-promo__sheet">
        <div className="bl-promo__date"><span>Sirpi Open · {view.monthLabel}</span>
          <button type="button" className="bl-promo__x" aria-label="Close" onClick={() => ref.current?.close()}>×</button>
        </div>
        <div className="bl-promo__head">
          <div>
            <h2 id="bl-promo-title">{posting ? <>Got a stupid <em>problem?</em></> : <>Vote before <em>midnight.</em></>}</h2>
            <p>{posting ? 'Post it, people vote, and we build a fix for the winner.' : 'The most voted problem wins, and we build a fix for it.'}</p>
          </div>
          {view.prize && (
            <figure className={`bl-promo__prize${view.prize.type === 'cash' ? ' is-cash' : ''}`}>
              {view.prize.type === 'goody' ? <img src={cld(view.prize.image, 320)} alt="" /> : <b>{view.prize.label}</b>}
              <figcaption>{view.prize.type === 'goody' ? view.prize.name : 'This month’s prize'}</figcaption>
            </figure>
          )}
        </div>
        {posting ? (
          <form onSubmit={post}>
            <label htmlFor="bl-promo-text">What’s the stupid problem?</label>
            <textarea id="bl-promo-text" ref={text} rows={3} maxLength={PROBLEM_MAX} placeholder="e.g. The lift stops on every floor because someone presses both buttons." />
            <div className="bl-promo__actions">
              <button type="submit" className="bl-promo__btn">Post it <span aria-hidden="true">→</span></button>
              <a href="/sirpi/problems" onClick={used}>See what others posted</a>
            </div>
          </form>
        ) : (
          <div className="bl-promo__actions">
            <a className="bl-promo__btn" href="/sirpi/problems" onClick={used}>Vote now <span aria-hidden="true">→</span></a>
          </div>
        )}
        <p className="bl-promo__meta">{when}{view.problems > 0 ? ` · ${view.problems} ${view.problems === 1 ? 'problem' : 'problems'} so far` : ''}</p>
      </div>
    </dialog>
  );
}
