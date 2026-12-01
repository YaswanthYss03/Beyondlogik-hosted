/**
 * MongoDB Atlas connection (server only). One client per server process, kept across dev hot reloads.
 * Env: MONGODB_URI (Atlas → Connect → Drivers), MONGODB_DB (default "beyondlogik").
 * Collections are shared by every admin module; each module names its own (insights, insight_comments, …).
 */
import { MongoClient, type Db } from 'mongodb';

const g = globalThis as unknown as { __blMongo?: Promise<MongoClient>; __blMongoUri?: string; __blIndexes?: Promise<void> };

export const hasDb = () => !!process.env.MONGODB_URI;

export async function getDb(): Promise<Db> {
  const uri = process.env.MONGODB_URI;
  if (!uri) throw Object.assign(new Error('MONGODB_URI is not set'), { status: 503 });
  if (g.__blMongo && g.__blMongoUri !== uri) { // the address changed (e.g. .env.local edited in dev): reconnect
    g.__blMongo.then((c) => c.close()).catch(() => {});
    g.__blMongo = undefined; g.__blIndexes = undefined;
  }
  if (!g.__blMongo) {
    g.__blMongoUri = uri;
    g.__blMongo = new MongoClient(uri, { appName: 'beyondlogik-site', maxPoolSize: 10, serverSelectionTimeoutMS: 8000 }).connect();
    g.__blMongo.catch(() => { g.__blMongo = undefined; }); // retry on the next request
  }
  const db = (await g.__blMongo).db(process.env.MONGODB_DB || 'beyondlogik');
  if (!g.__blIndexes) {
    g.__blIndexes = ensureIndexes(db).catch((e) => { g.__blIndexes = undefined; console.error('[db] index setup failed', e); });
  }
  return db;
}

async function ensureIndexes(db: Db) {
  await Promise.all([
    db.collection('insights').createIndexes([
      { key: { slug: 1 }, unique: true, name: 'slug_unique' },
      { key: { status: 1, publishedAt: -1 }, name: 'status_published' },
      { key: { topic: 1, publishedAt: -1 }, name: 'topic' },
      { key: { tags: 1 }, name: 'tags' },
    ]),
    db.collection('insight_comments').createIndexes([
      { key: { insightId: 1, createdAt: -1 }, name: 'by_insight' },
      { key: { createdAt: -1 }, name: 'newest' },
    ]),
    db.collection('insight_reactions').createIndexes([{ key: { insightId: 1 }, name: 'by_insight' }]),
    db.collection('users').createIndexes([{ key: { email: 1 }, name: 'email' }]),
  ]);
}
