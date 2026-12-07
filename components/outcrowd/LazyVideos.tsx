'use client';
// Decorative videos (<video data-lazy="…" poster="…">) are downloaded only after the page itself has loaded and when the
// video is about to be seen, and pause once scrolled away. Their poster stands in until then. data-small is for phones.
import { useEffect } from 'react';

export default function LazyVideos() {
  useEffect(() => {
    let io: IntersectionObserver | undefined;
    const start = () => {
      const small = matchMedia('(max-width: 767px)').matches;
      io = new IntersectionObserver((entries) => entries.forEach(({ target, isIntersecting }) => {
        const v = target as HTMLVideoElement;
        if (!isIntersecting) { if (v.src) v.pause(); return; }
        if (!v.src) v.src = (small && v.dataset.small) || v.dataset.lazy!;
        v.play().catch(() => {}); // autoplay refused (e.g. iOS Low Power Mode): the poster stays
      }), { rootMargin: '200px 0px' });
      document.querySelectorAll<HTMLVideoElement>('video[data-lazy]').forEach((v) => { v.muted = true; io!.observe(v); });
    };
    if (document.readyState === 'complete') start();
    else addEventListener('load', start, { once: true }); // components/outcrowd/Runtime.tsx replays `load`
    return () => { removeEventListener('load', start); io?.disconnect(); };
  }, []);
  return null;
}
