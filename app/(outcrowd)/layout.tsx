import type { Metadata } from 'next';
import { wModJs } from '@/components/outcrowd/wmod';
import { SiteJsonLd } from '@/components/JsonLd';
import Analytics from '@/components/Analytics';
import WebMcp from '@/components/WebMcp';
import { SITE_URL, SITE_NAME, ICONS, verification } from '@/lib/seo';
import './beyondlogik.css';
import './insights.css';

/**
 * Root layout of the home page and its sub-pages (outcrowd.io design, Beyondlogik brand). It has its own <html>/<body>
 * so the (site) layout (Beyondlogik header, its CSS) doesn't apply here. Per-page parts — <head> styles, title/meta and
 * the page's Webflow id (data-wf-page) — come from each page (components/outcrowd/<page>/data.ts).
 * Beyondlogik additions: logo/name (tools/outcrowd-replica/brand.mjs), translucent top nav (beyondlogik.css).
 */
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  verification,
  formatDetection: { telephone: false },
  icons: ICONS,
};

// the home page's opening animation plays once per tab (components/outcrowd/home/Preloader.tsx)
const introJs = "try{if(location.pathname==='/'){if(sessionStorage.getItem('preloaderClicked')==='true')document.documentElement.classList.add('bl-seen');else sessionStorage.setItem('preloaderClicked','true')}}catch(e){}";

export default function OutcrowdLayout({ children }: { children: React.ReactNode }) {
  return (
    <html data-wf-domain="www.beyondlogik.com" data-wf-site="667a7576e7e7ef3ba89b3f2a" lang="en" suppressHydrationWarning>
      <head>
        {/* the headline font, fetched with the stylesheet: when it arrived late, headings re-wrapped and pushed the page down */}
        <link rel="preload" href="/outcrowd/fonts/667a7576_ITCAvantGardeStd-Md.ttf" as="font" type="font/ttf" crossOrigin="anonymous" />
        <link href="/outcrowd/css/webflow.css" rel="stylesheet" type="text/css" />
        {/* Lora (blog article text): the original loads it from Google Fonts via WebFont.load; self-hosted here */}
        <link href="/outcrowd/css/lora.css" rel="stylesheet" type="text/css" />
        <script dangerouslySetInnerHTML={{ __html: wModJs }} />
        <script dangerouslySetInnerHTML={{ __html: introJs }} />
      </head>
      {/* browser extensions (Grammarly and others) add attributes to <body> before React starts: not a mismatch to report.
          Only these tags' own attributes are ignored; differences inside the page are still reported. */}
      <body suppressHydrationWarning>
        {children}
        <SiteJsonLd />
        <Analytics />
        <WebMcp />
      </body>
    </html>
  );
}
