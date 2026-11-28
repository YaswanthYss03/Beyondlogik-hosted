// The case videos of the outcrowd.io Cases page (exact embeds), reused for the product cards in order.
// ownVideo: the same embed around one of Beyondlogik's own product films (public/video/*.mp4).
export const ownVideo = (src: string) => ({ cls: 'fito bl-own', html: `<div style="width: 100%; height: 100%; z-index: 100;" class="w-background-video w-background-video-atom">
  <video loop="" playsinline="" autoplay="" muted="" data-action="video" loading="lazy">
    <source src="${src}" data-wf-ignore="true">
  </video>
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
