'use client';
import { useEffect } from 'react';
import { showPrize, type Prize } from '@/lib/sirpi/prize';

/**
 * Runs /studio/prize-preview: the real countdown and prize card. The admin page that frames it sends the prize being
 * edited ({ type: 'sirpi-prize', prize }); only messages from this site are accepted.
 */
export default function PrizePreview({ initial, closesAt, postingClosesAt, monthLabel, stats }: { initial: Prize; closesAt: string; postingClosesAt: string; monthLabel: string; stats: { problems: number; votes: number } }) {
  useEffect(() => {
    const root = document.querySelector('.bl-sirpi') as HTMLElement | null;
    if (!root) return;
    const $ = (s: string) => root.querySelector(s) as HTMLElement;
    const local = (iso: string) => new Date(iso).toLocaleString(undefined, { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZoneName: 'short' });
    $('#sp-contestMonth').textContent = `${monthLabel} edition`;
    $('#sp-statProblems').textContent = String(stats.problems);
    $('#sp-statVotes').textContent = String(stats.votes);
    $('#sp-statProblemsW').textContent = stats.problems === 1 ? 'problem' : 'problems';
    $('#sp-statVotesW').textContent = stats.votes === 1 ? 'vote' : 'votes';
    const clock = Array.from(root.querySelectorAll('#sp-clock b')) as HTMLElement[];
    const tick = () => { // as on /studio: to noon on the last day while posting is open, then to midnight (the winner)
      const posting = Date.now() < Date.parse(postingClosesAt);
      $('#sp-clockLabel').textContent = posting ? 'Posting closes in' : 'Winner announced in';
      $('#sp-clockWhen').textContent = `${local(posting ? postingClosesAt : closesAt)}, your time`;
      const s = Math.max(0, Math.floor((Date.parse(posting ? postingClosesAt : closesAt) - Date.now()) / 1000));
      [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60].forEach((v, i) => (clock[i].textContent = String(v).padStart(2, '0')));
    };
    tick();
    const timer = window.setInterval(tick, 1000);
    $('#sp-prizeBox').classList.add('sp-is-in'); // the ink circle, already drawn
    showPrize(root, initial);
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== 'sirpi-prize') return;
      showPrize(root, e.data.prize as Prize);
    };
    window.addEventListener('message', onMessage);
    if (window.parent !== window) window.parent.postMessage({ type: 'sirpi-preview-ready' }, location.origin);
    return () => { clearInterval(timer); window.removeEventListener('message', onMessage); };
  }, [initial, closesAt, postingClosesAt, monthLabel, stats]);
  return null;
}
