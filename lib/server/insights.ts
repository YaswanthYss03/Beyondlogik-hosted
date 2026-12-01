/**
 * Insights data (server only): MongoDB collections `insights`, `insight_comments`, `insight_reactions`, `users` and the
 * settings document `site_settings/insights` (featured insight, topic list, default author).
 *
 * Without MONGODB_URI the public pages fall back to the Markdown files in content/insights (read-only; no comments,
 * reactions or admin). Published insights are kept in a 60 s in-process cache, cleared by every admin change.
 * A published insight whose publishedAt is in the future is "scheduled": it appears when that time comes.
 */
import { ObjectId } from 'mongodb';
import { getDb, hasDb } from './db';
import { HttpError } from './http';
import type { Session } from './session';
import { getPosts } from '@/lib/insights';
import { safeUrl, wordCount } from '@/lib/markdown';
import {
  DEFAULT_AUTHOR, DEFAULT_TOPICS, LENGTHS, PAGE_SIZE, RESERVED_SLUGS, SLUG_RE, isReaction, topicKey,
  type Author, type InsightAdmin, type InsightCard, type InsightFilters, type InsightFull, type InsightInput, type InsightStats,
  type PublicComment, type ReactionType,
} from '@/lib/insights-shared';

interface InsightDoc {
  _id: ObjectId | string;
  slug: string; title: string; subtitle: string; body: string; topic: string; tags: string[];
  cover: { url: string; alt: string; credit?: string }; author: Author;
  status: 'draft' | 'published'; publishedAt: Date; createdAt: Date; updatedAt: Date;
  seo: InsightInput['seo']; related: string[]; options: InsightInput['options'];
  words: number; minutes: number; search: string; stats: InsightStats;
  createdBy?: string; updatedBy?: string;
}
interface Settings { _id: 'insights'; featuredSlug: string | null; topics: string[]; defaultAuthor: Author }
interface CommentDoc { _id: ObjectId; insightId: string; slug: string; uid: string; name: string; picture: string | null; text: string; status: 'visible' | 'hidden'; team: boolean; createdAt: Date }
interface ReactionDoc { _id: string; insightId: string; uid: string; type: ReactionType; createdAt: Date }
interface UserDoc { _id: string; email: string; name: string; picture: string | null; createdAt: Date; lastLoginAt: Date }

const emptyStats = (): InsightStats => ({ views: 0, comments: 0, reactions: 0, byType: {} });
const insights = async () => (await getDb()).collection<InsightDoc>('insights');
const settingsCol = async () => (await getDb()).collection<Settings>('site_settings');
const comments = async () => (await getDb()).collection<CommentDoc>('insight_comments');
const reactions = async () => (await getDb()).collection<ReactionDoc>('insight_reactions');
const needDb = () => { if (!hasDb()) throw new HttpError(503, 'the database is not configured yet (MONGODB_URI)'); };
const oid = (id: string) => { if (!ObjectId.isValid(id)) throw new HttpError(404, 'not found'); return new ObjectId(id); };

const searchText = (d: Pick<InsightDoc, 'title' | 'subtitle' | 'tags' | 'topic' | 'body'>) =>
  [d.title, d.subtitle, d.topic, ...d.tags, d.body.replace(/!\[[^\]]*\]\([^)]*\)|\]\([^)]*\)|[#>*`|_~=[\]]/g, ' ').slice(0, 6000)].join(' ').toLowerCase().replace(/\s+/g, ' ');

// ───────────────────────────── settings ─────────────────────────────

export async function getSettings(): Promise<Settings> {
  const base: Settings = { _id: 'insights', featuredSlug: null, topics: DEFAULT_TOPICS, defaultAuthor: DEFAULT_AUTHOR };
  if (!hasDb()) return base;
  const s = await (await settingsCol()).findOne({ _id: 'insights' });
  return { ...base, ...(s || {}), topics: s?.topics?.length ? s.topics : DEFAULT_TOPICS, defaultAuthor: { ...DEFAULT_AUTHOR, ...(s?.defaultAuthor || {}) } };
}

export async function saveSettings(patch: { topics?: unknown; defaultAuthor?: unknown; featuredSlug?: unknown }) {
  needDb();
  const set: Partial<Settings> = {};
  if (patch.topics !== undefined) {
    if (!Array.isArray(patch.topics)) throw new HttpError(400, 'topics must be a list');
    const t = [...new Set(patch.topics.map((x) => String(x).trim()).filter(Boolean))];
    if (!t.length || t.length > 30 || t.some((x) => x.length > 40)) throw new HttpError(400, 'between 1 and 30 topics, each up to 40 characters');
    set.topics = t;
  }
  if (patch.defaultAuthor !== undefined) set.defaultAuthor = cleanAuthor(patch.defaultAuthor);
  if (patch.featuredSlug !== undefined) {
    const slug = patch.featuredSlug === null || patch.featuredSlug === '' ? null : String(patch.featuredSlug);
    if (slug && !(await (await insights()).findOne({ slug }, { projection: { _id: 1 } }))) throw new HttpError(404, 'no insight with that address');
    set.featuredSlug = slug;
  }
  await (await settingsCol()).updateOne({ _id: 'insights' }, { $set: set }, { upsert: true });
  invalidateInsights();
  return getSettings();
}

// ───────────────────────────── published insights (cached) ─────────────────────────────

let lastDbWarning = 0;
const GD = globalThis as unknown as { __blDbDownAt?: number };
/** after a failure, skip the database for 15 s (pages answer at once from the built-in copies instead of waiting) */
const dbResting = () => Date.now() - (GD.__blDbDownAt || 0) < 15_000;
function dbDown(e: unknown) {
  GD.__blDbDownAt = Date.now();
  if (Date.now() - lastDbWarning < 60_000) return;
  lastDbWarning = Date.now();
  console.error('[insights] database unreachable, showing the built-in copies:', String((e as Error)?.message || e).slice(0, 160));
}

// process-wide (globalThis): Next bundles API routes and pages separately, so a module-level cache would not be cleared
// for the pages when an API route changes something
type Cache = { at: number; docs: InsightDoc[]; settings: Settings };
const G = globalThis as unknown as { __blInsights?: Cache | null };
export const invalidateInsights = () => { G.__blInsights = null; };

function fileDocs(): InsightDoc[] {
  return getPosts().map((p) => {
    const at = new Date(p.date + 'T00:00:00Z');
    const doc = {
      _id: p.slug, slug: p.slug, title: p.title, subtitle: p.subtitle, body: p.body, topic: p.topic, tags: [] as string[],
      cover: { url: p.cover, alt: p.coverAlt }, author: DEFAULT_AUTHOR, status: 'published' as const, publishedAt: at, createdAt: at, updatedAt: at,
      seo: {}, related: [], options: { comments: false, toc: false }, words: wordCount(p.body), minutes: p.minutes, search: '', stats: emptyStats(),
    };
    doc.search = searchText(doc);
    return doc;
  });
}

async function published(): Promise<Cache> {
  const cache = G.__blInsights;
  if (cache && Date.now() - cache.at < 60_000) return cache;
  let docs: InsightDoc[], settings: Settings, at = Date.now();
  const fromFiles = (): [InsightDoc[], Settings] => {
    const d = fileDocs();
    return [d, { _id: 'insights', featuredSlug: d[0]?.slug || null, topics: DEFAULT_TOPICS, defaultAuthor: DEFAULT_AUTHOR }];
  };
  if (!hasDb() || dbResting()) [docs, settings] = fromFiles();
  else {
    try {
      [docs, settings] = await Promise.all([
        (await insights()).find({ status: 'published' }, { projection: { body: 0 } }).sort({ publishedAt: -1, _id: -1 }).toArray(),
        getSettings(),
      ]);
    } catch (e) {
      // database unreachable: show the built-in copies (content/insights) instead of an error page, and retry in 15 s
      dbDown(e);
      [docs, settings] = fromFiles();
      at -= 45_000;
    }
  }
  return (G.__blInsights = { at, docs, settings });
}
/** published and already live (scheduled ones wait for their time) */
const live = (docs: InsightDoc[]) => { const now = Date.now(); return docs.filter((d) => d.publishedAt.getTime() <= now); };

const toCard = (d: InsightDoc): InsightCard => ({
  id: String(d._id), slug: d.slug, title: d.title, subtitle: d.subtitle, date: d.publishedAt.toISOString(), topic: d.topic, tags: d.tags,
  cover: d.cover.url || '/brand/og-beyondlogik.png', coverAlt: d.cover.alt || '', minutes: d.minutes, stats: { ...emptyStats(), ...d.stats },
});

export async function listInsights(f: InsightFilters = {}) {
  const { docs } = await published();
  let rows = live(docs);
  const terms = (f.q || '').toLowerCase().split(/\s+/).filter(Boolean).slice(0, 8);
  if (terms.length) rows = rows.filter((d) => terms.every((t) => d.search.includes(t)));
  if (f.topic) rows = rows.filter((d) => topicKey(d.topic) === f.topic);
  if (f.tag) rows = rows.filter((d) => d.tags.some((t) => t.toLowerCase() === f.tag!.toLowerCase()));
  if (f.year) rows = rows.filter((d) => String(d.publishedAt.getUTCFullYear()) === f.year);
  const len = LENGTHS.find((l) => l.key === f.length);
  if (len) rows = rows.filter((d) => len.test(d.minutes));
  const by: Record<string, (a: InsightDoc, b: InsightDoc) => number> = {
    old: (a, b) => a.publishedAt.getTime() - b.publishedAt.getTime(),
    popular: (a, b) => (b.stats?.reactions || 0) - (a.stats?.reactions || 0) || b.publishedAt.getTime() - a.publishedAt.getTime(),
    discussed: (a, b) => (b.stats?.comments || 0) - (a.stats?.comments || 0) || b.publishedAt.getTime() - a.publishedAt.getTime(),
    az: (a, b) => a.title.localeCompare(b.title),
  };
  if (f.sort && by[f.sort]) rows = [...rows].sort(by[f.sort]);
  const page = Math.max(1, f.page || 1);
  return { items: rows.slice(0, page * PAGE_SIZE).map(toCard), total: rows.length, page, more: rows.length > page * PAGE_SIZE };
}

/** every published insight that may be indexed, for the sitemap (app/sitemap.ts) */
export async function sitemapInsights() {
  const { docs } = await published();
  return live(docs).filter((d) => !d.seo?.noindex).map((d) => ({ slug: d.slug, lastModified: (d.updatedAt > d.publishedAt ? d.updatedAt : d.publishedAt).toISOString(), image: d.cover?.url || '' }));
}

/** what the filter menu offers: topics, tags and years that have insights, with counts */
export async function insightFacets() {
  const { docs, settings } = await published();
  const rows = live(docs);
  const count = <K extends string>(keys: K[]) => keys.reduce((m, k) => m.set(k, (m.get(k) || 0) + 1), new Map<K, number>());
  const topicCounts = count(rows.map((d) => d.topic));
  const topics = [...new Set([...settings.topics, ...topicCounts.keys()])].map((t) => ({ name: t, key: topicKey(t), count: topicCounts.get(t) || 0 }));
  const tagCounts = count(rows.flatMap((d) => d.tags));
  const tags = [...tagCounts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, 40).map(([name, n]) => ({ name, count: n }));
  const years = [...count(rows.map((d) => String(d.publishedAt.getUTCFullYear())))].sort((a, b) => b[0].localeCompare(a[0])).map(([y, n]) => ({ year: y, count: n }));
  return { topics, tags, years, total: rows.length };
}

/** the blue highlighted insight on /insights: the one chosen in the admin, else the newest */
export async function featuredInsight(): Promise<InsightCard | null> {
  const { docs, settings } = await published();
  const rows = live(docs);
  const d = rows.find((x) => x.slug === settings.featuredSlug) || rows[0];
  return d ? toCard(d) : null;
}

export async function latestInsights(n = 3) {
  const { docs } = await published();
  return live(docs).slice(0, n).map(toCard);
}

const toFull = (d: InsightDoc): InsightFull => ({
  ...toCard(d), body: d.body, author: { ...DEFAULT_AUTHOR, ...d.author }, credit: d.cover.credit, seo: d.seo || {}, related: d.related || [],
  options: { comments: true, toc: false, ...d.options }, updatedAt: d.updatedAt.toISOString(), status: d.status, publishedAt: d.publishedAt.toISOString(),
});

/** one insight by address; drafts and scheduled ones only for previews (admins) */
export async function getInsight(slug: string, { preview = false } = {}): Promise<InsightFull | null> {
  const fromFiles = () => { const f = fileDocs().find((x) => x.slug === slug); return f ? toFull(f) : null; };
  if (!hasDb() || dbResting()) return preview ? null : fromFiles();
  let d: InsightDoc | null;
  try { d = await (await insights()).findOne({ slug }); }
  catch (e) { dbDown(e); return preview ? null : fromFiles(); }
  if (!d) return null;
  if (!preview && (d.status !== 'published' || d.publishedAt.getTime() > Date.now())) return null;
  return toFull(d);
}

export async function relatedInsights(p: InsightFull, n = 3): Promise<InsightCard[]> {
  const rows = live((await published()).docs).filter((d) => d.slug !== p.slug);
  const picked = p.related.map((s) => rows.find((d) => d.slug === s)).filter(Boolean) as InsightDoc[];
  const rest = [...rows.filter((d) => d.topic === p.topic), ...rows.filter((d) => d.topic !== p.topic)].filter((d) => !picked.includes(d));
  return [...picked, ...rest].slice(0, n).map(toCard);
}

export function recordView(id: string) {
  if (!hasDb() || !ObjectId.isValid(id)) return;
  insights().then((c) => c.updateOne({ _id: new ObjectId(id) }, { $inc: { 'stats.views': 1 } })).catch(() => {});
}

// ───────────────────────────── admin: create / edit ─────────────────────────────

const str = (v: unknown, max: number, field: string, required = false) => {
  const s = typeof v === 'string' ? v.trim() : '';
  if (required && !s) throw new HttpError(400, `${field} is required`);
  if (s.length > max) throw new HttpError(400, `${field} is too long (max ${max} characters)`);
  return s;
};
const url = (v: unknown, field: string) => {
  const s = str(v, 2000, field);
  if (s && !safeUrl(s)) throw new HttpError(400, `${field}: use an https:// address or a path starting with /`);
  return s;
};
function cleanAuthor(v: unknown): Author {
  const a = (v || {}) as Record<string, unknown>;
  return { name: str(a.name, 80, 'author name') || DEFAULT_AUTHOR.name, role: str(a.role, 80, 'author role'), avatar: url(a.avatar, 'author photo'), bio: str(a.bio, 400, 'author bio') };
}

function clean(input: unknown) {
  const i = (input || {}) as Record<string, unknown>;
  const title = str(i.title, 160, 'Title', true);
  const slug = str(i.slug, 90, 'Address');
  if (!SLUG_RE.test(slug)) throw new HttpError(400, 'Address: lowercase letters, numbers and single hyphens only');
  if (RESERVED_SLUGS.has(slug)) throw new HttpError(400, `Address "${slug}" is reserved`);
  const body = typeof i.body === 'string' ? i.body.replace(/\r\n/g, '\n') : '';
  if (body.length > 200_000) throw new HttpError(400, 'the article is too long');
  const status: 'draft' | 'published' = i.status === 'published' ? 'published' : 'draft';
  const publishedAt = i.publishedAt ? new Date(String(i.publishedAt)) : new Date();
  if (Number.isNaN(publishedAt.getTime())) throw new HttpError(400, 'Publish date is not a valid date');
  const tags = Array.isArray(i.tags) ? [...new Set(i.tags.map((t) => String(t).trim()).filter(Boolean))] : [];
  if (tags.length > 15 || tags.some((t) => t.length > 30)) throw new HttpError(400, 'up to 15 tags, each up to 30 characters');
  const cover = (i.cover || {}) as Record<string, unknown>;
  const seo = (i.seo || {}) as Record<string, unknown>;
  const options = (i.options || {}) as Record<string, unknown>;
  const related = Array.isArray(i.related) ? [...new Set(i.related.map(String).filter((s) => SLUG_RE.test(s) && s !== slug))].slice(0, 6) : [];
  const words = wordCount(body);
  const subtitle = str(i.subtitle, 320, 'Summary');
  const topic = str(i.topic, 40, 'Topic', true);
  return {
    slug, title, subtitle, body, topic, tags, status, publishedAt,
    cover: { url: url(cover.url, 'Cover image'), alt: str(cover.alt, 200, 'Cover alt text'), credit: str(cover.credit, 300, 'Cover credit') },
    author: cleanAuthor(i.author),
    seo: { title: str(seo.title, 120, 'SEO title'), description: str(seo.description, 320, 'SEO description'), image: url(seo.image, 'Share image'), noindex: seo.noindex === true },
    related, options: { comments: options.comments !== false, toc: options.toc === true },
    words, minutes: Math.max(1, Math.round(words / 230)),
    search: searchText({ title, subtitle, topic, tags, body }),
  };
}

const toAdmin = (d: InsightDoc, featuredSlug: string | null): InsightAdmin => ({
  id: String(d._id), slug: d.slug, title: d.title, subtitle: d.subtitle, body: d.body, topic: d.topic, tags: d.tags, cover: d.cover,
  author: d.author, status: d.status, publishedAt: d.publishedAt.toISOString(), seo: d.seo || {}, related: d.related || [],
  options: { comments: true, toc: false, ...d.options }, createdAt: d.createdAt.toISOString(), updatedAt: d.updatedAt.toISOString(),
  words: d.words, minutes: d.minutes, stats: { ...emptyStats(), ...d.stats }, featured: d.slug === featuredSlug, createdBy: d.createdBy, updatedBy: d.updatedBy,
});

/** every insight (drafts too), newest change first, without the article text */
export async function adminListInsights() {
  needDb();
  const [docs, settings] = await Promise.all([
    (await insights()).find({}, { projection: { body: 0, search: 0 } }).sort({ updatedAt: -1 }).toArray(),
    getSettings(),
  ]);
  return docs.map((d) => ({ ...toAdmin({ ...d, body: '' }, settings.featuredSlug), body: undefined }));
}

export async function adminGetInsight(id: string) {
  needDb();
  const d = await (await insights()).findOne({ _id: oid(id) });
  if (!d) throw new HttpError(404, 'not found');
  return toAdmin(d, (await getSettings()).featuredSlug);
}

const dupSlug = (e: unknown) => (e as { code?: number }).code === 11000 ? new HttpError(409, 'another insight already uses this address') : e;

export async function createInsight(input: unknown, by: Session) {
  needDb();
  const now = new Date();
  const doc = { _id: new ObjectId(), ...clean(input), createdAt: now, updatedAt: now, stats: emptyStats(), createdBy: by.email, updatedBy: by.email };
  try { await (await insights()).insertOne(doc); } catch (e) { throw dupSlug(e); }
  invalidateInsights();
  return adminGetInsight(String(doc._id));
}

export async function updateInsight(id: string, input: unknown, by: Session) {
  needDb();
  const col = await insights();
  const before = await col.findOne({ _id: oid(id) }, { projection: { slug: 1 } });
  if (!before) throw new HttpError(404, 'not found');
  const next = clean(input);
  try { await col.updateOne({ _id: oid(id) }, { $set: { ...next, updatedAt: new Date(), updatedBy: by.email } }); } catch (e) { throw dupSlug(e); }
  if (before.slug !== next.slug) { // keep the featured choice and other posts' "related" picks pointing at it
    await col.updateMany({ related: before.slug }, { $set: { 'related.$': next.slug } });
    await (await settingsCol()).updateOne({ _id: 'insights', featuredSlug: before.slug }, { $set: { featuredSlug: next.slug } });
  }
  invalidateInsights();
  return adminGetInsight(id);
}

export async function deleteInsight(id: string) {
  needDb();
  const col = await insights();
  const d = await col.findOne({ _id: oid(id) }, { projection: { slug: 1 } });
  if (!d) throw new HttpError(404, 'not found');
  await col.deleteOne({ _id: d._id });
  await Promise.all([
    (await comments()).deleteMany({ insightId: id }),
    (await reactions()).deleteMany({ insightId: id }),
    col.updateMany({ related: d.slug }, { $pull: { related: d.slug } }),
    (await settingsCol()).updateOne({ _id: 'insights', featuredSlug: d.slug }, { $set: { featuredSlug: null } }),
  ]);
  invalidateInsights();
}

/** copies the Markdown posts in content/insights into the database; existing addresses are left alone */
export async function importFromFiles(by: Session) {
  needDb();
  const col = await insights();
  const existing = new Set((await col.find({}, { projection: { slug: 1 } }).toArray()).map((d) => d.slug));
  const now = new Date();
  const fresh = fileDocs().filter((d) => !existing.has(d.slug)).map((d) => ({
    ...d, _id: new ObjectId(), options: { comments: true, toc: false }, createdAt: now, updatedAt: now, createdBy: by.email, updatedBy: by.email,
  }));
  if (fresh.length) await col.insertMany(fresh);
  const s = await getSettings();
  if (!s.featuredSlug && fresh.length) {
    const newest = [...fresh].sort((a, b) => b.publishedAt.getTime() - a.publishedAt.getTime())[0];
    await (await settingsCol()).updateOne({ _id: 'insights' }, { $set: { featuredSlug: newest.slug } }, { upsert: true });
  }
  invalidateInsights();
  return { added: fresh.length, skipped: existing.size };
}

// ───────────────────────────── people, comments, reactions ─────────────────────────────

async function liveInsightBySlug(slug: string) {
  const d = await (await insights()).findOne({ slug, status: 'published', publishedAt: { $lte: new Date() } }, { projection: { _id: 1, options: 1, slug: 1 } });
  if (!d) throw new HttpError(404, 'insight not found');
  return d;
}

const toComment = (c: CommentDoc, uid?: string): PublicComment => ({
  id: String(c._id), text: c.text, createdAt: c.createdAt.toISOString(), mine: !!uid && c.uid === uid, team: c.team, author: { name: c.name, picture: c.picture },
});

export async function listComments(slug: string, uid?: string) {
  if (!hasDb()) return [];
  const d = await liveInsightBySlug(slug);
  const rows = await (await comments()).find({ insightId: String(d._id), status: 'visible' }).sort({ createdAt: 1 }).limit(300).toArray();
  return rows.map((c) => toComment(c, uid));
}

export async function addComment(slug: string, s: Session, text: unknown, team: boolean) {
  needDb();
  const d = await liveInsightBySlug(slug);
  if (d.options?.comments === false) throw new HttpError(403, 'comments are closed for this insight');
  const t = typeof text === 'string' ? text.replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim() : '';
  if (t.length < 2) throw new HttpError(400, 'write a little more');
  if (t.length > 2000) throw new HttpError(400, 'comments can be up to 2,000 characters');
  const c: CommentDoc = { _id: new ObjectId(), insightId: String(d._id), slug: d.slug, uid: s.uid, name: s.name, picture: s.picture, text: t, status: 'visible', team, createdAt: new Date() };
  await (await comments()).insertOne(c);
  await (await insights()).updateOne({ _id: d._id }, { $inc: { 'stats.comments': 1 } });
  invalidateInsights();
  return toComment(c, s.uid);
}

async function setCommentCount(c: CommentDoc, delta: number) {
  if (ObjectId.isValid(c.insightId)) await (await insights()).updateOne({ _id: new ObjectId(c.insightId) }, { $inc: { 'stats.comments': delta } });
  invalidateInsights();
}

export async function deleteComment(id: string, s: Session, isAdmin: boolean) {
  needDb();
  const col = await comments();
  const c = await col.findOne({ _id: oid(id) });
  if (!c) throw new HttpError(404, 'comment not found');
  if (c.uid !== s.uid && !isAdmin) throw new HttpError(403, 'you can only delete your own comments');
  await col.deleteOne({ _id: c._id });
  if (c.status === 'visible') await setCommentCount(c, -1);
}

export async function setCommentStatus(id: string, status: unknown) {
  needDb();
  if (status !== 'visible' && status !== 'hidden') throw new HttpError(400, 'status must be visible or hidden');
  const col = await comments();
  const c = await col.findOne({ _id: oid(id) });
  if (!c) throw new HttpError(404, 'comment not found');
  if (c.status === status) return;
  await col.updateOne({ _id: c._id }, { $set: { status } });
  await setCommentCount(c, status === 'visible' ? 1 : -1);
}

export async function adminListComments(f: { status?: string; insight?: string; q?: string }) {
  needDb();
  const query: Record<string, unknown> = {};
  if (f.status === 'visible' || f.status === 'hidden') query.status = f.status;
  if (f.insight) query.slug = f.insight;
  if (f.q) query.text = { $regex: f.q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
  const rows = await (await comments()).find(query).sort({ createdAt: -1 }).limit(300).toArray();
  const slugs = [...new Set(rows.map((r) => r.slug))];
  const titles = new Map((await (await insights()).find({ slug: { $in: slugs } }, { projection: { slug: 1, title: 1 } }).toArray()).map((d) => [d.slug, d.title]));
  const uids = [...new Set(rows.map((r) => r.uid))];
  const emails = new Map((await (await getDb()).collection<UserDoc>('users').find({ _id: { $in: uids } }, { projection: { email: 1 } }).toArray()).map((u) => [u._id, u.email]));
  return rows.map((r) => ({ ...toComment(r), status: r.status, slug: r.slug, insightTitle: titles.get(r.slug) || r.slug, email: emails.get(r.uid) || '' }));
}

export async function reactionState(slug: string, uid?: string) {
  if (!hasDb()) return { byType: {}, total: 0, mine: null as ReactionType | null };
  const d = await (await insights()).findOne({ slug }, { projection: { stats: 1 } });
  const mine = uid && d ? (await (await reactions()).findOne({ _id: `${String(d._id)}:${uid}` }))?.type || null : null;
  return { byType: d?.stats?.byType || {}, total: d?.stats?.reactions || 0, mine };
}

/** one reaction per person per insight: picking the same one again removes it, another one replaces it */
export async function react(slug: string, s: Session, type: unknown) {
  needDb();
  if (type !== null && !isReaction(type)) throw new HttpError(400, 'unknown reaction');
  const d = await liveInsightBySlug(slug);
  const id = `${String(d._id)}:${s.uid}`;
  const col = await reactions();
  const prev = await col.findOne({ _id: id });
  const next = prev?.type === type ? null : (type as ReactionType | null);
  const inc: Record<string, number> = {};
  if (prev) { inc[`stats.byType.${prev.type}`] = -1; inc['stats.reactions'] = -1; }
  if (next) { inc[`stats.byType.${next}`] = (inc[`stats.byType.${next}`] || 0) + 1; inc['stats.reactions'] = (inc['stats.reactions'] || 0) + 1; }
  if (next) await col.updateOne({ _id: id }, { $set: { insightId: String(d._id), uid: s.uid, type: next, createdAt: new Date() } }, { upsert: true });
  else if (prev) await col.deleteOne({ _id: id });
  if (Object.keys(inc).length) await (await insights()).updateOne({ _id: d._id }, { $inc: inc });
  invalidateInsights();
  return reactionState(slug, s.uid);
}

