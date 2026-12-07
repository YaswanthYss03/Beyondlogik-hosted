'use client';
// "View more" under the blog's "More articles" list — the outcrowd.io pagination button (same classes), which reveals
// the next batch of already-rendered articles with a fade (like Finsweet's cmsload "load-under" mode on the original).
import { useState } from 'react';

export default function ViewMore({ total, page }: { total: number; page: number }) {
  const [shown, setShown] = useState(page);
  if (shown >= total) return null;
  const reveal = (e: React.MouseEvent) => {
    e.preventDefault();
    const next = Math.min(total, shown + page);
    document.querySelectorAll<HTMLElement>('[data-bl-more]').forEach((el) => {
      const i = Number(el.dataset.blMore);
      if (i >= shown && i < next) {
        el.classList.remove('bl-more-hidden');
        el.classList.add('bl-more-in');
      }
    });
    setShown(next);
  };
  return (
    <div role="navigation" aria-label="List" className="w-pagination-wrapper">
      <a href="#more" role="button" aria-label="View more articles" onClick={reveal} className="w-pagination-next view-more _1">
        <div className="btn-txt-wrap">
          <div className="link-arrow-txt first">View more</div>
          <div className="link-arrow-txt second">View more</div>
        </div>
        <div className="link-arrow-wrap">
          <img src="/outcrowd/svg/667a7576_arrow-btn.svg" loading="lazy" alt="" className="btn-img-1" width="25" height="24" data-sized="" />
          <img src="/outcrowd/svg/667a7576_arrow-btn.svg" loading="lazy" style={{ transform: 'translate3d(-100%, 0, 0)' }} alt="" className="btn-img-2" width="25" height="24" data-sized="" />
        </div>
      </a>
    </div>
  );
}
