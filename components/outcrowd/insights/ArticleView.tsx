/**
 * One insight in the outcrowd.io article layout (classes from the original /blog/post page). Pure markup: used by the
 * article page (server) and by the admin editor's live preview (browser), so it imports nothing server-only.
 */
import type { ReactNode } from 'react';
import { cld, type Heading } from '@/lib/markdown';
import { formatDate, topicKey, type Author, type InsightCard } from '@/lib/insights-shared';

export interface ArticleData {
  slug: string; title: string; subtitle: string; date: string; topic: string; tags: string[]; cover: string; coverAlt: string; credit?: string;
  minutes: number; author: Author;
}

export default function ArticleView({ post, html, headings, showToc, banner, engage, related }: {
  post: ArticleData; html: string; headings: Heading[]; showToc: boolean; banner?: ReactNode; engage?: ReactNode; related?: InsightCard[];
}) {
  return (
    <main className="main">
      {banner}
      <section className="section blog-article-hero">
        <div className="container">
          {/* back to the list (the topic chip below opens the list filtered to this topic) */}
          <nav className="bl-art-crumbs" aria-label="Breadcrumb">
            <a href="/insights" className="bl-art-back"><span aria-hidden="true">←</span> All insights</a>
          </nav>
          <a href={`/insights?topic=${topicKey(post.topic)}`} className="bl-art-topic" title={`More ${post.topic} insights`}>{post.topic}</a>
          <h1 className="blog-article-heading">{post.title}</h1>
          {post.subtitle && <div className="blog-article-subheading">{post.subtitle}</div>}
          <div className="bl-art-meta">
            {post.author.avatar && <img src={cld(post.author.avatar, 96)} alt="" width={36} height={36} className="bl-art-avatar" />}
            <span className="bl-art-by">{post.author.name}{post.author.role ? <span>{post.author.role}</span> : null}</span>
            <span className="bl-dot" aria-hidden="true" />
            <time dateTime={post.date}>{formatDate(post.date)}</time>
            <span className="bl-dot" aria-hidden="true" />
            <span>{post.minutes} min read</span>
          </div>
          {post.cover && (
            <figure className="bl-art-cover">
              <img src={cld(post.cover, 2000)} alt={post.coverAlt} className="article-main-img" fetchPriority="high" />
              {post.credit && <figcaption>{post.credit}</figcaption>}
            </figure>
          )}
          {showToc && headings.length > 1 && (
            <nav className="bl-toc" aria-label="In this insight">
              <p className="bl-toc-title">In this insight</p>
              <ol>{headings.map((h) => <li key={h.id}><a href={`#${h.id}`}>{h.text}</a></li>)}</ol>
            </nav>
          )}
          <div className="rich-blog-new w-richtext" dangerouslySetInnerHTML={{ __html: html }} />
          {post.tags.length > 0 && (
            <div className="bl-art-tags">
              {post.tags.map((t) => <a key={t} href={`/insights?tag=${encodeURIComponent(t)}`} className="bl-tag">#{t}</a>)}
            </div>
          )}
          {post.author.bio && (
            <div className="bl-art-author">
              {post.author.avatar && <img src={cld(post.author.avatar, 128)} alt="" width={56} height={56} />}
              <div><p className="bl-art-author-name">{post.author.name}</p><p>{post.author.bio}</p></div>
            </div>
          )}
          {engage}
        </div>
      </section>
      {related && related.length > 0 && (
        <section className="section bl-related">
          <div className="container">
            <div className="bl-related-head">
              <h2 className="bl-related-title">Keep reading</h2>
              <a href="/insights" className="bl-related-all">See all insights <span aria-hidden="true">→</span></a>
            </div>
            <div className="bl-related-grid">
              {related.map((p) => (
                <a key={p.slug} href={`/insights/${p.slug}`} className="blog-item w-inline-block">
                  <img src={cld(p.cover, 800)} loading="lazy" alt={p.coverAlt} className="blog-item-img" />
                  <div className="article-card-info">
                    <div className="category-author">
                      <div className="b2 grey opacity-40">{formatDate(p.date)}</div>
                      <div className="b2 grey opacity-40">|</div>
                      <div className="b2 grey opacity-40">{p.topic}</div>
                    </div>
                    <h3 className="blog-name">{p.title}</h3>
                  </div>
                </a>
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
