// /insights — Beyondlogik Insights (from MongoDB; see lib/server/insights.ts). Filters live in the URL:
// ?q=&topic=&tag=&year=&length=short|medium|long&sort=new|old|popular|discussed|az
import OutcrowdRuntime from '@/components/outcrowd/Runtime';
import HeadStyles from '@/components/outcrowd/HeadStyles';
import { pageMetadata } from '@/components/outcrowd/metadata';
import { data } from '@/components/outcrowd/blog/data';
import GlobalStyles from '@/components/outcrowd/shared/GlobalStyles';
import SiteNav from '@/components/outcrowd/shared/SiteNav';
import Cta from '@/components/outcrowd/shared/Cta';
import Footer from '@/components/outcrowd/shared/Footer';
import Cookies from '@/components/outcrowd/shared/Cookies';
import InsightsList from '@/components/outcrowd/insights/InsightsList';
import { featuredInsight, insightFacets, listInsights } from '@/lib/server/insights';
import { LENGTHS, SORTS, type InsightFilters } from '@/lib/insights-shared';
import { PageLd } from '@/components/JsonLd';
import { abs, ORG_ID } from '@/lib/seo';

export const dynamic = 'force-dynamic';
export const metadata = pageMetadata({
  ...data.meta,
  path: '/insights',
  title: 'Insights — Beyondlogik',
  description: 'Beyondlogik Insights: notes on AI, security, the web and the technology shaping how people learn, build and work.',
});

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined, max = 100) => (Array.isArray(v) ? v[0] : v)?.trim().slice(0, max) || undefined;

function filters(sp: SP): InsightFilters {
  const length = one(sp.length), sort = one(sp.sort), year = one(sp.year);
  return {
    q: one(sp.q), topic: one(sp.topic, 60), tag: one(sp.tag, 40),
    year: year && /^\d{4}$/.test(year) ? year : undefined,
    length: LENGTHS.some((l) => l.key === length) ? (length as InsightFilters['length']) : undefined,
    sort: SORTS.some((s) => s.key === sort) ? (sort as InsightFilters['sort']) : undefined,
  };
}

export default async function Page({ searchParams }: { searchParams: Promise<SP> }) {
  const f = filters(await searchParams);
  const [list, featured, facets] = await Promise.all([listInsights({ ...f, page: 10 }), featuredInsight(), insightFacets()]);
  return (
    <>
      <HeadStyles styles={data.headStyles} />
      <PageLd meta={metadata} path="/insights" type="CollectionPage" extra={{ about: { '@id': abs('/insights') + '#blog' }, mainEntity: { '@type': 'Blog', '@id': abs('/insights') + '#blog', name: 'Beyondlogik Insights', url: abs('/insights'), publisher: { '@id': ORG_ID }, inLanguage: 'en-IN' } }} />
      <div className="page-wrapper">
        <GlobalStyles />
        <SiteNav />
        <InsightsList f={f} items={list.items} total={list.total} featured={featured} facets={facets} />
        <Cta />
        <Footer />
        <Cookies />
      </div>
      <OutcrowdRuntime {...data.runtime} />
    </>
  );
}
