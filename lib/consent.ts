'use client';
/**
 * The visitor's choice about analytics (Microsoft Clarity), kept in their browser. Nothing analytic runs until they
 * choose "Allow" in the privacy note or on /cookie-policy; they can change it there at any time.
 * NEXT_PUBLIC_CLARITY_ID: the Clarity project ID (clarity.microsoft.com → project → Settings → Setup). Without it, there
 * is no analytics at all and the note just says so.
 */
export const CLARITY_ID = process.env.NEXT_PUBLIC_CLARITY_ID || '';
export type Choice = 'granted' | 'denied';
const KEY = 'bl-analytics';
export const EVENT = 'bl-analytics-choice';

export function analyticsChoice(): Choice | null {
  try { const v = localStorage.getItem(KEY); return v === 'granted' || v === 'denied' ? v : null; } catch { return null; }
}
export function setAnalyticsChoice(v: Choice) {
  try { localStorage.setItem(KEY, v); } catch { /* storage blocked: it applies to this visit only */ }
  window.dispatchEvent(new CustomEvent<Choice>(EVENT, { detail: v }));
}
/** pages that never load analytics: the admin, and previews shown inside the admin */
export const noAnalyticsPath = (p: string) => p.startsWith('/admin') || p.startsWith('/sirpi/prize-preview') || p.startsWith('/insights-preview') || p.startsWith('/sirpi/email'); // its address carries a personal token
