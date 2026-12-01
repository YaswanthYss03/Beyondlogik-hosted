'use client';
/** /cookie-policy: the visitor's analytics choice, and buttons to change it (lib/consent.ts). */
import { useEffect, useState } from 'react';
import { CLARITY_ID, analyticsChoice, setAnalyticsChoice, type Choice } from '@/lib/consent';

export default function AnalyticsChoice() {
  const [choice, setChoice] = useState<Choice | null | undefined>(undefined);
  useEffect(() => { setChoice(analyticsChoice()); }, []);
  if (!CLARITY_ID) return <p className="bl-legal-note">Analytics is not switched on at the moment, so there is nothing to choose.</p>;
  if (choice === undefined) return null;
  const pick = (c: Choice) => { setAnalyticsChoice(c); setChoice(c); };
  return (
    <div className="bl-choice" role="group" aria-label="Analytics choice">
      <p><b>Your choice:</b> {choice === 'granted' ? 'analytics allowed.' : choice === 'denied' ? 'analytics not allowed.' : 'not made yet (analytics is off until you allow it).'}</p>
      <div className="bl-choice-btns">
        <button type="button" className={choice === 'granted' ? 'is-on' : ''} aria-pressed={choice === 'granted'} onClick={() => pick('granted')}>Allow analytics</button>
        <button type="button" className={choice === 'denied' ? 'is-on' : ''} aria-pressed={choice === 'denied'} onClick={() => pick('denied')}>Don’t allow</button>
      </div>
    </div>
  );
}
