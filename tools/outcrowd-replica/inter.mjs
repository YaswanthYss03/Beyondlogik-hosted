import { chromium } from 'playwright-core';
const url = process.argv[2];
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const ctx = await b.newContext({ viewport: { width: 1440, height: 900 } });
await ctx.route(/(googletagmanager|contentsquare|zoho|pagesense|licdn|linkedin|luckyorange|salesiq)/, (r) => r.abort());
const p = await ctx.newPage();
await p.goto(url, { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(6000);
const out = {};
const cs = (sel, props, i = 0) => p.evaluate(([s, pr, i]) => { const e = document.querySelectorAll(s)[i]; if (!e) return 'MISSING'; const c = getComputedStyle(e); return Object.fromEntries(pr.map((k) => [k, c[k]])); }, [sel, props, i]);
// 1. real wheel scroll (Lenis) → nav collapses
await p.mouse.move(700, 450);
for (let i = 0; i < 12; i++) { await p.mouse.wheel(0, 250); await p.waitForTimeout(60); }
await p.waitForTimeout(1500);
out.scrollY = await p.evaluate(() => Math.round(scrollY));
out.navCollapsed = await cs('.nav-new', ['width', 'backgroundColor']);
out.navGrey = await cs('.nav_link-c.contact.grey', ['opacity', 'transform']);
out.showreel = await cs('.showreal-home', ['width', 'borderRadius']);
// 2. awards hover
await p.evaluate(() => document.querySelector('.awards-list-item').scrollIntoView({ block: 'center' }));
await p.waitForTimeout(1500);
const ab = await p.locator('.awards-list-item').first().boundingBox();
await p.mouse.move(ab.x + ab.width / 2, ab.y + ab.height / 2);
await p.waitForTimeout(1200);
out.awardsBg = await cs('.awards-bg', ['height', 'backgroundColor']);
out.awardsImg = await cs('.awards-img', ['opacity', 'transform']);
// 3. case card hover
await p.evaluate(() => document.querySelector('.startup-list-item').scrollIntoView({ block: 'center' }));
await p.waitForTimeout(1500);
const cb = await p.locator('.startup-list-item').first().boundingBox();
await p.mouse.move(cb.x + cb.width / 2, cb.y + cb.height / 2);
await p.waitForTimeout(1000);
out.caseHover = await cs('.startup-list-item', ['backgroundColor']);
out.caseLogo = await cs('.client-logo-hover', ['opacity', 'transform']);
// 4. testimonial hover
await p.evaluate(() => document.querySelector('.swiper-slide').scrollIntoView({ block: 'center' }));
await p.waitForTimeout(1500);
const tb = await p.locator('.swiper-slide-active').first().boundingBox();
await p.mouse.move(tb.x + tb.width / 2, tb.y + tb.height / 2);
await p.waitForTimeout(1200);
out.slide = await p.evaluate(() => { const e = document.querySelector('.swiper-slide-active'); const c = getComputedStyle(e); return { bg: c.backgroundColor, color: c.color, w: e.style.width }; });
out.clutch = await cs('.icon-clutch-full', ['width', 'opacity']);
// 5. FAQ open
await p.evaluate(() => document.querySelector('.faq-dropdown').scrollIntoView({ block: 'center' }));
await p.waitForTimeout(1500);
await p.locator('.faq-dropdown .w-dropdown-toggle').first().click();
await p.waitForTimeout(1500);
out.faqOpen = await p.evaluate(() => { const d = document.querySelector('.faq-dropdown'); return { cls: d.querySelector('.w-dropdown-list').className, h: Math.round(d.querySelector('.w-dropdown-list').getBoundingClientRect().height), plus: getComputedStyle(d.querySelector('.line-2')).transform }; });
// 6. service card spotlight var
await p.evaluate(() => document.getElementById('cards').scrollIntoView({ block: 'center' }));
await p.waitForTimeout(1500);
const sb = await p.locator('.service-card').first().boundingBox();
await p.mouse.move(sb.x + 100, sb.y + 120);
await p.waitForTimeout(600);
out.spot = await p.evaluate(() => document.querySelector('.service-card').style.getPropertyValue('--mouse-x'));
console.log(JSON.stringify(out));
await b.close();
