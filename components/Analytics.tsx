'use client';
/**
 * Microsoft Clarity (how visitors use the site: clicks, scrolling, page views; typed text is masked by Clarity), loaded
 * only when NEXT_PUBLIC_CLARITY_ID is set AND the visitor chose "Allow" (lib/consent.ts). Choosing "Don't allow" later
 * stops it and asks Clarity to delete its cookies. Never on the admin or preview pages. Rendered by both root layouts.
 */
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { CLARITY_ID, EVENT, analyticsChoice, noAnalyticsPath, type Choice } from '@/lib/consent';

type ClarityFn = ((...args: unknown[]) => void) & { q?: unknown[][] };
declare global { interface Window { clarity?: ClarityFn } }

function loadClarity(id: string) {
  if (window.clarity && document.getElementById('bl-clarity')) return;
  // Microsoft's loader: queue calls until the script arrives
  const c: ClarityFn = window.clarity || Object.assign((...args: unknown[]) => { (c.q = c.q || []).push(args); }, {});
  window.clarity = c;
  const s = document.createElement('script');
  s.id = 'bl-clarity'; s.async = true; s.src = `https://www.clarity.ms/tag/${encodeURIComponent(id)}`;
  document.head.appendChild(s);
}

export default function Analytics() {
  const path = usePathname() || '/';
  useEffect(() => {
    if (!CLARITY_ID || noAnalyticsPath(path)) return;
    const apply = (choice: Choice | null) => {
      if (choice === 'granted') {
        loadClarity(CLARITY_ID);
        window.clarity?.('consentv2', { ad_Storage: 'denied', analytics_Storage: 'granted' });
      } else if (choice === 'denied' && window.clarity) {
        window.clarity('consentv2', { ad_Storage: 'denied', analytics_Storage: 'denied' });
        window.clarity('consent', false); // stop and remove Clarity's cookies
      }
    };
    apply(analyticsChoice());
    const on = (e: Event) => apply((e as CustomEvent<Choice>).detail);
    window.addEventListener(EVENT, on);
    return () => window.removeEventListener(EVENT, on);
  }, [path]);
  return null;
}
