# outcrowd.io replica — generator and checks

`app/(outcrowd)/` is an exact replica of https://www.outcrowd.io/ — the home page and the 11 pages it links to:

| Route | Notes |
|---|---|
| `/` | home page |
| `/cases`, `/services`, `/about-us`, `/contact-us` | |
| `/branding-page`, `/design-page`, `/development-page` | the three service pages |
| `/blog` | all 9 list pages: "View more" (Finsweet CMS Load) fetches `/blog?57610b54_page=N` from this site |
| `/blog/<slug>` | the three articles featured on the home page |

Generated from `outcrowd_scrape/` (`code/homepage-original.html`, `code/pages/*.html`, assets listed in `manifest.json`).

## How it is built
| Piece | Where | Notes |
|---|---|---|
| Markup | `components/outcrowd/<page>/*.tsx`, `components/outcrowd/shared/*.tsx` | one component per section, converted from the original HTML: same classes, `data-w-id` anchors, initial inline styles and text. Sections identical on several pages (header, footer, CTA, FAQ, clients, cookie banner …) live in `shared/`. Webflow `.w-embed` blocks, inline SVG and video wrappers stay raw HTML. |
| Page data | `components/outcrowd/<page>/data.ts` | the page's `<head>` styles, title/meta, Webflow ids (`data-wf-page` …) and script list |
| Layout | `app/(outcrowd)/layout.tsx` | own root layout (no Beyondlogik header/mascot/CSS): Webflow stylesheet, self-hosted Lora, `w-mod-js` snippet |
| CSS | `public/outcrowd/css/webflow.css`, `lora.css` | the original stylesheet with asset URLs pointed at `public/outcrowd/`; Lora (blog article text) self-hosted instead of Google Fonts |
| Scripts | `public/outcrowd/js/vendor/`, `public/outcrowd/js/inline/` | the original runtime (jQuery 3.5.1, Webflow IX2 + Lottie chunks with this site's interaction data, Lottie lazy loader, Lenis 1.0.23, SplitType 0.3.4, GSAP 3.11.4/3.11.5 + ScrollTrigger, Swiper 8, Finsweet cookie consent / CMS Load / CMS Filter / Select Custom with their helper modules) and every page's inline scripts, verbatim, named by content hash |
| Replay | `components/outcrowd/Runtime.tsx` | sets the page's Webflow ids, runs the scripts after hydration and replays `readystatechange → DOMContentLoaded → readystatechange → load` like a real page load |

Changed or removed on purpose:
* analytics/tracking: Google Tag Manager, Contentsquare, Lucky Orange, Zoho (SalesIQ chat, PageSense, CRM), LinkedIn Insight;
* the contact form (`/contact-us` and the articles) keeps its markup and field validation, but **does not submit**: the original posts
  to Outcrowd's CRM behind Cloudflare Turnstile (their site key). The patched script is `public/outcrowd/js/inline/contact-form-*.js`
  (`__ocFormDisabled`) — point it at your own endpoint;
* kept: Calendly popups ("Book a call", loaded from assets.calendly.com) and the cookie banner.

Not replicated (links on these pages that 404 here): the 5 case studies linked from `/cases` (`/fitonist`, `/nopan`, `/ramos`,
`/stable0x`, `/cybervergent`), the 4 blog category pages (`/category/*`) and the other 100 blog articles.

## Beyondlogik brand layer
The pages above are the outcrowd.io design carrying **Beyondlogik's** identity. `brand.mjs` applies it on top of the generated files
(idempotent; `generate.mjs` runs it at the end, or `node tools/outcrowd-replica/brand.mjs .`). Settings are in `BRAND` at its top.
| What | Where it comes from |
|---|---|
| Logo (nav, preloader, About hero) | Lotties built from `public/img/logo-mark-168.webp` → `public/brand/beyondlogik-logo*.json` (one per slot shape; frame 0 = the logo at rest, Webflow's hover / preloader playback shows a pulse) |
| Name in titles, meta, headings, company copy, copyright | "Outcrowd" → "Beyondlogik" |
| Email, socials, office address/phone, footer location | `BRAND` (values from `lib/content.ts`, still **placeholders**: `hello@beyondlogik.com`, `#` links, "City, Country", `+00 000 000 0000`) |
| "Book a call" | goes to `/contact-us` (was Outcrowd's Calendly popup; the Calendly scripts are removed) |
| Social-preview image | `public/brand/og-beyondlogik.png` (the original's background with the Beyondlogik logo) |
| Favicon | `public/img/logo-mark-168.webp` (`app/(outcrowd)/layout.tsx`) |
| Nav | "Sirpi" (→ `/studio`) added after "About us" (desktop + mobile menu); the bar sits at the **bottom** of the viewport (`app/(outcrowd)/beyondlogik.css`: desktop pill 32 px above the edge, phone bar on the bottom edge; cookie banner and "Book a call" lifted above it) |
| Yaazhi | `components/YaliPet.tsx` mounted in `app/(outcrowd)/layout.tsx` |

**Still Outcrowd's material — replace before publishing.** Left as written on purpose because they state facts about Outcrowd or quote
real people: the client testimonials (Clutch), "Outcrowd partnered with / transformed …" case texts, award/news items and the blog
articles. Everything else that came from outcrowd.io is also theirs: client logos and case studies, the awards list, the numbers
($300m, 60+, 100M, 24%), the About page story/team photos, images, videos, animations, and the ITC Avant Garde font (commercial licence).

Because of this layer, `verify.mjs` against the live site now shows the expected differences (logo, name, nav position, contact details).

## Regenerate
`generate.mjs` needs `parse5` (`npm i --no-save parse5@7`). It **overwrites** `components/outcrowd/<page>/`, `components/outcrowd/shared/`
and `app/(outcrowd)/**/page.tsx`, so text edits made there are lost. To add a page: save its HTML under `outcrowd_scrape/code/pages/`,
download its assets into `outcrowd_scrape/` + `manifest.json`, and add it to `PAGES`.
```
node tools/outcrowd-replica/generate.mjs .                 # reuse the runtime copies already in public/outcrowd/
node tools/outcrowd-replica/generate.mjs . <downloadDir>   # after re-downloading the runtime scripts
```

## Compare against the live site
Needs `playwright-core` and Chrome at `/usr/bin/google-chrome`; run the site first (port 3100).
| Script | What it does |
|---|---|
| `verify.mjs <outDir> <route...>` | per page, live vs local: Webflow/Lottie/video state, page height before/after scrolling, element-by-element DOM diff, console errors, failed requests, screenshots down the page (`W`, `H`, `STEP` env vars for the viewport) |
| `pair.py <liveDir> <localDir> <outDir>` | side-by-side images and mean pixel difference per screenshot |
| `dynamic.mjs <base>` | blog "View more" on any site; contact-form validation/no-submit **only** when `<base>` is localhost |
| `inter.mjs <url>` | home page: wheel scroll (Lenis, nav collapse, showreel), hovers, FAQ, Clutch heading |
| `qa.mjs`, `domdump.mjs` | single-site screenshots / DOM dump |

Result at the time of writing: all 12 pages at 1440×900 and 390×844 have the same DOM, the same page heights (before and after
scrolling) and no console errors or failed requests; screenshots are equal except for video/Lottie playback frames.
