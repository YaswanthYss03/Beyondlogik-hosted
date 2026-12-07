// Root layout of the admin panel (/admin). Its own <html>, styles and fonts: nothing from the public site's runtime.
import type { Metadata } from 'next';
import './admin.css';

export const metadata: Metadata = {
  title: { default: 'Admin — Beyondlogik', template: '%s — Beyondlogik Admin' },
  robots: { index: false, follow: false },
  icons: { icon: { url: '/img/logo-mark-168.webp', type: 'image/webp' } },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      {/* browser extensions (Grammarly and others) add attributes to <body> before React starts: not a mismatch to report.
          Only these tags' own attributes are ignored; differences inside the page are still reported. */}
      <body className="adm" suppressHydrationWarning>{children}</body>
    </html>
  );
}
