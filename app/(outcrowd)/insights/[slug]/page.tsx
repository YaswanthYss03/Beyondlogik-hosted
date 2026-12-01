// /insights/<slug> — one insight. ?preview=1 lets Insights admins see drafts and scheduled posts (not indexed).
import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import OutcrowdRuntime from '@/components/outcrowd/Runtime';
import HeadStyles from '@/components/outcrowd/HeadStyles';
import { data } from '@/components/outcrowd/blog-post/data';
import SiteNav from '@/components/outcrowd/shared/SiteNav';
import Cta from '@/components/outcrowd/shared/Cta';
import Footer from '@/components/outcrowd/shared/Footer';
import GlobalStyles2 from '@/components/outcrowd/blog-post/GlobalStyles2';
import Cookies from '@/components/outcrowd/shared/Cookies';
import ArticleView from '@/components/outcrowd/insights/ArticleView';
import Engage from '@/components/outcrowd/insights/Engage';
import { getInsight, recordView, relatedInsights } from '@/lib/server/insights';
import { canAdmin, getSession } from '@/lib/server/session';
import { hasDb } from '@/lib/server/db';
import { renderArticle } from '@/lib/markdown';
import JsonLd from '@/components/JsonLd';
import { articleLd, breadcrumbLd, pageMeta } from '@/lib/seo';

export const dynamic = 'force-dynamic';
type Props = { params: Promise<{ slug: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

async function load({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const wantPreview = sp.preview === '1' && (await canAdmin(await getSession(), 'insights'));
  return { post: await getInsight(slug, { preview: wantPreview }), preview: wantPreview };
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const { post, preview } = await load(props);
  if (!post) return { title: 'Insight not found — Beyondlogik' };
  // long headlines go without the brand suffix: search results cut titles at about 60 characters
  const title = post.seo.title || (post.title.length > 52 ? post.title : `${post.title} — Beyondlogik`);
  const description = post.seo.description || post.subtitle;
  const image = post.seo.image || post.cover || undefined;
  const base = pageMeta({ title, description, path: `/insights/${post.slug}`, image, type: 'article' });
  return {
    ...base,
    openGraph: { ...base.openGraph, type: 'article', publishedTime: post.date, modifiedTime: post.updatedAt, tags: post.tags, section: post.topic },
    robots: preview || post.seo.noindex ? { index: false, follow: false } : undefined,
  };
}

export default async function Page(props: Props) {
  const { post, preview } = await load(props);
  if (!post) notFound();
  if (!preview) recordView(post.id);
  const { html, headings } = renderArticle(post.body);
  const related = await relatedInsights(post, 3);
  const scheduled = post.status === 'published' && Date.parse(post.publishedAt) > Date.now();
  return (
    <>
      <HeadStyles styles={data.headStyles} />
      <div className="page-wrapper">
        <SiteNav />
        <ArticleView
          post={{ ...post, coverAlt: post.coverAlt }}
          html={html} headings={headings} showToc={post.options.toc} related={related}
          banner={preview ? <div className="bl-preview-bar">Preview · {post.status === 'draft' ? 'Draft, not published' : scheduled ? `Scheduled for ${new Date(post.publishedAt).toLocaleString()}` : 'Published'} · <a href={`/admin/insights/${post.id}`}>Back to editor</a></div> : undefined}
          engage={hasDb() ? <Engage slug={post.slug} title={post.title} commentsOpen={post.options.comments && !preview} /> : undefined}
        />
        <Cta />
        <Footer />
        <GlobalStyles2 />
        <Cookies />
        {!preview && <>
          <JsonLd data={articleLd({ title: post.title, description: post.seo.description || post.subtitle, path: `/insights/${post.slug}`, image: post.seo.image || post.cover || undefined,
            datePublished: post.date, dateModified: post.updatedAt, author: post.author.name, topic: post.topic, tags: post.tags })} />
          <JsonLd data={breadcrumbLd([{ name: 'Home', path: '/' }, { name: 'Insights', path: '/insights' }, { name: post.title, path: `/insights/${post.slug}` }])} />
        </>}
      </div>
      <OutcrowdRuntime {...data.runtime} />
    </>
  );
}
