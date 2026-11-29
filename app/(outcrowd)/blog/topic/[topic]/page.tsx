// /blog/topic/<topic> — the blog filtered to one topic, pre-rendered for every topic (static-export friendly).
import { notFound } from 'next/navigation';
import { pageMetadata } from '@/components/outcrowd/metadata';
import { data } from '@/components/outcrowd/blog/data';
import BlogView from '@/components/outcrowd/blog/BlogView';
import { TOPICS, topicKey } from '@/components/outcrowd/blog/posts';

export const dynamicParams = false;
export function generateStaticParams() {
  return TOPICS.map((t) => ({ topic: topicKey(t) }));
}

const nameOf = (key: string) => TOPICS.find((t) => topicKey(t) === key);

export async function generateMetadata({ params }: { params: Promise<{ topic: string }> }) {
  const name = nameOf((await params).topic);
  return pageMetadata({ ...data.meta, title: name ? `${name} — Beyondlogik Blog` : data.meta.title });
}

export default async function Page({ params }: { params: Promise<{ topic: string }> }) {
  const { topic } = await params;
  if (!nameOf(topic)) notFound();
  return <BlogView topic={topic} />;
}
