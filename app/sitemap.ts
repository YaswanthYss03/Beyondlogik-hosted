// /sitemap.xml — every page search engines should know about: the main pages, every published insight (with its cover
// image), the Sirpi pages and every visible contest problem, and the legal pages. Rebuilt at most once an hour.
import type { MetadataRoute } from 'next';
import { hasDb } from '@/lib/server/db';
import { sitemapInsights } from '@/lib/server/insights';
import { sitemapProblems } from '@/lib/server/sirpi';
import { abs } from '@/lib/seo';

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const page = (path: string, priority: number, changeFrequency: MetadataRoute.Sitemap[number]['changeFrequency'] = 'monthly') => ({ url: abs(path), lastModified: now, changeFrequency, priority });
  const pages: MetadataRoute.Sitemap = [
    page('/', 1, 'weekly'),
    page('/products', 0.9),
    page('/services', 0.8),
    page('/about-us', 0.8),
    page('/contact-us', 0.8),
    page('/insights', 0.8, 'daily'),
    page('/studio', 0.8, 'weekly'),
    page('/studio/problems', 0.6, 'daily'),
    page('/design-page', 0.5),
    page('/development-page', 0.5),
    page('/studio/terms', 0.3, 'yearly'),
    page('/terms', 0.2, 'yearly'),
    page('/privacy-policy', 0.2, 'yearly'),
    page('/cookie-policy', 0.2, 'yearly'),
    page('/accessibility', 0.2, 'yearly'),
  ];
  // the insights work without the database too (they fall back to the Markdown files)
  const insights = await sitemapInsights().catch(() => []);
  const problems = hasDb() ? await sitemapProblems().catch(() => []) : [];
  return [
    ...pages,
    ...insights.map((i) => ({ url: abs(`/insights/${i.slug}`), lastModified: new Date(i.lastModified), changeFrequency: 'monthly' as const, priority: 0.7, ...(i.image ? { images: [abs(i.image)] } : {}) })),
    ...problems.map((p) => ({ url: abs(`/studio/problems/${p.id}`), lastModified: new Date(p.lastModified), changeFrequency: 'weekly' as const, priority: 0.4 })),
  ];
}
