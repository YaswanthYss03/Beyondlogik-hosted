import type { Metadata } from 'next';
import { SiteJsonLd } from '@/components/JsonLd';
import Analytics from '@/components/Analytics';
import WebMcp from '@/components/WebMcp';
import Cookies from '@/components/outcrowd/shared/Cookies';
import { SITE_URL, SITE_NAME, verification } from '@/lib/seo';
import './webflow.css';
import './inline.css';
import './site.css';
import './light.css';

export const metadata: Metadata = {
  // absolute base for canonical URLs and social-preview images (lib/seo.ts: SITE_URL, default https://www.beyondlogik.com)
  metadataBase: new URL(SITE_URL),
  applicationName: SITE_NAME,
  verification,
  formatDetection: { telephone: false },
  icons: {
    icon: { url: '/img/logo-mark-168.webp', type: 'image/webp' },
    apple: '/img/logo-mark-168.webp',
  },
  title: 'Sirpi — the Beyondlogik studio',
  description: 'Sirpi is the Beyondlogik studio: our own LLM, small tools and the monthly Stupid Problem Prize.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="w-mod-js" suppressHydrationWarning>
      {/* browser extensions (Grammarly and others) add attributes to <body> before React starts: not a mismatch to report.
          Only these tags' own attributes are ignored; differences inside the page are still reported. */}
      <body suppressHydrationWarning>
        {children}
        <SiteJsonLd />
        <Analytics />
        <WebMcp />
        <Cookies />
      </body>
    </html>
  );
}
