// /robots.txt — everything public may be crawled; the admin, the APIs and the preview pages may not.
import type { MetadataRoute } from 'next';
import { abs, SITE_URL } from '@/lib/seo';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/api/', '/insights-preview', '/studio/prize-preview'] }],
    sitemap: abs('/sitemap.xml'),
    host: SITE_URL,
  };
}
