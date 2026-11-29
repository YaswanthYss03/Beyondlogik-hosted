// Renders tools/showreel/reel.html frame by frame.
//   node render.mjs preview 1.2 4 9.5 …   → PNG stills of those moments in <OUT>/preview/
//   node render.mjs video                 → ../../public/video/showreel-beyondlogik-reel.mp4 (+ -poster.webp)
// Needs: playwright-core (set PW=/path/to/playwright-core/index.mjs if it is not resolvable), Google Chrome, ffmpeg.
// Set FROM / TO (seconds) to render part of the video into the frame folder (the encode still uses every frame there).
import fs from 'fs';
import path from 'path';
import os from 'os';
import { execFileSync } from 'child_process';
import { fileURLToPath, pathToFileURL } from 'url';

const { chromium } = await import(process.env.PW || 'playwright-core');
const here = path.dirname(fileURLToPath(import.meta.url));
const out = process.env.OUT || path.join(os.tmpdir(), 'bl-showreel');
const [mode = 'preview', ...rest] = process.argv.slice(2);
const FPS = 30;

const browser = await chromium.launch({
  executablePath: process.env.CHROME || '/usr/bin/google-chrome', headless: true,
  args: ['--no-sandbox', '--allow-file-access-from-files', '--autoplay-policy=no-user-gesture-required'],
});
const page = await browser.newPage({ viewport: { width: 1920, height: 1080 } });
page.on('pageerror', (e) => console.error('page error:', e.message));
await page.goto(pathToFileURL(path.join(here, 'reel.html')).href);
await page.evaluate(() => window.ready);
const duration = await page.evaluate(() => window.DURATION);

if (mode === 'preview') {
  const dir = path.join(out, 'preview'); fs.mkdirSync(dir, { recursive: true });
  for (const s of rest.length ? rest.map(Number) : [1, 4, 7.5, 10.5, 13.6, 16, 19.5, 22.5, 26]) {
    await page.evaluate((t) => window.renderAt(t), s);
    const f = path.join(dir, `t${s.toFixed(2)}.png`); await page.screenshot({ path: f }); console.log(f);
  }
} else {
  const dir = path.join(out, 'frames'); fs.mkdirSync(dir, { recursive: true });
  const n = Math.round(duration * FPS);
  const from = Math.round((+process.env.FROM || 0) * FPS), to = Math.min(n, Math.round((+process.env.TO || duration) * FPS));
  const t0 = Date.now();
  for (let i = from; i < to; i++) {
    await page.evaluate((t) => window.renderAt(t), i / FPS);
    await page.screenshot({ path: path.join(dir, `f${String(i).padStart(4, '0')}.jpg`), type: 'jpeg', quality: 94 });
    if (i % 60 === 0) console.log(`frame ${i}/${n}  ${((Date.now() - t0) / 1000).toFixed(0)}s`);
  }
  if (!process.env.TO) {
    const pub = path.resolve(here, '../../public/video');
    const mp4 = path.join(pub, 'showreel-beyondlogik-reel.mp4');
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(FPS), '-i', path.join(dir, 'f%04d.jpg'),
      '-c:v', 'libx264', '-preset', 'slow', '-crf', '21', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4]);
    execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', path.join(dir, 'f0075.jpg'), '-quality', '86', path.join(pub, 'showreel-beyondlogik-reel-poster.webp')]);
    console.log('video', mp4, (fs.statSync(mp4).size / 1048576).toFixed(1) + ' MB');
  }
}
await browser.close();
