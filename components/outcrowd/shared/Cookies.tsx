'use client';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { CLARITY_ID, analyticsChoice, noAnalyticsPath, setAnalyticsChoice } from '@/lib/consent';
import './cookies.css';

/**
 * A small privacy note, bottom-left (full width on phones), on every page of the site (main site and Sirpi).
 *
 * With analytics configured (NEXT_PUBLIC_CLARITY_ID), it asks once: "Allow" starts Microsoft Clarity
 * (components/Analytics.tsx), "No thanks" keeps it off; the choice can be changed on /cookie-policy. Without it, it just
 * says the site does not track visitors (its only cookie keeps signed-in people signed in) and goes away when closed.
 *
 * It is never in the server HTML: it appears only after the page has fully loaded (and the intro has played), so it
 * never flashes over the logo intro. Not shown on the admin's preview pages.
 */
const KEY = 'bl-note-dismissed';
const DELAY = 1800; // ms after the page has finished loading

export default function Cookies() {
  const path = usePathname() || '/';
  const [state, setState] = useState<'hidden' | 'shown' | 'leaving'>('hidden');
  const ask = !!CLARITY_ID; // a consent question, not just a note

  useEffect(() => {
    if (noAnalyticsPath(path)) return;
    if (ask ? analyticsChoice() !== null : (() => { try { return !!localStorage.getItem(KEY); } catch { return false; } })()) return;
    let alive = true, t = 0;
    const wait = () => {
      if (!alive) return;
      if (document.readyState === 'complete') t = window.setTimeout(() => alive && setState('shown'), DELAY);
      else t = window.setTimeout(wait, 250);
    };
    wait();
    return () => { alive = false; clearTimeout(t); };
  }, [ask, path]);

  if (state === 'hidden') return null;
  const close = (choice?: 'granted' | 'denied') => {
    if (choice) setAnalyticsChoice(choice);
    else { try { localStorage.setItem(KEY, '1'); } catch { /* fine: it just shows again next visit */ } }
    setState('leaving');
    window.setTimeout(() => setState('hidden'), 300);
  };
  return (
    <div className={`bl-note${state === 'leaving' ? ' is-leaving' : ''}${ask ? ' is-ask' : ''}`} role="region" aria-label="Privacy">
      {ask ? (
        <>
          <p>Can we use Microsoft Clarity to see how visitors use the site (clicks and scrolling; what you type stays hidden), so we can improve it? <a href="/cookie-policy#analytics">Details</a></p>
          <div className="bl-note__btns">
            <button type="button" className="is-quiet" onClick={() => close('denied')}>No thanks</button>
            <button type="button" onClick={() => close('granted')}>Allow</button>
          </div>
        </>
      ) : (
        <>
          <p>We don’t track you. Signing in only sets a cookie to keep you signed in. <a href="/cookie-policy">Cookie policy</a></p>
          <button type="button" onClick={() => close()}>Got it</button>
        </>
      )}
    </div>
  );
}
