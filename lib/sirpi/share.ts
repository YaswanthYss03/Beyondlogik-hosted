/**
 * Sharing the Sirpi contest: each signed-in person has a personal link (/studio?ref=<code>). Once a friend opens it,
 * the sharer gets their extra vote for the month (lib/server/sirpi.ts recordReferral). Used by /studio and the
 * problem pages.
 */
export const shareLink = (code: string) => `${location.origin}/studio?ref=${encodeURIComponent(code)}#sp-contest`;

/** the share sheet where there is one, else the link is copied ('manual': show the link so they can copy it) */
export async function shareContest(code: string): Promise<'shared' | 'copied' | 'cancelled' | 'manual'> {
  const url = shareLink(code);
  const data = { title: 'The Stupid Problem Prize · Sirpi by Beyondlogik', text: 'Post the silliest problem we all keep creating and vote for the best one. Beyondlogik builds a fix for the winner.', url };
  try {
    if (navigator.share) { await navigator.share(data); return 'shared'; }
  } catch (e) { if ((e as Error).name === 'AbortError') return 'cancelled'; }
  try { await navigator.clipboard.writeText(url); return 'copied'; }
  catch { return 'manual'; }
}

/** a visit through someone's share link: tell the server once, then take ?ref= out of the address */
export function captureRef() {
  const u = new URL(location.href);
  const code = u.searchParams.get('ref');
  if (!code) return;
  u.searchParams.delete('ref');
  history.replaceState(history.state, '', u);
  fetch('/api/sirpi/ref', { method: 'POST', credentials: 'same-origin', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code }) }).catch(() => {});
}
