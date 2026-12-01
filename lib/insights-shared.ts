/**
 * Insights: types and helpers shared by the server, the public pages and the admin panel (no Node imports).
 * Stored in MongoDB collection `insights` (lib/server/insights.ts); comments in `insight_comments`, reactions in
 * `insight_reactions`, the featured post and topic list in `site_settings` { _id: 'insights' }.
 */
export const DEFAULT_TOPICS = ['AI', 'Security', 'Web', 'Tech & society', 'Frontier tech'];
export const DEFAULT_AUTHOR: Author = {
  name: 'Beyondlogik Team', role: '', avatar: '/img/logo-mark-168.webp',
  bio: 'We build practical technology and hands-on learning experiences. Insights are our notes on the technology shaping how people learn, build and work.',
};

export const REACTIONS = [
  { type: 'like', label: 'Like' },
  { type: 'insightful', label: 'Insightful' },
  { type: 'love', label: 'Love' },
  { type: 'celebrate', label: 'Celebrate' },
] as const;
export type ReactionType = (typeof REACTIONS)[number]['type'];
export const isReaction = (t: unknown): t is ReactionType => REACTIONS.some((r) => r.type === t);

export interface Author { name: string; role?: string; avatar?: string; bio?: string }
export interface Cover { url: string; alt: string; credit?: string }
export interface Seo { title?: string; description?: string; image?: string; noindex?: boolean }
export interface InsightOptions { comments: boolean; toc: boolean }
export type Status = 'draft' | 'published';

/** what the admin editor sends and receives */
export interface InsightInput {
  slug: string; title: string; subtitle: string; body: string; topic: string; tags: string[];
  cover: Cover; author: Author; status: Status; publishedAt: string; // ISO; a future date = scheduled
  seo: Seo; related: string[]; options: InsightOptions;
}
export interface InsightStats { views: number; comments: number; reactions: number; byType: Partial<Record<ReactionType, number>> }
export interface InsightAdmin extends InsightInput {
  id: string; createdAt: string; updatedAt: string; words: number; minutes: number; stats: InsightStats; featured: boolean;
  createdBy?: string; updatedBy?: string;
}

/** a published insight as the public pages list it */
export interface InsightCard {
  id: string; slug: string; title: string; subtitle: string; date: string; topic: string; tags: string[];
  cover: string; coverAlt: string; minutes: number; stats: InsightStats;
}
export interface InsightFull extends InsightCard {
  body: string; author: Author; credit?: string; seo: Seo; related: string[]; options: InsightOptions; updatedAt: string; status: Status; publishedAt: string;
}

export interface PublicComment { id: string; text: string; createdAt: string; mine: boolean; team: boolean; author: { name: string; picture: string | null } }

export const topicKey = (t: string) => t.toLowerCase().replace(/&/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
export const slugifyTitle = (s: string) =>
  s.toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80).replace(/-$/, '');
export const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const RESERVED_SLUGS = new Set(['preview', 'new', 'topic', 'tag', 'admin', 'feed', 'rss']);

export function formatDate(iso: string) {
  return new Date(iso.length === 10 ? iso + 'T00:00:00Z' : iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' });
}

/** list filters, as they appear in the /insights URL */
export interface InsightFilters {
  q?: string; topic?: string; tag?: string; year?: string; length?: 'short' | 'medium' | 'long';
  sort?: 'new' | 'old' | 'popular' | 'discussed' | 'az'; page?: number;
}
export const LENGTHS = [
  { key: 'short', label: 'Quick reads (under 5 min)', test: (m: number) => m < 5 },
  { key: 'medium', label: '5–10 min', test: (m: number) => m >= 5 && m <= 10 },
  { key: 'long', label: 'Long reads (over 10 min)', test: (m: number) => m > 10 },
] as const;
export const SORTS = [
  { key: 'new', label: 'Newest first' },
  { key: 'old', label: 'Oldest first' },
  { key: 'popular', label: 'Most reactions' },
  { key: 'discussed', label: 'Most discussed' },
  { key: 'az', label: 'Title A–Z' },
] as const;
export const PAGE_SIZE = 12;
