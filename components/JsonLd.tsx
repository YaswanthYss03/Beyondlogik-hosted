// Structured data for search engines (schema.org JSON-LD). SiteJsonLd: who Beyondlogik is and its website, on every page.
import { ldJson, organizationLd, websiteLd } from '@/lib/seo';

export default function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: ldJson(data) }} />;
}

export function SiteJsonLd() {
  return <><JsonLd data={organizationLd()} /><JsonLd data={websiteLd()} /></>;
}
