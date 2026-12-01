/**
 * Insights as Markdown files (content/insights/<slug>.md). Since the move to MongoDB these files are the seed for the
 * database (tools/insights/seed.mjs) and the fallback when MONGODB_URI is not set. Each has a small front-matter block:
 *
 *   ---
 *   title: …            subtitle: …          date: 2026-11-24 (newest first everywhere; the home page shows the newest three)
 *   topic: AI | Security | Web | Tech & society | Frontier tech
 *   cover: /img/insight-<name>.webp           coverAlt: what the cover shows (alt text)
 *   ---
 *
 * The body supports ## / ### headings, paragraphs, - and 1. lists, > quotes, | tables |, **bold**, *italic*, `code` and [links](url).
 * A "## Sources" section is styled as the source list. Server-only (reads the files at build time); pass `PostMeta` to client components.
 */
import fs from 'node:fs';
import path from 'node:path';

export const TOPICS = ['AI', 'Security', 'Web', 'Tech & society', 'Frontier tech'] as const;
export type Topic = (typeof TOPICS)[number];

export interface PostMeta {
  slug: string;
  title: string;
  subtitle: string;
  date: string; // YYYY-MM-DD
  topic: Topic;
  cover: string;
  coverAlt: string;
  minutes: number;
}
export interface Post extends PostMeta {
  html: string;
  body: string; // the Markdown source
}

export const AUTHOR = { name: 'Beyondlogik Team', avatar: '/img/logo-mark-168.webp', bio: 'We build practical technology and hands-on learning experiences. Insights are our notes on the technology shaping how people learn, build and work.' };
/** posts shown under "Editor's picks" on /insights (slugs; missing ones are skipped) */
export const PICKS = ['dpdp-rules-2025-notified', 'it-rules-2026-ai-content-labels', 'india-ai-impact-summit-new-delhi-declaration'];

const DIR = path.join(process.cwd(), 'content', 'insights');
const WPM = 230;

function parse(file: string): Post {
  const slug = path.basename(file, '.md');
  const raw = fs.readFileSync(path.join(DIR, file), 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) throw new Error(`insights/${file}: missing front matter`);
  const fm: Record<string, string> = {};
  for (const line of m[1].split('\n')) {
    const i = line.indexOf(':');
    if (i > 0) fm[line.slice(0, i).trim()] = line.slice(i + 1).trim();
  }
  for (const k of ['title', 'subtitle', 'date', 'topic', 'cover']) if (!fm[k]) throw new Error(`insights/${file}: "${k}" is missing`);
  if (!(TOPICS as readonly string[]).includes(fm.topic)) throw new Error(`insights/${file}: unknown topic "${fm.topic}" (use one of ${TOPICS.join(', ')})`);
  const body = m[2].trim();
  const words = body.replace(/[#>*`|_\-[\]()]/g, ' ').split(/\s+/).filter(Boolean).length;
  return {
    slug,
    title: fm.title,
    subtitle: fm.subtitle,
    date: fm.date,
    topic: fm.topic as Topic,
    cover: fm.cover,
    coverAlt: fm.coverAlt || '',
    minutes: Math.max(1, Math.round(words / WPM)),
    html: renderMarkdown(body),
    body,
  };
}

let cache: Post[] | null = null;
/** all posts, newest first */
export function getPosts(): Post[] {
  if (cache && process.env.NODE_ENV === 'production') return cache;
  cache = fs.readdirSync(DIR).filter((f) => f.endsWith('.md')).map(parse).sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : a.slug.localeCompare(b.slug)));
  return cache;
}
export const getPost = (slug: string) => getPosts().find((p) => p.slug === slug);
export const toMeta = ({ html: _html, body: _body, ...meta }: Post): PostMeta => meta;
export const postHref = (slug: string) => `/insights/${slug}`;

export { formatDate, topicKey } from './insights-format';

/** related reading: same topic first, then the newest others */
export function morePosts(slug: string, n = 4): PostMeta[] {
  const all = getPosts().filter((p) => p.slug !== slug);
  const cur = getPost(slug);
  const same = all.filter((p) => p.topic === cur?.topic);
  return [...same, ...all.filter((p) => p.topic !== cur?.topic)].slice(0, n).map(toMeta);
}

// the renderer lives in lib/markdown.ts (shared with the admin editor's live preview)
import { renderMarkdown, slugify } from './markdown';
export { renderMarkdown, slugify };
