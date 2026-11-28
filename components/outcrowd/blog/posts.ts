// Server-only: the Beyondlogik Insights articles (content/insights/*.md) as used by the outcrowd.io-style blog pages.
import fs from 'fs';
import path from 'path';
import { getPosts, getPost, TOPICS, AUTHOR } from '@/lib/insights';
import { formatDate, topicKey } from '@/lib/insights-format';

/** cover to show when an article's own cover image is missing from public/ */
const FALLBACK_COVER = '/brand/og-beyondlogik.png';
const withCover = <T extends { cover: string }>(p: T): T => (fs.existsSync(path.join(process.cwd(), 'public', p.cover)) ? p : { ...p, cover: FALLBACK_COVER });

export const blogPosts = () => getPosts().map(withCover);
export const blogPost = (slug: string) => { const p = getPost(slug); return p ? withCover(p) : undefined; };
export { TOPICS, AUTHOR, formatDate, topicKey };
