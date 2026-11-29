// After `npm run export`: drops files from out/ that the site never loads (they stay in public/). Keeps the upload small
// and every file under 25 MB (Cloudflare Pages' per-file limit). Checked against the source: none of these is referenced.
import fs from 'fs';
const UNUSED = [
  'video/fleet-tracking_2x_upscaled.mp4', 'video/ERP.mp4', 'video/skill-pro_2x_upscaled.mp4', 'video/Autocloser.mp4',
  'video/Skill Pro.mp4', 'video/fleet-tracking.mp4', 'video/Fleet Management.mp4', 'video/skill-pro.mp4',
  'outcrowd/video/showreel-home.mp4', 'brand/showreel-beyondlogik.mp4', 'img/beyondlogikeis.png',
];
let freed = 0;
for (const f of UNUSED) { const p = 'out/' + f; if (fs.existsSync(p)) { freed += fs.statSync(p).size; fs.rmSync(p); } }
console.log(`prune-out: removed ${(freed / 1048576).toFixed(0)} MB of unused files from out/`);
