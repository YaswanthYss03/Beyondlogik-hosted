// Any address that matches no page. A full document of its own, because the site has several root layouts
// (needs experimental.globalNotFound in next.config.mjs). Next adds the 404 status and "noindex" itself.
import type { Metadata } from 'next';
import NotFound from '@/components/NotFound';
import { ICONS } from '@/lib/seo';

export const metadata: Metadata = {
  title: 'Page not found — Beyondlogik',
  description: 'The page you are looking for does not exist.',
  icons: ICONS,
};

export default function GlobalNotFound() {
  return (
    <html lang="en" suppressHydrationWarning>
      <body suppressHydrationWarning>
        <NotFound />
      </body>
    </html>
  );
}
