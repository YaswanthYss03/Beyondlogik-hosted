// Web versions of the /products card videos: public/video/<source>.mp4 → public/video/web/<slug>.mp4 + <slug>-poster.webp
//   node tools/optimize-videos.mjs [slug …]   (needs ffmpeg; re-run after replacing a source video)
// The cards show the video at most ~700 px, so: short side ≤ 720 px, 30 fps, H.264 CRF 28 with a 1.6 Mbit/s cap (no
// spikes that stall a slow connection), a keyframe every 2 s, no audio, and +faststart so playback can begin before the
// download ends. The poster is the first frame, so the switch from poster to video is seamless.
import { execFileSync } from 'child_process';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(root, 'public/video'), OUT = path.join(root, 'public/video/web');
export const VIDEOS = {
  eis: 'EIS.mp4', craveo: 'craveo.mp4', 'highway-hub': 'Hiway.mp4', calcubill: 'calcubill.mp4', 'skill-pro': 'skill-pro-hd.mp4',
  redhander: 'redhander.mp4', artisan: 'artisan.mp4', routeradar: 'fleet-tracking-hd.mp4', sahabandh: 'Matrimony.mp4', nextstep: 'Naukri.mp4',
};
// seconds to skip at the start (craveo.mp4 opens on one black frame, which would become a black poster)
const TRIM = { craveo: 0.04 };
const SCALE = "scale='trunc(iw*min(1\\,720/min(iw\\,ih))/2)*2':'trunc(ih*min(1\\,720/min(iw\\,ih))/2)*2'";

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  fs.mkdirSync(OUT, { recursive: true });
  const mb = (f) => (fs.statSync(f).size / 1048576).toFixed(1) + ' MB';
  const only = process.argv.slice(2); // optional: node tools/optimize-videos.mjs craveo eis
  for (const [slug, src] of Object.entries(VIDEOS)) {
    if (only.length && !only.includes(slug)) continue;
    const inp = path.join(SRC, src), mp4 = path.join(OUT, slug + '.mp4'), poster = path.join(OUT, slug + '-poster.webp');
    execFileSync('ffmpeg', ['-v', 'error', '-y', ...(TRIM[slug] ? ['-ss', String(TRIM[slug])] : []), '-i', inp, '-vf', `${SCALE},fps=30`, '-c:v', 'libx264', '-preset', 'slow', '-crf', '28',
      '-maxrate', '1600k', '-bufsize', '3200k', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', '60', '-an', '-movflags', '+faststart', mp4]);
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '0', '-i', mp4, '-frames:v', '1', '-quality', '70', poster]);
    console.log(`${slug.padEnd(12)} ${src.padEnd(22)} ${mb(inp).padStart(8)} → ${mb(mp4).padStart(7)}  poster ${(fs.statSync(poster).size / 1024).toFixed(0)} KB`);
  }
}

// The home page videos (components/outcrowd/home): the showreel in a desktop and a phone size, and the short app clip.
// They start only when scrolled to (components/outcrowd/LazyVideos.tsx), so a poster stands in until then.
//   node tools/optimize-videos.mjs home
const HOME = [
  ['public/video/showreel-beyondlogik-reel.mp4', 'showreel', 720, '1400k'],
  ['public/video/showreel-beyondlogik-reel.mp4', 'showreel-480', 480, '700k'],
  ['public/outcrowd/video/taxi-app-main-v2_XdXjXRKv.mp4', 'taxi-app', 720, '900k', true],
];
if (process.argv[1] === fileURLToPath(import.meta.url) && process.argv.includes('home')) {
  for (const [src, name, side, rate, poster] of HOME) {
    const mp4 = path.join(OUT, name + '.mp4');
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-i', path.join(root, src), '-vf', `${SCALE.replaceAll('720', String(side))},fps=30`, '-c:v', 'libx264', '-preset', 'veryslow', '-crf', '29',
      '-maxrate', rate, '-bufsize', String(2 * parseInt(rate)) + 'k', '-profile:v', 'high', '-pix_fmt', 'yuv420p', '-g', '60', '-an', '-movflags', '+faststart', mp4]);
    if (poster) execFileSync('ffmpeg', ['-v', 'error', '-y', '-ss', '0', '-i', mp4, '-frames:v', '1', '-quality', '70', path.join(OUT, name + '-poster.webp')]);
    console.log(name.padEnd(14), (fs.statSync(path.join(root, src)).size / 1048576).toFixed(2), 'MB →', (fs.statSync(mp4).size / 1048576).toFixed(2), 'MB');
  }
}
