/* eslint-disable */
// /blog — the outcrowd.io blog layout (same classes and data-w-id anchors), listing Beyondlogik's Insights articles.
import { blogPosts, TOPICS, formatDate, topicKey } from './posts';
import ViewMore from './ViewMore';

/** "More articles" shown at first, and added per "View more" click */
const MORE_PAGE = 9;

export default function Main({ topic }: { topic?: string }) {
  const all = blogPosts();
  const posts = topic ? all.filter((p) => topicKey(p.topic) === topic) : all;
  const [featured, ...rest] = posts;
  const cards = rest.slice(0, 2);
  const more = rest.slice(2);
  return (
    <>
    <div className="main">
      <section section-color="white" data-w-id="a7cd9684-7712-b1ab-07ca-88ee417690b6" className="section hero-cases-blog">
        <div className="container is-big blog">
          <div className="hero-blog-heading">
            <h1 className="heading-blog">Beyondlogik Blog</h1>
          </div>
          <div data-w-id="634e812b-d92b-abf3-e2d3-ecdb18e36d0d" className="category-list">
            <a href="/blog" aria-current={topic ? undefined : 'page'} className={`category-link w-inline-block${topic ? '' : ' w--current'}`}>
              <div className="category-name">All</div>
            </a>
            <div className="w-dyn-list">
              <div role="list" className="category-links-wrap w-dyn-items">
                {TOPICS.map((t) => (
                  <div role="listitem" className="w-dyn-item" key={t}>
                    <a href={`/blog?topic=${topicKey(t)}`} aria-current={topic === topicKey(t) ? 'page' : undefined} className={`category-link w-inline-block${topic === topicKey(t) ? ' w--current' : ''}`}>
                      <div className="category-name">{t}</div>
                    </a>
                  </div>
                ))}
              </div>
            </div>
          </div>
          {featured && (
            <div className="new-blog-article">
              <div className="new-article-collection-wrap w-dyn-list">
                <div role="list" className="new-article-collection-list w-dyn-items">
                  {cards.map((p) => (
                    <div role="listitem" className="collection-item-card w-dyn-item" key={p.slug}>
                      <a href={`/blog/${p.slug}`} className="collection-item-link w-inline-block">
                        <div className="article-new-text-block">
                          <div className="date-category">
                            <div className="date-category-text">{formatDate(p.date)}</div>
                            <div className="date-category-text divider">•</div>
                            <div className="date-category-text">{p.topic}</div>
                          </div>
                          <div className="new-article-name">{p.title}</div>
                          <div className="article-new-sum text-style-2lines">{p.subtitle}</div>
                        </div>
                        <img src={p.cover} loading="lazy" alt={p.coverAlt} className="article-new-img" />
                      </a>
                    </div>
                  ))}
                </div>
              </div>
              <div className="featured-article-collection-wrap w-dyn-list">
                <div role="list" className="featured-article-collection-list w-dyn-items">
                  <div role="listitem" className="featured-article-collection-item w-dyn-item">
                    <a href={`/blog/${featured.slug}`} className="featured-article-collection-item-link w-inline-block">
                      <div className="text-info-futered">
                        <div className="date-category">
                          <div className="date-category-text black">{formatDate(featured.date)}</div>
                          <div className="date-category-text divider">{" • "}</div>
                          <div className="date-category-text black">{featured.topic}</div>
                        </div>
                        <div className="featured-article-name black">{featured.title}</div>
                        <div className="article-sum black">{featured.subtitle}</div>
                      </div>
                      <img src={featured.cover} loading="lazy" alt={featured.coverAlt} className="futured-img blog-s" />
                    </a>
                  </div>
                </div>
              </div>
            </div>
          )}
          {more.length > 0 && (
            <div className="blog-collection">
              <h3 className="more-art">More articles</h3>
              <div className="w-dyn-list">
                <div role="list" className="collection-list-2 w-dyn-items">
                  {more.map((p, i) => (
                    <div role="listitem" className={`collection-item w-dyn-item${i >= MORE_PAGE ? ' bl-more-hidden' : ''}`} data-bl-more={i} key={p.slug}>
                      <a href={`/blog/${p.slug}`} className="blog-item w-inline-block">
                        <img src={p.cover} loading="lazy" alt={p.coverAlt} className="blog-item-img" />
                        <div className="article-card-info">
                          <div className="category-author">
                            <div>
                              <div className="b2 grey opacity-40">{formatDate(p.date)}</div>
                            </div>
                            <div className="b2 grey opacity-40">|</div>
                            <div className="b2 grey opacity-40">{p.topic}</div>
                          </div>
                          <h2 className="blog-name">{p.title}</h2>
                          <div className="short-desc">
                            <div className="b2 grey opacity-40 _2 text-style-2lines">{p.subtitle}</div>
                          </div>
                        </div>
                      </a>
                    </div>
                  ))}
                </div>
                <ViewMore total={more.length} page={MORE_PAGE} key={topic || 'all'} />
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
    </>
  );
}
