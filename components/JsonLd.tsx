// Structured data for search engines and AI agents (schema.org JSON-LD).
// SiteJsonLd: who Beyondlogik is and its website, on every page. PageLd: what one page is, from its own metadata.
import type { Metadata } from 'next';
import { ldJson, organizationLd, SITE_NAME, webPageLd, websiteLd } from '@/lib/seo';

export default function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(data) }} />;
}

export function SiteJsonLd() {
  return <><JsonLd data={organizationLd()} /><JsonLd data={websiteLd()} /></>;
}

/** the page (WebPage, AboutPage, ContactPage, CollectionPage …) named and described as in its metadata, plus any `more` items */
export function PageLd({ meta, path, type, extra, more = [] }: { meta: Metadata; path: string; type?: Parameters<typeof webPageLd>[0]['type']; extra?: Record<string, unknown>; more?: unknown[] }) {
  const name = typeof meta.title === 'string' ? meta.title : SITE_NAME;
  const description = typeof meta.description === 'string' ? meta.description : '';
  return <>{[webPageLd({ type, name, description, path, extra }), ...more].map((d, i) => <JsonLd key={i} data={d} />)}</>;
}
