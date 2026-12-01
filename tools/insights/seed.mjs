// Copies the existing Insights (content/insights/*.md) into MongoDB Atlas. Safe to re-run: an address (slug) that is
// already in the database is skipped, so edits made in the admin panel are never overwritten.
//   MONGODB_URI=… npm run insights:seed        (or put MONGODB_URI in .env.local)
// The admin panel has the same action: Admin → Insights → "Import existing insights".
import fs from 'node:fs';
import path from 'node:path';
import { MongoClient, ObjectId } from 'mongodb';

for (const f of ['.env.local', '.env']) { try { process.loadEnvFile?.(f); } catch { /* optional */ } }
const uri = process.env.MONGODB_URI;
if (!uri) { console.error('Set MONGODB_URI (Atlas → Connect → Drivers) in .env.local or the environment.'); process.exit(1); }

const DIR = path.join(process.cwd(), 'content', 'insights');
const AUTHOR = { name: 'Beyondlogik Team', role: '', avatar: '/img/logo-mark-168.webp', bio: 'We build practical technology and hands-on learning experiences. Insights are our notes on the technology shaping how people learn, build and work.' };
const words = (md) => md.replace(/```[\s\S]*?```/g, ' ').replace(/!\[[^\]]*\]\([^)]*\)/g, ' ').replace(/[#>*`|_~=\-[\]()!:]/g, ' ').split(/\s+/).filter(Boolean).length;

const posts = fs.readdirSync(DIR).filter((f) => f.endsWith('.md')).map((file) => {
  const raw = fs.readFileSync(path.join(DIR, file), 'utf8').replace(/\r\n/g, '\n');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const fm = Object.fromEntries(m[1].split('\n').map((l) => [l.slice(0, l.indexOf(':')).trim(), l.slice(l.indexOf(':') + 1).trim()]));
  const body = m[2].trim(), w = words(body), at = new Date(fm.date + 'T00:00:00Z');
  return {
    _id: new ObjectId(), slug: path.basename(file, '.md'), title: fm.title, subtitle: fm.subtitle, body, topic: fm.topic, tags: [],
    cover: { url: fm.cover, alt: fm.coverAlt || '', credit: '' }, author: AUTHOR, status: 'published', publishedAt: at, createdAt: new Date(), updatedAt: new Date(),
    seo: {}, related: [], options: { comments: true, toc: false }, words: w, minutes: Math.max(1, Math.round(w / 230)),
    search: [fm.title, fm.subtitle, fm.topic, body.slice(0, 6000)].join(' ').toLowerCase().replace(/\s+/g, ' '),
    stats: { views: 0, comments: 0, reactions: 0, byType: {} }, createdBy: 'seed', updatedBy: 'seed',
  };
});

const client = await new MongoClient(uri, { appName: 'beyondlogik-seed' }).connect();
try {
  const db = client.db(process.env.MONGODB_DB || 'beyondlogik');
  const col = db.collection('insights');
  await col.createIndex({ slug: 1 }, { unique: true, name: 'slug_unique' });
  const have = new Set((await col.find({}, { projection: { slug: 1 } }).toArray()).map((d) => d.slug));
  const fresh = posts.filter((p) => !have.has(p.slug));
  if (fresh.length) await col.insertMany(fresh);
  const settings = db.collection('site_settings');
  const s = await settings.findOne({ _id: 'insights' });
  if (!s?.featuredSlug) {
    const newest = [...posts].sort((a, b) => b.publishedAt - a.publishedAt)[0];
    await settings.updateOne({ _id: 'insights' }, { $set: { featuredSlug: newest.slug }, $setOnInsert: { topics: ['AI', 'Security', 'Web', 'Tech & society', 'Frontier tech'] } }, { upsert: true });
  }
  console.log(`insights: ${fresh.length} added, ${have.size} already in the database (${posts.length} files)`);
} finally { await client.close(); }
