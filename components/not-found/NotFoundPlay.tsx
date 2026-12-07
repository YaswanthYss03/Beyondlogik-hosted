'use client';
// The moving parts of the 404 page. Next ships a segment's not-found with every page of that segment (each article),
// so this stays tiny and the puzzle itself is only downloaded when a 404 is actually on screen.
import dynamic from 'next/dynamic';
import { useEffect } from 'react';

const LinkGame = dynamic(() => import('./LinkGame'), { ssr: false, loading: () => <div className="bl-game bl-game--loading" /> });

export default function NotFoundPlay({ action }: { action: { href: string; label: string } }) {
  useEffect(() => {
    const code = document.querySelector<SVGSVGElement>('.bl-404__code');
    const eye = code?.querySelector<SVGGElement>('.bl-404__eye'), pupil = eye?.querySelector<SVGGElement>('.bl-404__pupil');
    if (!code || !eye || !pupil) return;
    // the "0" looks at the pointer (or the last tap)
    const look = (e: PointerEvent) => {
      const r = eye.getBoundingClientRect();
      const dx = e.clientX - (r.x + r.width / 2), dy = e.clientY - (r.y + r.height / 2), far = Math.hypot(dx, dy) || 1;
      const reach = Math.min(far / 240, 1);
      pupil.style.transform = `translate(${(dx / far) * 20 * reach}px, ${(dy / far) * 30 * reach}px)`;
    };
    // a tap on a digit makes it hop
    const hop = (e: Event) => {
      const digit = (e.target as Element).closest('.bl-404__digit');
      digit?.classList.add('is-hopping');
    };
    const rest = (e: AnimationEvent) => { if (e.animationName === 'bl-404-hop') (e.target as Element).classList.remove('is-hopping'); };
    addEventListener('pointermove', look, { passive: true });
    addEventListener('pointerdown', look, { passive: true });
    code.addEventListener('click', hop);
    code.addEventListener('animationend', rest);
    return () => {
      removeEventListener('pointermove', look);
      removeEventListener('pointerdown', look);
      code.removeEventListener('click', hop);
      code.removeEventListener('animationend', rest);
    };
  }, []);
  return <LinkGame action={action} />;
}
