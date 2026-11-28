// node qa.mjs <url> <outdir> [width] [height] [stepY]
import { chromium } from 'playwright-core';
import fs from 'fs';
const [url, out, W = '1440', H = '900', STEP = '900'] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const ctx = await b.newContext({ viewport: { width: +W, height: +H } });
// keep analytics of the live site out of the comparison
await ctx.route(/(googletagmanager|contentsquare|zoho|pagesense|licdn|linkedin|luckyorange|salesiq)/, (r) => r.abort());
const p = await ctx.newPage();
const errors = [], failed = [], hosts = new Map();
p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') errors.push(`[${m.type()}] ${m.text().slice(0, 300)}`); });
p.on('pageerror', (e) => errors.push('[pageerror] ' + e.message.slice(0, 300)));
p.on('requestfailed', (r) => failed.push(r.url().slice(0, 160) + ' ' + r.failure()?.errorText));
p.on('response', (r) => { if (r.status() >= 400) failed.push(r.status() + ' ' + r.url().slice(0, 160)); });
p.on('request', (r) => { try { const h = new URL(r.url()).host; hosts.set(h, (hosts.get(h) || 0) + 1); } catch {} });
await p.goto(url, { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(7000); // preloader + IX2 page-load timelines
const info = await p.evaluate(() => ({
  htmlClass: document.documentElement.className,
  height: document.documentElement.scrollHeight,
  lotties: [...document.querySelectorAll('[data-animation-type="lottie"],[data-animation-type="lazy-lottie"]')].map((e) => e.children.length),
  preloader: getComputedStyle(document.getElementById('preloader')).display + '/' + getComputedStyle(document.getElementById('preloader')).opacity,
  videos: [...document.querySelectorAll('video')].map((v) => ({ paused: v.paused, t: +v.currentTime.toFixed(2), muted: v.muted })),
  swiper: !!document.querySelector('.swiper-initialized'),
  split: document.querySelectorAll('[animate] .char').length,
  lenis: document.documentElement.classList.contains('lenis'),
}));
const shots = [];
const total = info.height;
for (let y = 0, i = 0; y < total; y += +STEP, i++) {
  await p.evaluate((yy) => window.scrollTo(0, yy), y);
  await p.waitForTimeout(1200);
  const f = `${out}/s${String(i).padStart(2, '0')}_y${y}.png`;
  await p.screenshot({ path: f });
  shots.push(f);
}
fs.writeFileSync(`${out}/report.json`, JSON.stringify({ info, errors, failed, hosts: [...hosts.entries()] }, null, 2));
console.log(JSON.stringify({ info, errors: errors.slice(0, 25), failed: failed.slice(0, 25), hosts: [...hosts.entries()] }, null, 2));
await b.close();
