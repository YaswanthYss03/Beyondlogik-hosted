/**
 * Shows the contest prize in the bonfire (components/sirpi/Bonfire.tsx): cash in the money pile, or a goody that takes
 * its place with a halo, rays and a shine. Used by the Sirpi page and by the admin's live preview.
 */
import { cld } from '@/lib/markdown';

export type Prize = null | { type: 'cash'; label: string } | { type: 'goody'; name: string; image: string };

export function showPrize(root: HTMLElement, p: Prize) {
  const $ = <T extends HTMLElement = HTMLElement>(s: string) => root.querySelector(s) as T;
  const prize = $('#sp-prize'), label = $('#sp-prizeLabel'), goody = $('#sp-goody'), bonfire = $('#sp-bonfire');
  const img = $<HTMLImageElement>('#sp-goodyImg'), item = $('#sp-goodyItem');
  if (!prize || !bonfire) return;
  const isGoody = p?.type === 'goody';
  label.textContent = isGoody ? 'This month’s prize' : 'Prize pool';
  prize.textContent = !p ? 'to be announced' : p.type === 'cash' ? p.label : p.name;
  prize.classList.toggle('sp-is-tba', !p);
  prize.classList.toggle('sp-is-goody', isGoody);
  bonfire.classList.toggle('sp-has-goody', isGoody);
  goody.hidden = !isGoody;
  const changed = () => root.dispatchEvent(new Event('sp-prize')); // the fire re-centres on the prize
  if (p?.type === 'goody') {
    const src = cld(p.image, 900);
    item.style.setProperty('--goody', `url("${src}")`); // the shine follows the product's own outline
    img.alt = `The prize: ${p.name}`;
    img.onload = changed;
    if (img.getAttribute('src') !== src) img.src = src;
  }
  changed();
}
