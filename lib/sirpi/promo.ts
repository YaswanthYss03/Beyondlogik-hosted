/**
 * Shared by the home page popup (components/sirpi/SirpiPromo.tsx) and the Sirpi page (lib/sirpi/contest.ts, film.ts).
 * Kept only in the visitor's own browser (listed in the Cookie Policy): the month the popup was shown (once a month),
 * the month they last reached the contest (then no popup), and a problem typed in the popup, carried to the form.
 */
export const PROMO_SHOWN = 'bl-sirpi-promo';
export const CONTEST_SEEN = 'bl-sirpi-seen';
export const DRAFT = 'bl-sirpi-draft';

/** links that bring someone to post or vote: the page opens there, without the film's loading screen */
export const isContestHash = (hash: string) => hash === '#sp-contest' || hash === '#sp-write';

/** the contest month in India time, as the server counts it */
export const contestMonth = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit' }).format(new Date()).slice(0, 7);

export const remember = (key: string, value: string) => { try { localStorage.setItem(key, value); } catch { /* storage blocked */ } };
export const recall = (key: string) => { try { return localStorage.getItem(key); } catch { return null; } };

/** anonymous daily totals for the admin: the popup shown, used, and problems posted from it */
export const countPromo = (event: 'shown' | 'clicked' | 'posted') => {
  fetch('/api/sirpi/promo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ event }), keepalive: true }).catch(() => {});
};
