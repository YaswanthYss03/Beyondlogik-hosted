'use client';
import { useEffect } from 'react';

/**
 * Loads and plays the /products card videos (markup: ownVideo in ./videos.ts) so the page works on slow connections:
 *  · every card shows its poster (first frame, ~10–50 KB) immediately; nothing else downloads at page load;
 *  · a video starts downloading when its card is about one screen away, and plays only while it is on screen
 *    (paused again when scrolled away), so at most a couple of videos load at the same time;
 *  · while a playing video waits for data, a small spinner appears (after a short delay, so fast loads never flash it);
 *  · on Data Saver, 2G, or with "reduce motion", nothing loads by itself: the card shows a play button instead.
 *    The same button appears if the browser refuses to autoplay (e.g. iOS Low Power Mode).
 * State lives on the card as data-video="idle | loading | playing | tap" (styled in app/(outcrowd)/beyondlogik.css).
 */
type Conn = { saveData?: boolean; effectiveType?: string };

export default function ProductVideos() {
  useEffect(() => {
    const vids = Array.from(document.querySelectorAll<HTMLVideoElement>('video.bl-lazy-video'));
    if (!vids.length) return;
    const conn = (navigator as Navigator & { connection?: Conn }).connection;
    const manual = !!(conn?.saveData || /(^|-)2g$/.test(conn?.effectiveType || '')) || matchMedia('(prefers-reduced-motion: reduce)').matches;
    const card = (v: HTMLVideoElement) => v.closest('.case-video') as HTMLElement;
    const set = (v: HTMLVideoElement, s: string) => card(v)?.setAttribute('data-video', s);
    const visible = new Set<HTMLVideoElement>();
    const offs: (() => void)[] = [];

    const load = (v: HTMLVideoElement) => {
      if (v.dataset.loaded) return;
      v.dataset.loaded = '1';
      v.preload = 'auto';
      v.src = v.dataset.src || '';
      v.load();
    };
    const play = (v: HTMLVideoElement) => {
      load(v);
      if (v.readyState < 3) set(v, 'loading');
      v.play().catch(() => { if (v.paused) set(v, 'tap'); }); // autoplay refused: let the visitor start it
    };

    vids.forEach((v) => {
      set(v, manual ? 'tap' : 'idle');
      const on = (ev: string, fn: () => void) => { v.addEventListener(ev, fn); offs.push(() => v.removeEventListener(ev, fn)); };
      on('playing', () => set(v, 'playing'));
      on('waiting', () => { if (!v.paused) set(v, 'loading'); });
      const btn = card(v)?.querySelector('.bl-vplay');
      if (btn) {
        const click = () => { v.dataset.user = '1'; play(v); };
        btn.addEventListener('click', click); offs.push(() => btn.removeEventListener('click', click));
      }
    });

    // download ahead: about one screen before the card arrives
    const near = new IntersectionObserver((es) => es.forEach((e) => {
      if (e.isIntersecting && !manual) load(e.target as HTMLVideoElement);
    }), { rootMargin: '100% 0px' });
    // play while at least a quarter of the card is on screen, pause otherwise
    const inView = new IntersectionObserver((es) => es.forEach((e) => {
      const v = e.target as HTMLVideoElement;
      if (e.isIntersecting) { visible.add(v); if (!manual || v.dataset.user) play(v); }
      else { visible.delete(v); if (!v.paused) v.pause(); if (card(v)?.getAttribute('data-video') === 'loading') set(v, manual && !v.dataset.user ? 'tap' : 'idle'); }
    }), { threshold: 0.25 });
    vids.forEach((v) => { near.observe(v); inView.observe(v); });

    // pause everything while the tab is in the background
    const vis = () => { if (document.hidden) vids.forEach((v) => v.pause()); else visible.forEach((v) => { if (!manual || v.dataset.user) play(v); }); };
    document.addEventListener('visibilitychange', vis);

    return () => { near.disconnect(); inView.disconnect(); offs.forEach((f) => f()); document.removeEventListener('visibilitychange', vis); };
  }, []);
  return null;
}
