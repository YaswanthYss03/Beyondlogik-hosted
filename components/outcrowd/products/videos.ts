// The case videos of the outcrowd.io Cases page (exact embeds), reused for products that have no film of their own.
// ownVideo: one of Beyondlogik's product films, in its web version (public/video/web/<slug>.mp4, made by
// tools/optimize-videos.mjs). The poster (first frame, ~10–50 KB) shows at once; the video itself has no src until
// components/outcrowd/products/ProductVideos.tsx loads it as the card nears the screen, then plays it while it is visible.
export const ownVideo = (slug: string, label: string) => ({ cls: 'fito bl-own', html: `<div style="width: 100%; height: 100%; z-index: 100;" class="w-background-video w-background-video-atom">
  <video class="bl-lazy-video" muted loop playsinline preload="none" poster="/video/web/${slug}-poster.webp" data-src="/video/web/${slug}.mp4" aria-label="${label} product video"></video>
  <div class="bl-vstate" aria-hidden="true"><span class="bl-vspin"></span></div>
  <button type="button" class="bl-vplay" aria-label="Play the ${label} video"><svg viewBox="0 0 24 24"><path d="M8 5.5v13l10.5-6.5z"/></svg></button>
</div>` });
export const CASE_VIDEOS: { cls: string; html: string }[] = [
 {
  "cls": "fito",
  "html": "<div style=\"width: 100%; height: 100%; z-index: 100;\" class=\"w-background-video w-background-video-atom\">\n  <video id=\"heroVideo\" loop=\"\" playsinline=\"\" autoplay=\"\" muted=\"\" data-action=\"video\" loading=\"lazy\">\n    <source src=\"/outcrowd/video/fitonist_2PYb4TAk.mp4\" data-wf-ignore=\"true\">\n  </video>\n</div>"
 },
 {
  "cls": "cyber",
  "html": "<div style=\"width: 100%; height: 100%; z-index: 100;\" class=\"w-background-video w-background-video-atom\">\n  <video id=\"heroVideo\" loop=\"\" playsinline=\"\" autoplay=\"\" muted=\"\" data-action=\"video\" loading=\"lazy\">\n    <source src=\"/outcrowd/video/cybervergent_bveZYoKO.mp4\" data-wf-ignore=\"true\">\n  </video>\n</div>"
 },
 {
  "cls": "stable",
  "html": "<div style=\"width: 100%; height: 100%; z-index: 100;\" class=\"w-background-video w-background-video-atom\">\n  <video id=\"heroVideo\" loop=\"\" playsinline=\"\" autoplay=\"\" muted=\"\" data-action=\"video\" loading=\"lazy\">\n    <source src=\"/outcrowd/video/stablex-website_q5qE9FrZ.mp4\" data-wf-ignore=\"true\">\n  </video>\n</div>"
 },
 {
  "cls": "brain",
  "html": "<div style=\"width: 100%; height: 100%; z-index: 100;\" class=\"w-background-video w-background-video-atom\">\n  <video id=\"heroVideo\" loop=\"\" playsinline=\"\" autoplay=\"\" muted=\"\" data-action=\"video\" loading=\"lazy\">\n    <source src=\"/outcrowd/video/brainofest_mX7FkwGF.mp4\" data-wf-ignore=\"true\">\n  </video>\n</div>"
 },
 {
  "cls": "fin",
  "html": "<div style=\"width: 100%; height: 100%; z-index: 100;\" class=\"w-background-video w-background-video-atom\">\n  <video id=\"heroVideo\" loop=\"\" playsinline=\"\" autoplay=\"\" muted=\"\" data-action=\"video\" loading=\"lazy\">\n    <source src=\"/outcrowd/video/finable_efs0hWU6.mp4\" data-wf-ignore=\"true\">\n  </video>\n</div>"
 },
 {
  "cls": "nopan",
  "html": "<div style=\"width: 100%; height: 100%; z-index: 100;\" class=\"w-background-video w-background-video-atom\">\n  <video id=\"heroVideo\" loop=\"\" playsinline=\"\" autoplay=\"\" muted=\"\" data-action=\"video\" loading=\"lazy\">\n    <source src=\"/outcrowd/video/nopan_DfouMX0z.mp4\" data-wf-ignore=\"true\">\n  </video>\n</div>"
 },
 {
  "cls": "ram",
  "html": "<div style=\"width: 100%; height: 100%; z-index: 100;\" class=\"w-background-video w-background-video-atom\">\n  <video id=\"heroVideo\" loop=\"\" playsinline=\"\" autoplay=\"\" muted=\"\" data-action=\"video\" loading=\"lazy\">\n    <source src=\"/outcrowd/video/ramos_IaXZLU7l.mp4\" data-wf-ignore=\"true\">\n  </video>\n</div>"
 }
];
