'use client';
import { useEffect } from 'react';
import type { Ctx } from '@/lib/sirpi/film';
import { initBonfire } from '@/lib/sirpi/bonfire';
import { showPrize, type Prize } from '@/lib/sirpi/prize';

/**
 * Runs the bonfire on /studio/prize-preview: the real fire, countdown and prize display. The admin page that frames it
 * sends the prize being edited ({ type: 'sirpi-prize', prize }); only messages from this site are accepted.
 */
export default function PrizePreview({ initial, closesAt, postingClosesAt, monthLabel, stats }: { initial: Prize; closesAt: string; postingClosesAt: string; monthLabel: string; stats: { problems: number; votes: number } }) {
  useEffect(() => {
    const root = document.querySelector('.bl-sirpi') as HTMLElement | null;
    if (!root) return;
    const offs: (() => void)[] = [], frames: ((t: number) => void)[] = [];
    let dead = false, raf = 0;
    const loop = (t: number) => { frames.forEach((f) => f(t)); raf = requestAnimationFrame(loop); };
    raf = requestAnimationFrame(loop);
    const ctx: Ctx = {
      root, reduce: matchMedia('(prefers-reduced-motion: reduce)').matches, lenis: null,
      on: (t, type, fn, opts) => { t.addEventListener(type, fn, opts); offs.push(() => t.removeEventListener(type, fn, opts)); },
      later: (fn, ms) => { const id = window.setTimeout(() => { if (!dead) fn(); }, ms); offs.push(() => clearTimeout(id)); },
      every: (fn, ms) => { const id = window.setInterval(fn, ms); offs.push(() => clearInterval(id)); },
      frame: (fn) => { frames.push(fn); },
      dead: () => dead,
    };
    const $ = (s: string) => root.querySelector(s) as HTMLElement;
    $('#sp-contestMonth').textContent = `${monthLabel} edition`;
    $('#sp-statProblems').textContent = String(stats.problems);
    $('#sp-statVotes').textContent = String(stats.votes);
    $('#sp-statProblemsW').textContent = stats.problems === 1 ? 'problem' : 'problems';
    $('#sp-statVotesW').textContent = stats.votes === 1 ? 'vote' : 'votes';
    const clock = Array.from(root.querySelectorAll('#sp-clock b')) as HTMLElement[];
    const tick = () => { // as on /studio: to noon on the last day while posting is open, then to midnight (the winner)
      const posting = Date.now() < Date.parse(postingClosesAt);
      $('#sp-clockLabel').textContent = posting ? 'posting closes in' : 'winner announced in';
      const s = Math.max(0, Math.floor((Date.parse(posting ? postingClosesAt : closesAt) - Date.now()) / 1000));
      [Math.floor(s / 86400), Math.floor((s % 86400) / 3600), Math.floor((s % 3600) / 60), s % 60].forEach((v, i) => (clock[i].textContent = String(v).padStart(2, '0')));
    };
    tick();
    ctx.every(tick, 1000);
    const offFire = initBonfire(ctx);
    showPrize(root, initial);
    ctx.on(window, 'message', (e: MessageEvent) => {
      if (e.origin !== location.origin || e.data?.type !== 'sirpi-prize') return;
      showPrize(root, e.data.prize as Prize);
    });
    if (window.parent !== window) window.parent.postMessage({ type: 'sirpi-preview-ready' }, location.origin);
    return () => { dead = true; cancelAnimationFrame(raf); offFire(); offs.forEach((f) => f()); };
  }, [initial, closesAt, postingClosesAt, monthLabel, stats]);
  return null;
}
