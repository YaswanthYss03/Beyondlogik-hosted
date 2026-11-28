// node dyn.mjs <base>  — blog "View more" (read-only, any site); contact-form check ONLY on localhost (never submits on the live site)
import { chromium } from 'playwright-core';
const base = process.argv[2];
const isLocal = /^http:\/\/localhost(:\d+)?$/.test(base);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route(/(googletagmanager|contentsquare|zoho|pagesense|licdn|linkedin|luckyorange|salesiq|challenges\.cloudflare)/, (r) => r.abort());
const p = await ctx.newPage();
const reqs = []; p.on('request', (r) => reqs.push(r.method() + ' ' + r.url().replace(base, '')));
const out = {};
// 1. blog "View more" (Finsweet CMS Load)
await p.goto(base + '/blog', { waitUntil: 'load' }); await p.waitForTimeout(7000);
await p.locator('[fs-cc="deny"]').first().click().catch(() => {});
const count = () => p.evaluate(() => document.querySelectorAll('[fs-cmsload-element="list"] > *').length);
out.blogBefore = await count();
const more = p.locator('.w-pagination-next').first();
await more.scrollIntoViewIfNeeded(); await p.waitForTimeout(1500);
reqs.length = 0;
await more.click(); await p.waitForTimeout(5000);
out.blogAfter1 = await count();
out.pageFetch = reqs.filter((r) => /57610b54_page/.test(r)).slice(0, 3);
await more.scrollIntoViewIfNeeded().catch(() => {}); await p.waitForTimeout(1000);
await more.click().catch(() => {}); await p.waitForTimeout(5000);
out.blogAfter2 = await count();
out.lastTitles = await p.evaluate(() => [...document.querySelectorAll('[fs-cmsload-element="list"] > *')].slice(-2).map((e) => e.innerText.replace(/\s+/g, ' ').slice(0, 60)));
// 2. contact form — local replica only
if (isLocal) {
  await p.goto(base + '/contact-us', { waitUntil: 'load' }); await p.waitForTimeout(6000);
  await p.locator('[fs-cc="deny"]').first().click().catch(() => {});
  const dialogs = []; p.on('dialog', async (d) => { dialogs.push(d.message()); await d.dismiss(); });
  await p.locator('#contactForm .submit-form').click(); await p.waitForTimeout(800);
  out.emptySubmitErrors = await p.evaluate(() => [...document.querySelectorAll('[input-error]')].map((e) => getComputedStyle(e).display));
  await p.fill('#nameInput', 'Test Person'); await p.fill('#emailInput', 'test@example.com'); await p.fill('#commentInput', 'hello');
  reqs.length = 0;
  await p.locator('#contactForm .submit-form').click(); await p.waitForTimeout(2500);
  out.dialogs = dialogs;
  out.outboundAfterSubmit = reqs.filter((r) => r.startsWith('POST') || /netlify|zoho|webflow\.com/.test(r));
  out.url = p.url().replace(base, '');
}
console.log(JSON.stringify(out, null, 1));
await b.close();
