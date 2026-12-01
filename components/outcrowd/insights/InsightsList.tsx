/* eslint-disable */
// /insights — the outcrowd.io blog layout (same classes and data-w-id anchors), listing Beyondlogik Insights from the
// database. No filters: the highlighted (blue) insight chosen in the admin, two newest beside it, then "More articles".
// With filters or a search: a results grid. Topic pills, search, sort and the Filters menu all change the URL.
import { cld } from '@/lib/markdown';
import { LENGTHS, SORTS, formatDate, topicKey, type InsightCard, type InsightFilters } from '@/lib/insights-shared';
import ViewMore from '@/components/outcrowd/blog/ViewMore';
import FilterMenu from './FilterMenu';

const MORE_PAGE = 9;
type Facets = Parameters<typeof FilterMenu>[0]['facets'];

const qs = (f: InsightFilters, patch: Partial<Record<keyof InsightFilters, string | undefined>>) => {
  const p = new URLSearchParams();
  const all = { ...f, page: undefined, ...patch } as Record<string, unknown>;
  for (const [k, v] of Object.entries(all)) if (v && !(k === 'sort' && v === 'new')) p.set(k, String(v));
  const s = p.toString();
  return s ? `/insights?${s}` : '/insights';
};

function Card({ p, i, hidden }: { p: InsightCard; i: number; hidden: boolean }) {
  return (
    <div role="listitem" className={`collection-item w-dyn-item${hidden ? ' bl-more-hidden' : ''}`} data-bl-more={i}>
      <a href={`/insights/${p.slug}`} className="blog-item w-inline-block">
        <img src={cld(p.cover, 800)} loading="lazy" alt={p.coverAlt} className="blog-item-img" />
        <div className="article-card-info">
          <div className="category-author">
            <div><div className="b2 grey opacity-40">{formatDate(p.date)}</div></div>
            <div className="b2 grey opacity-40">|</div>
            <div className="b2 grey opacity-40">{p.topic}</div>
            <div className="b2 grey opacity-40">|</div>
            <div className="b2 grey opacity-40">{p.minutes} min</div>
          </div>
          <h2 className="blog-name">{p.title}</h2>
          <div className="short-desc"><div className="b2 grey opacity-40 _2 text-style-2lines">{p.subtitle}</div></div>
          {(p.stats.reactions > 0 || p.stats.comments > 0) && (
            <div className="bl-card-stats">
              {p.stats.reactions > 0 && <span>{p.stats.reactions} reaction{p.stats.reactions > 1 ? 's' : ''}</span>}
              {p.stats.comments > 0 && <span>{p.stats.comments} comment{p.stats.comments > 1 ? 's' : ''}</span>}
            </div>
          )}
        </div>
      </a>
    </div>
  );
}

export default function InsightsList({ f, items, total, featured, facets }: { f: InsightFilters; items: InsightCard[]; total: number; featured: InsightCard | null; facets: Facets }) {
  const filtered = !!(f.q || f.topic || f.tag || f.year || f.length || (f.sort && f.sort !== 'new'));
  const others = featured ? items.filter((p) => p.slug !== featured.slug) : items;
  const cards = filtered ? [] : others.slice(0, 2);
  const more = filtered ? items : others.slice(2);
  const topicName = facets.topics.find((t) => t.key === f.topic)?.name;
  const chips: [string, string][] = [];
  if (f.q) chips.push([`“${f.q}”`, qs(f, { q: undefined })]);
  if (topicName) chips.push([topicName, qs(f, { topic: undefined })]);
  if (f.tag) chips.push([`#${f.tag}`, qs(f, { tag: undefined })]);
  if (f.year) chips.push([f.year, qs(f, { year: undefined })]);
  if (f.length) chips.push([LENGTHS.find((l) => l.key === f.length)!.label, qs(f, { length: undefined })]);
  if (f.sort && f.sort !== 'new') chips.push([SORTS.find((s) => s.key === f.sort)!.label, qs(f, { sort: undefined })]);
  return (
    <>
    <div className="main">
      <section section-color="white" data-w-id="a7cd9684-7712-b1ab-07ca-88ee417690b6" className="section hero-cases-blog">
        <div className="container is-big blog">
          <div className="hero-blog-heading">
            <h1 className="heading-blog">Insights</h1>
          </div>
          <div data-w-id="634e812b-d92b-abf3-e2d3-ecdb18e36d0d" className="category-list">
            <a href={qs(f, { topic: undefined })} aria-current={f.topic ? undefined : 'page'} className={`category-link w-inline-block${f.topic ? '' : ' w--current'}`}>
              <div className="category-name">All</div>
            </a>
            <div className="w-dyn-list">
              <div role="list" className="category-links-wrap w-dyn-items">
                {facets.topics.filter((t) => t.count > 0).map((t) => (
                  <div role="listitem" className="w-dyn-item" key={t.key}>
                    <a href={qs(f, { topic: t.key })} aria-current={f.topic === t.key ? 'page' : undefined} className={`category-link w-inline-block${f.topic === t.key ? ' w--current' : ''}`}>
                      <div className="category-name">{t.name}</div>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
          <FilterMenu f={f} facets={facets} />
          {chips.length > 0 && (
            <div className="bl-active-filters">
              <span className="bl-result-count">{total} insight{total === 1 ? '' : 's'}</span>
              {chips.map(([label, href]) => <a key={label} href={href} className="bl-active-chip" aria-label={`Remove filter ${label}`}>{label}<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7l10 10M17 7L7 17" /></svg></a>)}
              <a href="/insights" className="bl-clear">Clear all</a>
            </div>
          )}
          {!filtered && featured && (
            <div className="new-blog-article">
              <div className="new-article-collection-wrap w-dyn-list">
                <div role="list" className="new-article-collection-list w-dyn-items">
                  {cards.map((p) => (
                    <div role="listitem" className="collection-item-card w-dyn-item" key={p.slug}>
                      <a href={`/insights/${p.slug}`} className="collection-item-link w-inline-block">
                        <div className="article-new-text-block">
                          <div className="date-category">
                            <div className="date-category-text">{formatDate(p.date)}</div>
                            <div className="date-category-text divider">•</div>
                            <div className="date-category-text">{p.topic}</div>
                          </div>
                          <div className="new-article-name">{p.title}</div>
                          <div className="article-new-sum text-style-2lines">{p.subtitle}</div>
                        </div>
                        <img src={cld(p.cover, 600)} loading="lazy" alt={p.coverAlt} className="article-new-img" />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
              <div className="featured-article-collection-wrap w-dyn-list">
                <div role="list" className="featured-article-collection-list w-dyn-items">
                  <div role="listitem" className="featured-article-collection-item w-dyn-item">
                    <a href={`/insights/${featured.slug}`} className="featured-article-collection-item-link w-inline-block">
                      <div className="text-info-futered">
                        <div className="date-category">
                          <div className="date-category-text black">{formatDate(featured.date)}</div>
                          <div className="date-category-text divider">{" • "}</div>
                          <div className="date-category-text black">{featured.topic}</div>
                        </div>
                        <div className="featured-article-name black">{featured.title}</div>
                        <div className="article-sum black">{featured.subtitle}</div>
                      </div>
                      <img src={cld(featured.cover, 1400)} alt={featured.coverAlt} className="futured-img blog-s" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
          {more.length > 0 ? (
            <div className="blog-collection" id="more">
              {!filtered && <h3 className="more-art">More articles</h3>}
              <div className="w-dyn-list">
                <div role="list" className="collection-list-2 w-dyn-items">
                  {more.map((p, i) => <Card key={p.slug} p={p} i={i} hidden={i >= (filtered ? 12 : MORE_PAGE)} />)}
                </div>
                <ViewMore total={more.length} page={filtered ? 12 : MORE_PAGE} key={qs(f, {})} />
              </div>
            </div>
          ) : filtered ? (
            <div className="bl-empty">
              <p className="bl-empty-title">No insights match these filters</p>
              <p>Try fewer filters or a different search.</p>
              <a href="/insights" className="bl-btn">Show all insights</a>
            </div>
          ) : null}
        </div>
      </section>
    </div>
    </>
  );
}
