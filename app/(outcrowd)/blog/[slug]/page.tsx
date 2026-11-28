// /blog/<slug> — the outcrowd.io article layout, one page per Beyondlogik Insights article (content/insights/*.md)
import { notFound } from 'next/navigation';
import OutcrowdRuntime from '@/components/outcrowd/Runtime';
import HeadStyles from '@/components/outcrowd/HeadStyles';
import { pageMetadata } from '@/components/outcrowd/metadata';
import { data } from '@/components/outcrowd/blog-post/data';
import SiteNav from '@/components/outcrowd/shared/SiteNav';
import Main from '@/components/outcrowd/blog-post/Main';
import Cta from '@/components/outcrowd/shared/Cta';
import Footer from '@/components/outcrowd/shared/Footer';
import GlobalStyles2 from '@/components/outcrowd/blog-post/GlobalStyles2';
import { blogPosts, blogPost } from '@/components/outcrowd/blog/posts';

export const dynamicParams = false;
export function generateStaticParams() {
  return blogPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const post = blogPost((await params).slug);
  if (!post) return {};
  return pageMetadata({ title: `${post.title} — Beyondlogik`, description: post.subtitle, ogImage: post.cover });
}

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const post = blogPost((await params).slug);
  if (!post) notFound();
  return (
    <>
      <HeadStyles styles={data.headStyles} />
      <div className="page-wrapper">
        <SiteNav />
        <Main post={post} />
        <Cta />
        <Footer />
        <GlobalStyles2 />
      </div>
      <OutcrowdRuntime {...data.runtime} />
    </>
  );
}
