'use client';
import { useEffect } from 'react';

/**
 * /about-us "The story of Beyondlogik" on phones (≤767 px): the timeline row slides sideways while the panel stays
 * pinned, like the desktop version. The row is measured (its real width on this phone), so the page scrolls exactly as
 * far as the row needs: 1 px down = 1 px sideways. Values go to CSS (app/(outcrowd)/beyondlogik.css):
 *   --bl-story-h on .heaight-about-3 (scroll length), --bl-story-x on the row, --bl-story-p on the progress line.
 * Desktop and tablets keep the template's own Webflow interaction.
 */
const clamp = (v: number) => Math.min(1, Math.max(0, v));

export default function StoryScrollMobile() {
  useEffect(() => {
    const outer = document.querySelector('.heaight-about-3') as HTMLElement | null;
    const panel = document.querySelector('.about-3-sticky') as HTMLElement | null;
    const row = document.querySelector('.text--img-sticky-block') as HTMLElement | null;
    if (!outer || !panel || !row) return;
    const mq = window.matchMedia('(max-width: 767px)');

    const bar = document.createElement('div');
    bar.className = 'bl-story-bar';
    bar.setAttribute('aria-hidden', 'true');
    bar.appendChild(document.createElement('span'));

    let travel = 0, raf = 0, on = false;
    const frame = () => {
      raf = 0;
      const r = outer.getBoundingClientRect();
      const p = clamp(-r.top / Math.max(1, r.height - panel.offsetHeight));
      row.style.setProperty('--bl-story-x', `${(-p * travel).toFixed(1)}px`);
      bar.style.setProperty('--bl-story-p', p.toFixed(4));
    };
    const measure = () => {
      travel = Math.max(0, row.offsetWidth - window.innerWidth);
      outer.style.setProperty('--bl-story-h', `${Math.round(travel + panel.offsetHeight)}px`);
      frame();
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(frame); };
    const ro = new ResizeObserver(() => on && measure());

    const enable = () => {
      on = true;
      panel.appendChild(bar);
      // the later years start off screen to the right: load their images now, not when lazy-loading notices them
      row.querySelectorAll('img').forEach((i) => { i.loading = 'eager'; });
      ro.observe(row); ro.observe(panel);
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', measure);
      measure();
    };
    const disable = () => {
      on = false;
      bar.remove();
      ro.disconnect();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', measure);
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      outer.style.removeProperty('--bl-story-h');
      row.style.removeProperty('--bl-story-x');
    };
    const sync = () => (mq.matches ? enable() : disable());
    sync();
    mq.addEventListener('change', sync);
    return () => { mq.removeEventListener('change', sync); disable(); };
  }, []);
  return null;
}
