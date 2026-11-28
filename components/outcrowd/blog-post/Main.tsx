/* eslint-disable */
// /blog/[slug] — the outcrowd.io article layout, filled with a Beyondlogik Insights article
// Generated from the original outcrowd.io markup (tools/outcrowd-replica/generate.mjs): classes, data-w-id anchors used by the
// Webflow interaction engine and initial inline styles are kept exactly.
import { AUTHOR, formatDate } from '@/components/outcrowd/blog/posts';
import type { Post } from '@/lib/insights';

export default function Main({ post }: { post: Post }) {
  return (
    <>
    <main className="main">
      <section className="section blog-article-hero">
        <div className="container">
          <h1 className="blog-article-heading">{post.title}</h1>
          <div className="blog-article-subheading">{post.subtitle}</div>
          <div className="date-author">
            <div className="date-author-article">{AUTHOR.name}</div>
            <div className="date-author-article">{formatDate(post.date)}</div>
            <div className="date-author-article slash">|</div>
          </div>
          <img src={post.cover} loading="lazy" alt={post.coverAlt} className="article-main-img" />
          <div className="rich-blog-new w-richtext" dangerouslySetInnerHTML={{ __html: post.html }} />
          <div className="form-block hhidden">
            <div className="form-heading">Innovate with us</div>
            <div className="form-subheading">Tell us about the problem you would like to see disappear.</div>
            <div className="contact-form-wrapper">
              <form id="contactForm" className="contact-form">
                <div className="inputs-block">
                  <div className="required-input-wrapper">
                    <input type="text" id="nameInput" placeholder="Your Name" name="Name" className="input" />
                    <div input-error="" className="input-error-message">Please fill in this field.</div>
                  </div>
                  <div className="required-input-wrapper">
                    <input type="email" id="emailInput" placeholder="Email" name="Email" className="input" />
                    <div input-error="" className="input-error-message">Please fill in this field.</div>
                  </div>
                  <select id="budgetInput" name="Budget" className="input select">
                    <option value="Not specified">What brings you here?</option>
                    <option value="Product demo">A product demo</option>
                    <option value="Pilot">A pilot</option>
                    <option value="Partnership">A partnership</option>
                    <option value="Other">Something else</option>
                  </select>
                  <textarea id="commentInput" placeholder="Message" name="Comment" className="input text-area" />
                  <div className="turnstile-embed w-embed" dangerouslySetInnerHTML={{ __html: "<div id=\"turnstile-container\"></div>" }} />
                </div>
                <div className="utm-inputs">
                  <input type="hidden" name="utm_source" id="utm_source" className="utm-input" />
                  <input type="hidden" name="utm_medium" id="utm_medium" className="utm-input" />
                  <input type="hidden" name="utm_campaign" id="utm_campaign" className="utm-input" />
                  <input type="hidden" name="utm_term" id="utm_term" className="utm-input" />
                  <input type="hidden" name="utm_content" id="utm_content" className="utm-input" />
                </div>
                <button type="submit" className="submit-form">Submit</button>
              </form>
              <div className="form-js w-embed w-script" dangerouslySetInnerHTML={{ __html: "\n\n<!-- Cloudflare Turnstile -->\n" }} />
            </div>
          </div>
        </div>
      </section>
    </main>
    </>
  );
}
