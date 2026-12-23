# Search and analytics: what is built in, and what to do once the site is live

## Built into the site
- **One address per page.** Every page declares its canonical URL on `https://www.beyondlogik.com`
  (`SITE_URL`, set in `render.yaml`). `beyondlogik.com/...` redirects permanently to `www.beyondlogik.com/...`, and the
  old addresses (`/cases`, `/about`, `/branding-page`, `/blog/...`) redirect permanently to their new pages.
- **`/sitemap.xml`**: every page, every published insight (with its cover image) and every visible contest problem,
  refreshed hourly. **`/robots.txt`** points to it and keeps crawlers out of `/admin`, `/api` and the preview pages.
- **Structured data** (schema.org) on every page: *Organization* (Beyondlogik, also written "BeyondLogik" and "Beyond
  Logik"; logo; Coimbatore and Madurai offices; phone numbers; email; Instagram and LinkedIn; Sirpi with its Instagram
  and YouTube) and *WebSite* (with a search box that searches Insights). Each insight adds *BlogPosting* and a
  *BreadcrumbList*. This is what search engines use for the brand panel and sitelinks.
- **Titles, descriptions and share previews** (Open Graph and Twitter cards) for every page; Sirpi pages share with
  their own image (`public/brand/og-sirpi.png`).
- **Microsoft Clarity**, only for visitors who choose "Allow" in the privacy note (they can change it at
  `/cookie-policy#choice`); never on the admin. The privacy and cookie policies describe it.

## For AI agents (assistants, AI search, in-browser agents)
All read-only, no personal data; built from the same data as the pages.
- **`/llms.txt`**: a summary of Beyondlogik with links to the key pages (Insights included automatically).
- **Markdown versions** of every main page: `/index.md`, `/products.md`, `/insights/<slug>.md` … or any page asked for
  with `Accept: text/markdown`. Pages advertise it with a `Link` header and `<link rel="alternate">`. The Markdown
  points search engines to the HTML page as the one to index. Built in `lib/server/agent.ts`: when a page's text
  changes, update its Markdown there too (products, FAQ and services come from shared data and follow automatically).
- **MCP server** at `/mcp` with six read-only tools (search and read Insights, products, contact details, Sirpi
  problems, any page). Its server card: `/mcp/server-card` and `/.well-known/mcp/server-card.json`; listed in
  `/.well-known/ai-catalog.json`. Tools are defined in `lib/agent-tools.ts`.
- **WebMCP**: the same tools are offered to AI agents inside the visitor's browser (`components/WebMcp.tsx`), and the
  contact form is a tool an agent can fill in; the visitor still presses Submit.
- **`robots.txt` Content-Signal**: `search=yes, ai-input=yes, ai-train=no` (search engines and AI answers may use the
  site; AI model training may not). Change the values in `app/robots.txt/route.ts` if that policy changes.
- **Structured data per page**: FAQ on the home page, the products (SoftwareApplication) on /products, the services
  on /services, AboutPage, ContactPage, the Insights blog. Google's Rich Results Test may say the products are not
  eligible for a rich result (they have no public price or ratings): expected, and harmless.

## After the site is live on Render (in this order)

### 1. Google Search Console (most important)
1. search.google.com/search-console → **Add property** → **Domain** → `beyondlogik.com` → add the TXT record it shows
   at your domain provider. (Or the **URL prefix** property `https://www.beyondlogik.com` → *HTML tag* → copy only the
   `content="…"` code into Render → Environment → `GOOGLE_SITE_VERIFICATION`, redeploy, then press Verify.)
2. **Sitemaps** → add `https://www.beyondlogik.com/sitemap.xml`.
3. **URL inspection** → paste the home page, Products, About us, Contact and Sirpi addresses one by one → **Request indexing**.
4. Check **Pages** after a few days: everything listed should be "Indexed"; fix anything under "Not indexed".

### 2. Bing Webmaster Tools (also feeds DuckDuckGo, Yahoo and AI search)
bing.com/webmasters → **Import from Google Search Console** (quickest), or add the site with the *HTML meta tag* method
→ Render → `BING_SITE_VERIFICATION`. Then submit the same sitemap.

### 3. Google Business Profile: the panel beside search results
business.google.com → create a profile for **Beyondlogik, Coimbatore** and one for **Beyondlogik, Madurai**: the
exact name "Beyondlogik", category (e.g. *Software company*), the shared phone number (+91 9047557661), website
`https://www.beyondlogik.com`, logo, photos, opening hours. Verify by the method Google offers. This is the single
biggest step for people searching the name: it puts Beyondlogik, with map, phone and website, beside the results.

### 4. Make every profile point back to the site
- Instagram (`beyond.logik`) and LinkedIn: website field `https://www.beyondlogik.com`, name written exactly
  "Beyondlogik". Sirpi's Instagram and YouTube: `https://www.beyondlogik.com/sirpi`.
- The team's LinkedIn profiles: list Beyondlogik as the employer (the company page, not plain text).
- Other places worth a listing with a link back: Crunchbase, Clutch or GoodFirms, JustDial, Product Hunt (for a
  product launch), college and partner websites from your industry–academia work, any news coverage.
  Links from real, related sites are what makes search engines trust the name.

### 5. Microsoft Clarity
The project ID is in `render.yaml` (`NEXT_PUBLIC_CLARITY_ID`). In Clarity → **Settings**:
- **Masking**: keep *Balanced* (form fields hidden) or choose *Strict* to hide all page text too.
- **IP blocking**: add your office IP addresses so the team's own visits are not counted.
- Data appears only from visitors who chose "Allow", so expect fewer sessions than total visits.

### 6. Keep it going
- Publish Insights regularly; mention Beyondlogik and your products naturally.
- `/design-page` and `/development-page` still carry the template's original text. Rewrite them in your own words:
  copied text competes with the site it came from.
- Watch Search Console monthly: queries, clicks, and any page errors.

## What to expect
"Beyondlogik" is an unusual name, so once Google has indexed and verified the site, the home page usually becomes the
first result for it within a few weeks, often with sitelinks and, after step 3, the business panel. Nobody can
guarantee a position. Searches for "beyond logic" (with a **c**) are a common phrase and other companies use it, so
ranking first there takes far more time and links.
