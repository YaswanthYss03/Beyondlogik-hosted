'use client';
import { useEffect } from 'react';

/**
 * The legal pages' "On this page" links: jump to the section just below the fixed header. The site's smooth scrolling
 * (Lenis) and Webflow's own same-page link scrolling ignore CSS scroll-margin, so these clicks are taken first (capture
 * phase) and the offset is applied here; the address still gets the #section.
 */
export default function TocLinks() {
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest<HTMLAnchorElement>('.bl-legal-toc a[href^="#"]');
      if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
      const el = document.getElementById(decodeURIComponent(a.hash.slice(1)));
      if (!el) return;
      e.preventDefault();
      e.stopPropagation(); // Webflow's in-page scrolling would run its own animation without the offset
      const margin = parseFloat(getComputedStyle(el).scrollMarginTop) || 110;
      window.scrollTo({ top: el.getBoundingClientRect().top + window.scrollY - margin, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
      history.replaceState(history.state, '', a.hash);
      (el.querySelector('h2') as HTMLElement | null)?.focus({ preventScroll: true });
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, []);
  return null;
}
