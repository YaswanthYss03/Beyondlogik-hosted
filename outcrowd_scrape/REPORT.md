# outcrowd.io — Homepage Investigation Report

**Source:** https://www.outcrowd.io/ · **Captured:** 2026-11-24 · **Method:** raw HTML + Webflow CSS download, then live inspection in headless Chrome 150 (computed styles, DOM geometry, network log, screenshots at 1440 / 768 / 390 px).
**Scope:** the **homepage only**. Sub-pages (`/cases`, `/services`, `/blog`, `/about-us`, `/contact-us`, `/branding-page`, `/design-page`, `/development-page`) were not scraped.

> All numbers below are **computed values at a 1440 px viewport** unless stated. **Y-offsets are from a cold page load.** After you scroll through the page, GSAP pin-spacers push everything from the FAQ downward by ≈ 630 px (cold height ≈ 18 400 px → **19 038 px** once scrolled; 13 919 @768, 19 442 @390). Treat offsets as relative order and rough size, not pixel-exact positions; widths, heights, radii, colors and type sizes are exact.

---

## 1. What was delivered (folder map)

```
outcrowd_scrape/
├─ REPORT.md                 ← this file
├─ ASSET_INDEX.md            ← every asset: size, dimensions, which section/element uses it
├─ manifest.json             ← machine-readable list (original URL → local path)
├─ svg/        43 files  (11 MB)   illustrations, logos, icons, hero widgets, brand lines
├─ images/     67 files  (15 MB)   webp / png / jpg / avif   (+ images/_responsive/ = 35 srcset variants)
├─ lottie/     13 files  (2.8 MB)  Lottie JSON animations (hero widgets, service cards, logos)
├─ video/       2 files  (5.5 MB)  showreel-home.mp4, taxi-app-main-v2_XdXjXRKv.mp4
├─ audio/       1 file             click_min.mp3 (hover click sound)
├─ fonts/       6 files            ITC Avant Garde Std (woff / woff2 / ttf)
├─ code/       original HTML, full Webflow CSS, the site's 14 inline <style> and 38 inline <script> blocks (exact animation logic), page-text.txt (all copy)
├─ reference-screenshots/    22 desktop + 24 mobile + 14 tablet slices, plus contact sheets (sheet_d_*, sheet_m_*)
└─ _analysis/                raw JSON from the inspection (computed styles, network log, asset-usage map)
```

**166 unique assets downloaded, 0 failures, all validated** (real MP4/H.264, real font files, no HTML error pages saved as images).
113 are confirmed rendering on the homepage; the other 53 come from the shared Webflow stylesheet and belong to other pages (project case images such as `Planet_9.jpg`, `Toyota_4.jpg`, `col-*.webp`) or meta tags (favicon, OG image). They're kept in case you replicate those pages; see `ASSET_INDEX.md`.

**Deliberately not downloaded:** analytics/chat/tracking (Contentsquare, Zoho PageSense + SalesIQ, LinkedIn Insight, Lucky Orange), the Webflow runtime, and CDN libraries (use the versions in §2).

---

## 2. Tech stack (what the original runs on)

| Layer | Detail |
|---|---|
| Platform | **Webflow** (static CSS `outcrowd-2-0-new-superfinal.webflow.shared…min.css`, 344 KB) behind Cloudflare |
| Smooth scroll | **Lenis** — `lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.7, smoothTouch: false` |
| Text/scroll animation | **GSAP 3.11.4 + ScrollTrigger** and **SplitType** (chars/words/lines) |
| Slider | **Swiper 8** (testimonials) |
| Vector animation | **Lottie** via Webflow's lottie component (13 JSON files) |
| Scheduling | **Calendly** popup widget (opened by every "Book a call") |
| Cookie consent | Finsweet `fs-cc` banner |
| jQuery | 3.5.1 (Webflow dependency only) |
| Animations without library | plain `scroll` listeners in inline scripts (showreel resize, stages text, Clutch heading) — see `code/inline-scripts.js` |

---

## 3. Design tokens

### 3.1 Fluid root font-size — **the single most important thing to copy**
Every size on the site is in `rem`, and the root size scales with the viewport. This is why computed sizes are odd numbers (63.936 px, 45.9999 px).

```css
html            { font-size: 1rem; }                  /* default / mobile ≤767px → 16px */
@media (min-width: 768px) and (max-width: 991px)  { html { font-size: 1vw; } }
@media (min-width: 992px) and (max-width: 1919px) { html { font-size: 1vw; } }  /* 1440px → 14.4px */
@media (min-width: 1920px)                        { html { font-size: .8vw; } } /* 1920px → 15.36px */
body { font-family: "Itcavantgardestd Md", sans-serif; font-size: 1rem; font-weight: 500; line-height: 1.25rem; color:#333; background:#fff; }
```
Quirk to be aware of: at **768–991 px** the root is `1vw`, so the *desktop layout shrinks proportionally* (root ≈ 7.7 px at 768) and text becomes tiny. Below 768 it jumps back to 16 px with the mobile layout. Decide whether to copy that or fix it for tablets.

`px ÷ 14.4 = rem` at 1440 (e.g. 63.936 px = 4.44rem, 112 px = 7.78rem, 140 px = 9.72rem).

### 3.2 Colors
| Role | Value | Notes |
|---|---|---|
| Page / dark section bg | `#080808` (`--dark-black-900`) | main canvas; `.page-wrapper.dark` |
| Card bg (services) | `#101010` | with `1px solid #262626` |
| Nav pill bg | `#191919` (`--dark-black`) | |
| Other dark surfaces | `#171717`, `#262626`, `#404040` (`--new-neutral-700`) | icon tiles, secondary buttons, `#page-transition` overlay |
| Secondary text on dark | `#737373` (`--new-neutral-500`) | descriptions |
| Muted text/links | `#9c9c9c`, `#a3a3a3` | footer links `#9c9c9c`; copyright `#a3a3a3` |
| Light surfaces | `#ffffff`, `#f5f5f5` (testimonial cards), `#fafafa`, `#e6e6e6` | clients/testimonials are **white** sections |
| Text on light | `#080808` (headings), `#737373` (body) | |
| **Accent orange** | `#fe4a23` | "Contact" button, "Write us", orange tiles |
| **Accent purple** | `#774dff` (floating CTA) · `#8a5cff` (`--violet`, text links) | |
| Focus ring | `#4d65ff` | `outline: .125rem solid; offset .125rem` |
| Hairline border | `rgba(255,255,255,.10)` | stat cards |

Gradients (verbatim):
- Hero tag pill: `radial-gradient(185.4% 106.06% at 66.51% 82.61%, #131111 0%, #262222 100%)`
- Stat-section edge fades: `linear-gradient(-270deg, #080808 40.7%, rgba(8,8,8,0) 100%)` (left) and `270deg` (right)
- Service-card hover spotlight: `radial-gradient(800px circle at var(--mouse-x) var(--mouse-y), rgba(255,255,255,.06), transparent 20%)` (`::before`) + `600px … .08` (`::after`), opacity transition 500 ms
- Top of page: fixed `.top-gradient` (720×225) darkening under the nav.

### 3.3 Typography
Effectively **one family, one weight**: *ITC Avant Garde Gothic Std — Medium*, `font-weight: 500`, everywhere. The CSS also declares Book, Book Condensed, Medium Condensed and Extra-Light Oblique, but no rendered text on the homepage uses them. A Google font (*Lora*) is loaded by the WebFont loader but nothing visible uses it (leftover).

| Style | Size @1440 (rem) | Line-height | Letter-spacing | Color | Where |
|---|---|---|---|---|---|
| Hero H1 | 63.94 px (4.44) | 1.0 (63.94) | −0.01em (−0.64 px) | #fff | "Design & Brand Acceleration for SaaS Startups" |
| Section H2 | 63.94 px | 1.0 | normal | #080808 / #fff | Clients speak out · Awards · Our News |
| "Stages" H2 (`.case-heading`) | 64 px | 69.12 px | −1.2 px | #fff | |
| Section name `.section-name` | 140 px (9.72) | 126 px (0.9) | normal | #fff | "Services" |
| Stat number `.card-hero-heading` | 112 px (7.78) | 76.16 px | −1.13 px | #fff | $300m · 60+ · 100M · 24% |
| CTA H2 | 112 px | 108.67 px | −2 px | #fff | "Innovate with us" |
| Rating "5.0" | 112 px | 57.12 px | −11.2 px | #080808 | testimonial cards |
| FAQ title H3 | 56 px (3.89) | 56 px | normal | #fff | "Questions and Answers" |
| Service card title H4 | 46 px (3.19) | 50.4 px | normal | #fff | Brand Strategy… |
| Stage H3 / intro H2 | 46 px | 53.8 / 54.3 px | normal | #fff | Pre-seed · "We prove, design…" |
| Startup name | 32 px | 38.4 px | normal | #080808 | case list |
| Awards title `.heading-5` | 32 px | 34.2 px | normal | #fff | |
| Clients H3 `.brands-heading` | 32 px | 38.9 px | normal | #080808 | |
| Statement `.b1` (large) | 26 px | 36.4 px | normal | #fff | "Instead of a request…" |
| FAQ question | 24 px (1.67) | 28.56 px | normal | #fff | |
| Blog title | 24 px | 30 px | normal | #fff | |
| Quote `.heading-5` | 22 px | 29.9 px | normal | #080808 | testimonials |
| Body lead `.b1` | 18–20 px | 25–28 px | normal | #737373 | |
| Tag text | 18 px | 18 px | normal | #fff | pill labels |
| Name `.body-b2` | 19 px | 23.4 px | normal | #080808 | |
| Small body | 16 px (1.11) | 23–24 px | normal | #737373 | card descriptions |
| Body / FAQ answer | 14.4 px (1) | 20.16 px | normal | #737373 | |
| Button text / footer links | 14 px (.97) | 14–18 px | normal | #fff | |
| Copyright | 16.2 px | 25.2 px | normal | #a3a3a3 | |

Global text rendering: `-webkit-font-smoothing: antialiased; text-rendering: optimizeLegibility`.
Mobile (≤767, root 16 px): H1 **42 px**, `.section-name` **78 px / 80**, stat numbers **72 px**, `.case-heading` **50 px**, intro H2 **28 px**, service titles **28 px** (line-height 114%).

### 3.4 Radii, borders, spacing
| Element | Radius | Notes |
|---|---|---|
| Cards (stats, services, CTA) | **27 px (1.88rem)** | |
| Nav pill | 12 px (.833rem), padding 4 px, **594×50**, bg `#191919` | |
| Nav "Contact" button | 8 px (.56rem), 97×40, padding `1.01rem 1.46rem .8rem` | |
| Hero/section tag pill | 34.56 px (2.4rem) | 293×35 |
| Floating "Book a call" | 99.9 px (pill), **198×68** | fixed, `right/bottom: 15.84px`, z 20, bg `#774dff` |
| CTA "Write us" / "Book a call" | 16 px (computed), 200×93 / 229×94 | text 21.6 px |
| Testimonial card | 24 px, 602×404, padding `48 56 48 64` | bg `#f5f5f5` |
| Case-list card | 16 px, 399×355, padding `31 16 22 20` | hover bg `#f5f5f5` |
| Awards row | 12.6 px, 1368×104, padding `35 39`, grid `1fr 1fr 2fr 1fr` | |
| Social icons | 18 px, 60×60 | |
| Cookie banner | 28.8 px, 683×157, bg `#191919`, bottom-right 14.4 px, z 998 | |

**Containers (max-width, centered):** 1116 (services) · 1296 (FAQ) · 1332 (CTA) · 1368 (clients slider, testimonials, awards) · 1425.6 (clients) · 1440. Side gutters are ~2.5–5 % of the viewport. `--rich-width: 92%`.
**Section padding (vertical):** hero top 162 px · services `263 / 192` · clients top 163 · testimonials `86 / 192` · awards `192 / 74` · blog `230 / 158` · FAQ `230 / 94` · CTA `230 / 9` · footer `86 / 29`.

---

## 4. Global chrome (present on every scroll position)

1. **Preloader** — first visit per browser session only. Full-screen white (`.preloader-wrapper`), dark Lottie logo (`logo dark.json`). Triggered by an auto-click on `#startPreloader`; `sessionStorage.preloaderClicked` prevents replay. Internal links (`[internal-link]`) hide it and use `#page-transition` (fixed, `#404040`, `bottom` transition .9 s) as the page-change wipe.
2. **Navigation** (`.header-wrapper`, fixed, z 99999, 1008 px wide, centered, padding 16 px) holding a pill `.nav-new`:
   - Top of page: white infinity-loop logo (Lottie `logo white.json`, 36×31) + **Cases · Service · Blog · About us** (14.4 px, white, 34 px gap) + orange **Contact**.
   - After scrolling: links collapse to **[gray "Book a call"] [orange "Contact"]** next to the logo.
   - On the **white sections** (clients/testimonials) the pill turns light gray and the logo cross-fades to the black version (`.logo-white` / `.logo-black`, opacity+z-index .3 s; `.nav-new` bg .3 s).
   - Mobile: logo + 2-line hamburger (top right).
3. **Floating "Book a call"** — purple pill fixed bottom-right with ↗ arrow; opens Calendly. Visible the whole page.
4. **Cookie banner** — Finsweet; text `#737373` 14.1 px, buttons **Deny all** (white) / **Accept** (orange).
5. **Custom cursors — inert (corrected).** The markup and CSS for two 194×194 cursor discs exist (`.custom-cursor` "View project", `.custom-cursor-2` "Read"), but no script ever shows them: verified live, they stay `display: none` while hovering Services and Blog. There is no custom cursor in practice; don't build one.
6. **Sound** — `click_min.mp3` plays on `mouseenter` of each awards row.

---

## 5. Section-by-section specification (top → bottom, 1440 px)

### 5.1 Hero — y 0 → ~2190 (wrapper `.hero-height-new` 2520 px tall to give scroll room)
- bg transparent over black (`#000`/`#080808`), top padding **162 px**.
- Pill tag **"Digital brand design agency"** (293×35 at x 573, y 163, gradient bg above, 18 px).
- **H1** 605×192, centered (x 418), 3 lines: *Design & Brand / Acceleration / for SaaS Startups* (63.94 px, white, z 5).
- **Parallax widgets (`.hero-paralax set-1 … set-7`)** floating around the H1; they move with the mouse/scroll (Webflow interactions). Measured positions @1440 (cold load):
  | Set | What it is | Box (x, y, w×h) | File |
  |---|---|---|---|
  | set-1 | "Installs" bar-chart card, top-right | x 1164, 230 wide | Lottie `vidget 9.json` |
  | set-2 | blue circle "+30 % Speed up your productivity" | 1041, 506, 151×151 | `hero-home-parallax.svg` |
  | set-3 | "Key features" pill | 1098, 719, 172×46 | `hero-paralax-3.1.svg` |
  | set-4 | "Widget control / +58 %" line-chart card | 216, 555, 253×144 | Lottie `vidget 12.json` |
  | set-5 | curved arrow scribble | 216, 492, 66×50 | `hero-paralax-5.svg` |
  | set-6 | small bar-chart card, left | 72, 346, 135×141 | Lottie `vidget 10.json` |
  | set-7 | white circle with orange pulse icon | 158, 280, 107×113 | Lottie `vidget 11.json` |
  Sets 1, 4, 6, 7 are `hide-mob`; duplicates tagged `hide-laptop` exist for narrower desktop widths.
- **Hero frame = the showreel.** `.showreal-home` (**691×364** at x 374, y 495, radius **24.5 px = 1.7vw**) holds `.lap-top-bg` (bg `#080808`, same radius) and, inside it, `.show-real-video` (674×355, radius **17.3 px = 1.2vw**) playing `<video autoplay muted loop playsinline>` (`showreel-home.mp4`, 1920×1080, 28.7 s, `object-fit: cover`, poster `videoframe_5896.png`). The video's first seconds show product screens (StableOx "Introducing OxUSD…", "New Stablecoin Paradigm"); later frames are the big black "S" on white.
  **Scroll logic (exact, from inline script):** let `f = scrollY / heroHeight`. `f ≤ 0.20` → width **48 %** (60 % if viewport ≥ 1921), radius `1.7vw` (video `1.2vw`). `0.20 < f ≤ 0.33` → width interpolates linearly to **100 %** and radii to **0**. `f > 0.33` → full-bleed (1440×758), no radius.

### 5.2 Stats / intro — y ≈ 2190, h 1171, bg `#080808`, `z-index: 20` (slides over the hero)
- **H2** (46 px, lh 54.3, centered, 625 px wide, white): *"We prove, design, implement, and market your idea with absolute transparency and efficiency in it's core"* — char-by-char fade (SplitType + GSAP scrub, see §6).
- **4 stat cards** `.stats-card-wrapper` 569×457, `.stats-card` bg `#080808`, `1px solid rgba(255,255,255,.1)`, radius 27 px, padding ≈ `19 20 32 50`. Two sit on each side and are **partly clipped off-screen** (left card x −261, right x 1104) with the edge-fade gradients above.
  | Number | Caption | Extra widget |
  |---|---|---|
  | **$300m** | In funding clients raised owing to our design work | "Business-driven UX" chip (static `chat popup.webp`, 239×54) |
  | **60+** | World's biggest international design awards won | ring badge (Lottie `vidget 13.json`, 148×154) |
  | **100M** | Active users experiencing our design every day via products we made | avatar stack (Lottie `vidget 14.json`, 211×76) |
  | **24%** | Of total marketing budgets converted into sales with our branding & materials | "💪 14 %" chip (Lottie `vidget 15.json`, 206×98) |

### 5.3 Stages of startup development — heading y ≈ 3361 (h 452, pad `144 / 0 / 86`), pinned body y ≈ 3093, **h 3600** (`.height-cases`, `section.is-cases-new`, bg `#080808`)
- Heading: **"Stages of startup development"** (64 px, lh 69.12, ls −1.2) + sub-line *"Examples of our most common engagement models into early-stage start-ups on different stages of the lifecycle."* (18 px, `#737373`). A scroll-driven background-position sweep (`#movingText1/2`, keyframes at 15–24 % and 28–35 % of section height, from `1240%` → `30%` → `−1240%`) lights up the text.
- **Left column (x 160, w 453)**, three steps stacked — **Pre-seed Bootstrapped**, **Seed**, **Series A** — each: H3 46 px, paragraph 16–18 px `#737373`, then a highlighted stat line ("**More than 40 %** of our clients on this stage get initial investment for MVPs" · "More than 25 % … Series A" · "We've helped **every start-up** …"). Non-active steps dim.
- **Right column**: sticky device images that rotate/crossfade per step — `startup-1/2/3.webp` (719×606, 693×495, 626×354; `.case-rotate-img set-1…3`).
- "View detais" [sic] link exists in a mobile variant.

### 5.4 Services — y ≈ 6621, h 3153, pad `263 / 0 / 192`, bg `#080808`
- **"Services"** `.section-name` 140 px / 126, white, container 1116 px, followed by 20 px `#737373` lead: *"Whether you need a full-scale IT partner to define the roadmap or a vendor for particular tasks, we got you"*.
- Tag pill **"Complex solution"** (193×43) + 26 px statement: *"Instead of a request which sounds like "I need a website", we embrace – "I want to market my product to get first organic users", where we can suggest what to do, and execute the approved plan from A to Z."* A thin vertical line connects it to the cards.
- **6 cards, 2 columns, staggered (masonry)** — `.service-card`: width **498 px**, bg `#101010`, `1px solid #262626`, radius 27 px, padding-top 65–72 px, centered title (46 px) + gray description (16 px / 24), visual at the bottom. Left column starts at x 205, right at x 737 (≈ 34 px gap), right column offset lower than left.
  | Card | Visual |
  |---|---|
  | Brand Strategy | circular ring Lottie `BrandStrategy ver2 6.json` (398×577) |
  | Brand Visual | grid of 118×118 rounded icon tiles, ~4 columns wide (`brand-line-*.svg`, `Group 4273204xx.webp`), one orange tile, one green tile |
  | Platforms | Lottie `Platform.json` (498×520) — calendar / chart widgets |
  | Website | Lottie `Webst.json` (498×542) — landing-page mockup |
  | Mobile Apps | **video** `taxi-app-main-v2_XdXjXRKv.mp4` (1600×1200, 5.2 s, `object-fit: contain`, rendered 498×407) in a phone frame |
  | Development | Lottie `Developmnt22.json` (398×630) — Webflow / React / JS / WordPress / API icons orbiting |
- **Hover:** spotlight gradient follows the pointer inside the card (CSS vars `--mouse-x/--mouse-y` set by JS); hovering the group dims siblings via `#cards:hover > .service-card::after`.

### 5.5 Clients & case list — y ≈ 9774, h 1974, **bg `#ffffff`**, pad-top 163
- **H3** `.brands-heading` (32 px, `#080808`, centered, 590 px): *"Our design thinking is recognised by enterprises we cooperated with"*.
- **Logo grid** (`.big-brands-wrap` 1116 px; top grid 1035×339) of 5 white cards, `.big-brand-card`: **`1px solid #cbd5e1`, radius 24.5 px (1.7rem)**, uneven widths (e.g. 203×170), in two rows: McDonald's · Toyota (wide) / Red Bull · Dolby Digital · IBM (`brand-1…5.svg`, 331×333 / 405×337 / 608×337). (On mobile the card radius drops to 1rem and cards stack one per row.)
- **Statement** (centered, 32 px, `#080808`): *"We think about the big picture and focus primarily on your product's funding & business success. We research deeply, validate thoroughly, and launch confidently."*
- **Case list** — 6 items in 2 rows × 3, each 399×355 (radius 16, padding `31 16 22 20`): name (32 px) · short rule · description (16 px / 23, `#737373`) · **"Case study ↗"** secondary button (145×40, 16 px text, circular arrow `arrow-btn.svg` 24×24). Items: **Brainforest, Fitonist, Cybervergent, Nopan, Financeable, Stable0x**. **Hover (≥767 px):** `transition: all .5s`, background → `#f5f5f5`, and a `.client-logo-hover` image (`client-logo.svg`, 12.92×3.18 rem, absolutely positioned top-right, `inset: -1.67rem 2rem auto auto`) fades in and scales `.85 → 1`. On mobile the items lose padding/radius and the hover is disabled.

### 5.6 Testimonials — y ≈ 11748, h 1090, bg `#fff`, pad `86 / 0 / 192`
- Small label **"70+ reviews"**; H2 **"Clients speak out about us on [Clutch logo]"** (64 px, `#080808`, centered).
  **Scroll animation (exact):** when the heading block crosses ⅕ of the viewport while scrolling **down**, "about us on" collapses (width `19.5rem → 0`, opacity 0, .5 s), the first line shrinks (`height 4vw → 0`, `scale .4`, .7 s), the small Clutch icon fades, and the full Clutch logo grows (`width 3.875vw → 16.6vw`). Scrolling **up** restores it.
- **Swiper slider** (speed **2100**, loop, mousewheel + keyboard + touch, 1 slide on mobile, **2.25 slides ≥ 768px**, gap 14 / 10): cards 602×404, bg `#f5f5f5`, radius 24, content: name (19 px) + role (16 px `#737373`) · **5.0** (112 px, ls −11 px) + gold stars (`stars.svg` 105×17) · quote (22 px). **Hover:** card turns `#080808` with white text (0.7 s bg / 0.3 s color).
  People: Magnus Sigurbjornsson (COO), Perry Skoutelas, Andrew Gross (CEO & Co-Founders), Artem Khardin, Jonathan Hughes, Angel Marinov (CEOs).
- Link **"View more on Clutch ↗"**.

### 5.7 Awards — y ≈ 12838, h 1311, bg `#080808`, pad `192 / 0 / 74` (decorative background SVG `Rectangle 34624960.svg`, 1584×1311, class `blur-wrap`, behind the list)
- H2 **"Awards for digital innovation"** (64 px, white, 792 px wide, char-fade).
- **7 rows** (1368×104, radius 12.6, 4-column grid): *platform · project · distinction · date* —
  Awwwards/Fitonist/Site of the Day/Aug 25 2024 · Awwwards/FinanceAble/Honorable Mention/Mar 06 2024 · TheFWA/Deed Delivery/FWA of the Day/Dec 30 2023 · CssDA/EventBeds/Website of the Day/Dec 29 2023 · Awwwards/Mota/Honorable Mention/Nov 30 2023 · CssDA/Dstafin/Website of the Day/Aug 18 2023 · CssDA/KMBCH/Website of the Day/Feb 25 2023.
  Platform 32 px white; project/date 18 px `#737373`; distinction 18 px white.
- **Hover (≥767 px):** `.awards-bg` grows `height 0 → 100 %` (.5 s) as a dark card, the 82×116 certificate thumbnail (`.awards-img`) goes `opacity 0, scale .7 → 1, 1, .6 s`, text colors transition .5 s, and the click sound plays.

### 5.8 Blog — "Our News" — y ≈ 14078, h 1370, bg `#080808`, pad `230 / 158`
- H2 **"Our News"** (64 px, centered).
- 3 cards: one large featured (572×600 `image.png` area) + two stacked/side cards; title 24 px white, no border; decorative PNG sprites (`Vector*.png`, ~90–150 px) around. Titles: *From Confusing UX to Market Traction: Redesigning a Complex B2B SaaS* · *How to Make Your B2B SaaS Brand Visually Recognizable* · *Crypto product design in the AI era: How to build trust before users connect a wallet*.- **"View more"** round-arrow button centered below.

### 5.9 FAQ — y ≈ 15376, h 1717, pad `230 / 0 / 94`
- H3 **"Questions and Answers"** (56 px / 56, white, centered).
- `.faq-wrap` 1296×1261 containing **one centered column** `.faq-group-row` (**1028 px wide**, x 206 → 1234) of **11 Webflow dropdown accordions** (`.faq-dropdown.dark`), each row **110 px tall** (114 px pitch). Row: question 24 px white at left, **+** icon (16×16, `.plus-faq`, x 1189) at right, divider line between rows; open state reveals the answer (14.4 px `#737373`, links in `#8a5cff`). Full Q&A copy is in `code/page-text.txt`.

### 5.10 CTA — y ≈ 17021, h 939
- `.cta-card-wrapper` **1332×700**, radius 27 px, subtle diagonal-glow bg (`Group.svg`, 1329×697).
- H2 **"Innovate with us"** (112 px / 108.7, ls −2 px, white, 477 px wide), text *"Our creative solutions have helped clients raise $100+ mln and expand their reach."* (16 px `#737373`), buttons **Write us** (orange `#fe4a23`) + **Book a call** (dark gray `#404040`), both ≈ 200×93, 21.6 px.
- Right side: dashboard illustration (`dashboard-cta.svg`, 562×610): "Visit statistics" chart, "Rate +58 %", "ROI 312 %", "$ 264,2K", "56K".

### 5.11 Footer — y ≈ 18594, h 444, bg `#080808`, pad `86 / 0 / 29`
- 3 link columns (14 px; heading white, links `#9c9c9c`): **Cases** (Fitonist, Brainforest, Cybervergent, Nopan, Ramos) · **Services** (Complex solution, Branding, Design, Development) · **About us** (Numbers, Mission, Values, Clients). Links have a duplicated `.hover` layer absolutely positioned 18 px below (text-roll hover).
- Right: **hello@outcrowd.io** (46 px, white, 414×55) with an underline that scales in from the left on hover (`scaleX 0 → 1`, `cubic-bezier(.215,.61,.355,1)`, .5 s); below it 5 social tiles (60×60, radius 18): Dribbble · Behance · Instagram · X · LinkedIn (`transform .4s ease-out` hover).
- Divider + **"Copyright © 2025 Outcrowd Inc. All rights reserved."** (16.2 px `#a3a3a3`).

---

## 6. Interaction & animation catalogue (with the parameters that matter)

| # | Effect | Trigger | Parameters |
|---|---|---|---|
| 1 | Smooth scrolling | always | Lenis `lerp .09`, `wheelMultiplier .7`; reset to top on load (>767 px) |
| 2 | Heading char-reveal (`[animate]`, `[animate-2]`) | scroll (≥767 px) | SplitType `lines,words,chars`; GSAP `from{opacity:0}` `duration 2`, `ease power2.out`, `stagger .05`, ScrollTrigger `start "top 90%" end "bottom 20%" scrub:true` |
| 2b | Same on mobile (≤766 px) | IntersectionObserver `threshold .1` | `duration .25`, `ease power2.inOut`, `stagger .03` |
| 3 | Showreel grows full-bleed | scroll over hero | see §5.1 (48 % → 100 % between 20 % and 33 % of hero height) |
| 4 | Stages text sweep + step rotation | scroll over `.height-cases` | see §5.3 |
| 5 | Clutch heading morph | scroll down/up past ⅕ viewport | see §5.6 |
| 6 | Service-card spotlight | mousemove | CSS vars `--mouse-x/y`; opacity .5 s |
| 7 | Testimonials Swiper | drag / wheel / keys | speed 2100, loop, 2.25 slides ≥768 |
| 8 | Testimonial hover invert | hover | bg `#F5F5F5 → #080808`, text `#080808 → #fff` |
| 9 | Awards row hover | hover | bg height 0→100 %, image scale .7→1, color swap, click sound |
| 10 | Case-list item hover | hover (≥767) | bg `#f5f5f5` (`all .5s`); `.client-logo-hover` `opacity 0→1`, `scale .85→1`, .5 s |
| 11 | Footer email underline | hover | scaleX .5 s |
| 12 | Nav theme swap | scroll over white sections | pill bg + logo cross-fade .3 s |
| 13 | Hero parallax widgets | pointer/scroll | Webflow interactions on `.hero-paralax` (timelines **not** recoverable from static files — rebuild with GSAP; widget artwork is in `svg/` and `lottie/`) |
| 14 | Lottie playback | various | 14 instances: 8 autoplay, 6 manual; 9 loop, 5 once (`data-autoplay`, `data-loop`) |
| 15 | Page transition | internal link click | `#page-transition` slides over (`bottom` .9 s ease), `#404040` |

All inline-script logic is verbatim in `code/inline-scripts.js` (983 lines) and CSS in `code/inline-styles.css`.

---

## 7. Responsive behavior

| Breakpoint | Behavior |
|---|---|
| ≥1920 | root `.8vw`; showreel start width 60 % |
| 992–1919 | root `1vw` — layout scales linearly with width (the design is effectively a 1440 canvas) |
| 768–991 | same desktop layout, root `1vw` (text gets very small — see §3.1) |
| ≤767 | root 16 px; single column; hamburger nav; H1 42 px; stats 72 px; service cards stacked full-width; client logo cards one per row; testimonials 1 slide; char-reveal uses IntersectionObserver; hover-only effects disabled (`min-width:767`); floating "Book a call" remains |
| ≤479 | extra tweaks (hero heading becomes `flex-flow: column`, etc.) |

Webflow media queries in the CSS: `max-width: 991 / 767 / 479`, `min-width: 768 / 1280 / 1440 / 1920`.
Screens: `reference-screenshots/d1440_*`, `m390_*`, `t768_*`, and contact sheets `sheet_d_00…05.png`, `sheet_m_00…03.png`.

---

## 8. Asset notes for the rebuild

- **Heaviest files:** `showreel-home.mp4` 4.8 MB · SVGs `Podcorn_2.svg` 3.5 MB, `display_one.svg` 3.4 MB, `Img_2.svg` 3.2 MB (embedded raster inside SVG — these three belong to project pages, not the homepage) · `Developmnt22.json` Lottie 1.5 MB · `Planet_9.jpg` 1.4 MB. Compress/convert before shipping.
- **Responsive images:** Webflow generated `-p-500/-800/-1080/-1600/-2000/-2600` variants (35 files in `images/_responsive/`). Use `srcset` with them, or regenerate.
- **Lottie:** 13 unique files (the dark logo is used twice). Play with `lottie-web`; the `data-src` → file mapping is in `ASSET_INDEX.md`.
- **Video:** both are H.264 MP4; the original uses `autoplay muted loop playsinline` and Webflow's `object-fit` (`cover` for showreel, `contain` for the phone).
- **SVG:** all hero widgets, brand lines, client logos and CTA/dashboard illustrations are real vector files (no PNG fallbacks needed).

---

## 9. Things to decide / watch out for before building

1. **Font license.** *ITC Avant Garde Gothic Std* is a commercial Monotype/ITC typeface. The files in `fonts/` are for local reference and prototyping; to ship you need your own license. Closest free alternative: **TeX Gyre Adventor** (an open Avant Garde Gothic clone). Metrics will differ slightly from the original's Medium cut.
2. **Third-party and original artwork.** Client logos (McDonald's, Toyota, Red Bull, Dolby, IBM), project screenshots, awards badges, the Outcrowd logo/Lotties and illustration set belong to Outcrowd and its clients. Treat them as placeholders and swap in Beyondlogik's own brand, clients and work (and rewrite the copy) before launch. All copy is in `code/page-text.txt` as a structural reference.
3. **Copy the `rem` system, not pixel values.** Rebuilding with `html { font-size: 1vw }` and the rem numbers above reproduces the original proportions at every desktop width.
4. **Hero parallax & pinned stages** are the hardest parts: they run on Webflow's interaction engine whose timelines weren't recoverable from the static files. The inline GSAP/scroll scripts we *did* recover cover the showreel, stages text, Clutch heading and char-reveal exactly; the rest I'd recreate with GSAP ScrollTrigger (pinned `3600 px` section, parallax on `.hero-paralax set-1…7`).
5. **Hover states** are documented from the CSS/inline scripts; I did not screenshot each one.
6. The original has small bugs you may not want to copy: broken Lucky Orange script URL (curly quotes → 404), typo "View detais", "it's core", and the 768–991 px tiny-text issue.
7. **Not covered:** the 8 sub-pages, the blog article templates, the contact form, and the Calendly popup UI (loaded from `assets.calendly.com`).

---

## 10. Suggested next steps
1. Confirm the target: homepage only, or all pages? (I can run the same scrape on `/services`, `/cases`, `/about-us`, `/contact-us`, `/blog`, and the three service pages.)
2. Pick the font plan (license vs. TeX Gyre Adventor / another geometric sans).
3. Scaffold the project (HTML/CSS or React/Next + GSAP + Lenis + Swiper + lottie-web) using §3 tokens and §5 specs, wiring the folders above.
4. Build in this order: tokens + fluid rem → nav/floating CTA → hero → stats → services → clients/testimonials → awards/blog/FAQ/CTA/footer → animations → responsive pass → compare against `reference-screenshots/`.
