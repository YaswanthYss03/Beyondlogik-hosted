'use client';
import { useEffect } from 'react';
import type { OcPageData, OcScript } from './types';

/**
 * Replays the original page's scripts after hydration, so every animation runs on the same code as outcrowd.io:
 * jQuery → Webflow runtime (IX2 interactions + Lottie, with this site's own timelines) → Lenis → SplitType/GSAP
 * → Swiper → the page's inline scripts (public/outcrowd/js/inline/), in document order.
 *
 * On the real page those scripts run while the HTML is still parsing, and then the document goes through
 *   readyState "interactive" (readystatechange) → DOMContentLoaded → readyState "complete" (readystatechange) → load.
 * Several things hang off that sequence (Webflow's PAGE_START "Load" interaction reveals the nav/hero and starts the
 * preloader, PAGE_FINISH, jQuery ready, the inline DOMContentLoaded handlers, Lenis' scroll reset on load), so the
 * runtime reports readyState "loading" while the scripts execute and then replays the same four steps in order.
 * The browser's own (already fired or still pending) events are held back until the replay is done.
 */
type ReadyState = 'loading' | 'interactive' | 'complete';

export default function OutcrowdRuntime({ htmlAttrs, scripts }: OcPageData['runtime']) {
  useEffect(() => {
    const w = window as unknown as { __ocRuntime?: boolean; jQuery?: (fn: () => void) => void };
    if (w.__ocRuntime) return;
    w.__ocRuntime = true;

    // this page's Webflow ids (IX2 picks the page's interactions by data-wf-page)
    for (const [k, v] of Object.entries(htmlAttrs)) document.documentElement.setAttribute(k, v);
    // inline handlers (onclick=…) can't be server-rendered as strings by React; the generator parks them as data-oc-on*
    document.querySelectorAll('*').forEach((el) => {
      for (const a of Array.from(el.attributes)) if (a.name.startsWith('data-oc-on')) el.setAttribute(a.name.slice(8), a.value);
    });

    let realLoaded = document.readyState === 'complete';
    let onRealLoad: (() => void) | null = null;
    const holdTrusted = (e: Event) => {
      if (!e.isTrusted) return; // our replayed events pass
      if (e.type === 'load') {
        realLoaded = true;
        onRealLoad?.();
      }
      e.stopImmediatePropagation();
    };
    window.addEventListener('load', holdTrusted, true);
    document.addEventListener('readystatechange', holdTrusted, true);
    document.addEventListener('DOMContentLoaded', holdTrusted, true);

    const setReadyState = (s: ReadyState | null) => {
      if (s === null) delete (document as unknown as { readyState?: string }).readyState;
      else Object.defineProperty(document, 'readyState', { configurable: true, get: () => s });
    };
    setReadyState('loading');

    const inject = (s: OcScript) =>
      new Promise<void>((resolve) => {
        const el = document.createElement('script');
        el.src = s.src;
        if (s.attrs) for (const [k, v] of Object.entries(s.attrs)) el.setAttribute(k, v);
        el.async = !!s.async; // non-async dynamic scripts download in parallel but execute in insertion order
        el.onload = () => resolve();
        el.onerror = () => {
          console.warn('[outcrowd] script failed:', s.src);
          resolve();
        };
        document.body.appendChild(el);
      });
    const frame = () => new Promise<void>((r) => requestAnimationFrame(() => setTimeout(r, 0)));

    (async () => {
      const ordered = scripts.filter((s) => !s.async).map(inject);
      scripts.filter((s) => s.async).forEach(inject);
      await Promise.all(ordered);

      // parsing finished
      setReadyState('interactive');
      document.dispatchEvent(new Event('readystatechange'));
      document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true }));

      // jQuery runs its ready callbacks on later tasks; on the real page `load` always comes after them
      if (w.jQuery) await new Promise<void>((r) => w.jQuery!(() => setTimeout(r, 0)));
      await frame();
      if (!realLoaded) await new Promise<void>((r) => (onRealLoad = r));

      // all resources loaded
      setReadyState(null);
      window.removeEventListener('load', holdTrusted, true);
      document.removeEventListener('readystatechange', holdTrusted, true);
      document.removeEventListener('DOMContentLoaded', holdTrusted, true);
      document.dispatchEvent(new Event('readystatechange'));
      window.dispatchEvent(new Event('load'));
    })();
  }, []);
  return null;
}
