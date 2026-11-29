'use client';
import { useEffect } from 'react';

/**
 * /design-page on phones (≤767 px): a shorter, continuous opening sequence.
 *
 * Desktop and tablets keep the Webflow scroll interactions untouched. On phones those interactions ("effect_slide",
 * 900vh of scrolling) leave the purple illustration popping in all at once and then sitting still for screens on
 * end, so this takes over the pieces the visitor sees and drives them from the scroll position:
 *   1. hero: the device mockups fill the screen, then rise away faster than the page as you swipe;
 *   2. the "Creative design…" lines appear (Webflow, unchanged);
 *   3. the illustration rises from the bottom of the screen as those lines leave;
 *   4. "Design for business" fades in over it, holds briefly, then everything slides up and away onto black;
 *   5. the "Your company / Your clients → Synergy" Lottie plays (Webflow, unchanged).
 * The section is 420vh instead of 900vh (app/(outcrowd)/beyondlogik.css, `html.bl-mfx`), and the Webflow timeline it
 * shares with step 5 is measured the same way (progress = (vh − top) / (height + vh)), so the Lottie still starts
 * right as the illustration leaves. The CSS reads the values below as custom properties, with !important to beat the
 * inline styles the Webflow engine keeps writing.
 */
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const seg = (p: number, a: number, b: number) => clamp((p - a) / (b - a));
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export default function MobileScrollFx() {
  useEffect(() => {
    const mq = window.matchMedia('(max-width: 767px)');
    const root = document.documentElement;
    const q = (s: string) => document.querySelector(s) as HTMLElement | null;
    const hero = q('.hero_section_2');
    const sec = q('.section-20');
    if (!hero || !sec) return;

    let raf = 0;
    const frame = () => {
      raf = 0;
      const vh = window.innerHeight;
      // 1. hero devices: rise at 1.6× the scroll speed while the hero is on screen
      hero.style.setProperty('--bl-dev-y', `${(-Math.min(window.scrollY, vh * 1.2) * 0.6).toFixed(1)}px`);

      // 3–5. the opening section
      const r = sec.getBoundingClientRect();
      const img = sec.querySelector('.div-block-206') as HTMLElement | null;
      const imgClear = img ? img.offsetTop + img.offsetHeight * 1.08 + 40 : vh * 2; // its bottom edge (scaled 1.15 from the centre)
      const p = (vh - r.top) / (r.height + vh); // same progress as the Webflow interaction on this section
      const textsGone = (2 * vh) / (r.height + vh); // the "Creative design" block (first 100vh) has left the screen
      const rise = easeOut(seg(p, textsGone - 0.11, textsGone));
      const leave = easeInOut(seg(p, textsGone + 0.065, textsGone + 0.115));
      const dfbIn = easeOut(seg(p, textsGone, textsGone + 0.04));
      const dfbOut = seg(p, textsGone + 0.085, textsGone + 0.115);
      // the illustration is ~2 screens tall: on the way out it travels far enough to clear the screen completely
      sec.style.setProperty('--bl-img-y', `${((1 - rise) * vh - leave * imgClear).toFixed(1)}px`);
      sec.style.setProperty('--bl-img-dim', (dfbIn * (1 - leave)).toFixed(3)); // darker under the text, for contrast
      sec.style.setProperty('--bl-dfb-o', (dfbIn * (1 - dfbOut)).toFixed(3));
      sec.style.setProperty('--bl-dfb-y', `${((1 - dfbIn) * 40 - leave * vh * 1.05).toFixed(1)}px`);
      sec.style.setProperty('--bl-ov-o', seg(p, textsGone + 0.06, textsGone + 0.1).toFixed(3));
      sec.style.setProperty('--bl-lot-o', seg(p, 0.49, 0.51).toFixed(3));
    };
    const onScroll = () => { if (!raf) raf = requestAnimationFrame(frame); };

    const enable = () => {
      root.classList.add('bl-mfx');
      window.addEventListener('scroll', onScroll, { passive: true });
      window.addEventListener('resize', onScroll);
      frame();
    };
    const disable = () => {
      root.classList.remove('bl-mfx');
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
    };
    const sync = () => (mq.matches ? enable() : disable());
    sync();
    mq.addEventListener('change', sync);
    return () => { mq.removeEventListener('change', sync); disable(); };
  }, []);
  return null;
}
