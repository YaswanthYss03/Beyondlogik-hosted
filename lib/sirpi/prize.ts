/**
 * Shows the contest prize in the prize card (components/sirpi/PrizeCard.tsx): a goody's photo with its name circled in
 * ink, a cash amount set large, or "to be announced". Used by the Sirpi page and by the admin's live preview.
 */
import { cld } from '@/lib/markdown';

export type Prize = null | { type: 'cash'; label: string } | { type: 'goody'; name: string; image: string };

export function showPrize(root: HTMLElement, p: Prize) {
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector(s) as T | null;
  const box = $('#sp-prizeBox'), name = $('#sp-prize'), label = $('#sp-prizeLabel'), stage = $('#sp-prizeStage');
  const img = $<HTMLImageElement>('#sp-goodyImg');
  if (!box || !name || !label || !stage || !img) return;
  box.dataset.kind = !p ? 'tba' : p.type;
  label.textContent = p?.type === 'cash' ? 'This month’s prize · cash' : 'This month’s prize';
  name.textContent = !p ? 'To be announced' : p.type === 'cash' ? p.label : p.name;
  stage.hidden = p?.type !== 'goody';
  if (p?.type === 'goody') {
    const src = cld(p.image, 900);
    img.alt = `The prize: ${p.name}`;
    if (img.getAttribute('src') !== src) img.src = src;
  }
}
