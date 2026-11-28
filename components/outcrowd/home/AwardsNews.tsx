/* eslint-disable */
// /
// Generated from the original outcrowd.io markup (tools/outcrowd-replica/generate.mjs): classes, data-w-id anchors used by the
// Webflow interaction engine and initial inline styles are kept exactly.
import fs from 'fs';
import path from 'path';
import { getPosts } from '@/lib/insights';

/** the three newest Insights posts whose cover image exists (content/insights/*.md) */
const news = getPosts().filter((p) => fs.existsSync(path.join(process.cwd(), 'public', p.cover))).slice(0, 3);

export default function AwardsNews() {
  return (
    <>
    <div className="bg-style">
      <section section-color="black" data-w-id="e8b85403-f394-d269-3ea7-1668de36b09d" className="section is-blog">
        <div className="container is-big">
          <div className="header-block">
            <div className="section-heading">
              <h2 className="heading-2 text-align-center max-w-55 text-color-white">Insights</h2>
              <div className="shadow vertical hide" />
            </div>
            <div className="custom-cursor-2" />
            <div className="collection-news-wrap">
              <div className="collection-list-wrapper-2 w-dyn-list">
                <div role="list" className="w-dyn-items">
                  <div role="listitem" className="w-dyn-item">
                    <a transition-link="" href={`/blog/${news[0].slug}`} className="blog-feature-link w-inline-block">
                      <div className="featured-img-wrap">
                        <img src={news[0].cover} loading="lazy" alt={news[0].coverAlt} className="feature-img" />
                        <img src="/img/leaf-blue.png" loading="lazy" alt="" className="vect-comp set-1" />
                        <img src="/img/leaf-orange.png" loading="lazy" alt="" className="vect-comp set-2" />
                        <img src="/img/leaf-yellow.png" loading="lazy" alt="" className="vect-comp2 set-3" />
                        <img src="/img/leaf-white.png" loading="lazy" alt="" className="vect-comp2 set-4" />
                      </div>
                      <div className="news-info">
                        <div className="haeding-blog">{news[0].title}</div>
                        <div className="desc-blog w-dyn-bind-empty" />
                      </div>
                    </a>
                  </div>
                </div>
              </div>
              <div className="collection-list-wrapper w-dyn-list">
                <div role="list" className="blog-home w-dyn-items">
                  <div role="listitem" className="w-dyn-item">
                    <a transition-link="" href={`/blog/${news[1].slug}`} className="blog-feature-link w-inline-block">
                      <img src={news[1].cover} loading="lazy" alt={news[1].coverAlt} className="blog-news-home-img" />
                      <div className="news-info max-w-22-7">
                        <div className="haeding-blog">{news[1].title}</div>
                        <div className="desc-blog w-dyn-bind-empty" />
                      </div>
                    </a>
                  </div>
                  <div role="listitem" className="w-dyn-item">
                    <a transition-link="" href={`/blog/${news[2].slug}`} className="blog-feature-link w-inline-block">
                      <img src={news[2].cover} loading="lazy" alt={news[2].coverAlt} className="blog-news-home-img" />
                      <div className="news-info max-w-22-7">
                        <div className="haeding-blog">{news[2].title}</div>
                        <div className="desc-blog w-dyn-bind-empty" />
                      </div>
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <a href="/blog" className="btn-secondary news w-inline-block">
            <div className="btn-text-wrap">
              <div className="btn-text-secondary first-txt">All insights</div>
              <div className="btn-text-secondary second-txt">All insights</div>
            </div>
            <div className="btn-icon-wrap">
              <img src="/outcrowd/svg/66b36eb2_arrow-white.svg" loading="lazy" alt="" className="icon-btn-secondary first-icon" />
              <img src="/outcrowd/svg/66b36eb2_arrow-white.svg" loading="lazy" alt="" className="icon-btn-secondary second-icon" />
            </div>
          </a>
        </div>
      </section>
    </div>
    </>
  );
}
