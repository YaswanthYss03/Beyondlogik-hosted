import { chromium } from 'playwright-core';
import fs from 'fs';
const [url, out] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route(/(googletagmanager|contentsquare|zoho|pagesense|licdn|linkedin|luckyorange|salesiq|calendly)/, (r) => r.abort());
const p = await ctx.newPage();
await p.goto(url, { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(5000);
const rows = await p.evaluate(() => {
  const res = [];
  const skip = (e) => ['SCRIPT', 'NOSCRIPT', 'NEXTJS-PORTAL', 'NEXT-ROUTE-ANNOUNCER', 'svg', 'LINK', 'STYLE', 'IFRAME', 'TEMPLATE'].includes(e.tagName) || e.closest('svg,[data-animation-type],.w-embed,.swiper-wrapper .swiper-slide-duplicate');
  const walk = (e) => {
    for (const c of e.children) {
      if (skip(c)) continue;
      const own = [...c.childNodes].filter((n) => n.nodeType === 3).map((n) => n.nodeValue).join('').replace(/\s+/g, ' ').trim();
      const src = c.getAttribute('src'); 
      res.push([c.tagName, c.getAttribute('class') || '', c.getAttribute('data-w-id') || '', own, src ? src.split('/').pop().replace(/^[0-9a-f]{24}_/, '').replace(/^[0-9a-f]{8}_/, '') : ''].join(' | '));
      walk(c);
    }
  };
  walk(document.body);
  return res;
});
fs.writeFileSync(out, rows.join('\n'));
console.log(out, rows.length);
await b.close();
