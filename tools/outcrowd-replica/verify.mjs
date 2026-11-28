// W=1440 H=900 STEP=900 node verify.mjs <outDir> <route...>  — compares https://www.outcrowd.io<route> with http://localhost:3100<route>
import { chromium } from 'playwright-core';
import fs from 'fs';
const [OUT, ...routes] = process.argv.slice(2);
const W = +(process.env.W || 1440), H = +(process.env.H || 900), STEP = +(process.env.STEP || 900);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
const BLOCK = /(googletagmanager|contentsquare|zoho|pagesense|licdn|linkedin|luckyorange|salesiq|challenges\.cloudflare)/;
async function open(url, log) {
  const ctx = await b.newContext({ viewport: { width: W, height: H } });
  await ctx.route(BLOCK, (r) => r.abort());
  const p = await ctx.newPage();
  p.on('console', (m) => { if (m.type() === 'error') log.errors.push(m.text().slice(0, 200)); });
  p.on('pageerror', (e) => log.errors.push('[pageerror] ' + e.message.slice(0, 200)));
  p.on('response', (r) => { if (r.status() >= 400) log.failed.push(r.status() + ' ' + r.url().slice(0, 150)); });
  p.on('requestfailed', (r) => { const t = r.failure()?.errorText; if (t !== 'net::ERR_ABORTED' && !BLOCK.test(r.url())) log.failed.push(t + ' ' + r.url().slice(0, 150)); });
  p.on('request', (r) => { const h = new URL(r.url()).host; if (!/localhost|outcrowd\.io|website-files|cloudfront|jsdelivr|unpkg|cdnjs|calendly|dropbox|googleapis|gstatic/.test(h)) log.hosts.add(h); if (url.includes('localhost') && !h.startsWith('localhost')) log.hosts.add(h); });
  await p.goto(url, { waitUntil: 'load', timeout: 120000 });
  await p.waitForTimeout(8000);
  return p;
}
const info = (p) => p.evaluate(() => ({
  ix: document.documentElement.classList.contains('w-mod-ix'),
  wfPage: document.documentElement.getAttribute('data-wf-page'),
  height: document.documentElement.scrollHeight,
  lotties: [...document.querySelectorAll('[data-animation-type="lottie"]')].filter((e) => e.querySelector('svg,canvas')).length + '/' + document.querySelectorAll('[data-animation-type="lottie"],[data-animation-type="lazy-lottie"]').length,
  videos: [...document.querySelectorAll('video')].map((v) => (v.paused ? 'paused' : 'play')).join(','),
  imgsBroken: [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.getAttribute('src')).map((i) => i.getAttribute('src').slice(-50)),
}));
const dom = (p) => p.evaluate(() => {
  const res = [];
  const skip = (e) => ['SCRIPT', 'NOSCRIPT', 'NEXTJS-PORTAL', 'NEXT-ROUTE-ANNOUNCER', 'svg', 'LINK', 'STYLE', 'IFRAME', 'TEMPLATE'].includes(e.tagName) || (e.parentElement === document.body && e.hasAttribute('hidden')) || e.closest('svg,[data-animation-type],.w-embed,.swiper-slide-duplicate') || /zsiq|siq|calendly/.test(e.className + '');
  const walk = (e) => { for (const c of e.children) { if (skip(c)) continue; const own = [...c.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join('').replace(/\s+/g, ' ').trim(); const src = c.getAttribute('src'); res.push([c.tagName, c.getAttribute('class') || '', own, src ? decodeURIComponent(src.split('/').pop()).replace(/^[0-9a-f]{24}_/, '').replace(/^[0-9a-f]{8,12}_/, '').replace(/[^A-Za-z0-9.-]+/g, '_') : ''].join(' | ')); walk(c); } };
  walk(document.body); return res;
});
const summary = {};
for (const route of routes) {
  const name = route === '/' ? 'home' : route.replace(/^\//, '').replace(/[/?=]/g, '_').slice(0, 60);
  const dir = `${OUT}/${name}`; fs.mkdirSync(dir, { recursive: true });
  const logs = { live: { errors: [], failed: [], hosts: new Set() }, local: { errors: [], failed: [], hosts: new Set() } };
  const [L, M] = await Promise.all([open('https://www.outcrowd.io' + route, logs.live), open('http://localhost:3100' + route, logs.local)]);
  const [iL, iM] = await Promise.all([info(L), info(M)]);
  const [dL, dM] = await Promise.all([dom(L), dom(M)]);
  fs.writeFileSync(`${dir}/dom-live.txt`, dL.join('\n')); fs.writeFileSync(`${dir}/dom-local.txt`, dM.join('\n'));
  let domDiff = 0; const n = Math.max(dL.length, dM.length); const firstDiffs = [];
  for (let i = 0; i < n; i++) if (dL[i] !== dM[i]) { domDiff++; if (firstDiffs.length < 6) firstDiffs.push([i, dL[i], dM[i]]); }
  const total = Math.min(iL.height, iM.height);
  let k = 0;
  for (let y = 0; y < total; y += STEP, k++) {
    await Promise.all([L.evaluate((yy) => window.scrollTo(0, yy), y), M.evaluate((yy) => window.scrollTo(0, yy), y)]);
    await Promise.all([L.waitForTimeout(1300), M.waitForTimeout(1300)]);
    const f = `s${String(k).padStart(2, '0')}_y${y}.png`;
    fs.mkdirSync(`${dir}/live`, { recursive: true }); fs.mkdirSync(`${dir}/local`, { recursive: true });
    await Promise.all([L.screenshot({ path: `${dir}/live/${f}` }), M.screenshot({ path: `${dir}/local/${f}` })]);
  }
  const [iL2, iM2] = await Promise.all([info(L), info(M)]);
  summary[route] = { live: { ...iL, heightAfter: iL2.height }, local: { ...iM, heightAfter: iM2.height }, domRows: [dL.length, dM.length], domDiff, firstDiffs,
    localErrors: logs.local.errors.slice(0, 8), liveErrors: logs.live.errors.slice(0, 4), localFailed: logs.local.failed.slice(0, 8), localExternalHosts: [...logs.local.hosts] };
  console.log(route, JSON.stringify(summary[route]));
  await L.context().close(); await M.context().close();
}
fs.writeFileSync(`${OUT}/summary-${routes.length}-${Date.now()}.json`, JSON.stringify(summary, null, 1));
await b.close();
