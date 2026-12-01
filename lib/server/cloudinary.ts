/**
 * Cloudinary for admin image uploads (server only). The browser uploads the file straight to Cloudinary with a
 * signature from us, so files never pass through this server. Env: CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY,
 * CLOUDINARY_API_SECRET, CLOUDINARY_FOLDER (default "beyondlogik").
 */
import { createHash } from 'node:crypto';

const env = () => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME, apiKey = process.env.CLOUDINARY_API_KEY, apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) throw Object.assign(new Error('image uploads are not configured (CLOUDINARY_* settings)'), { status: 503 });
  return { cloudName, apiKey, apiSecret, root: process.env.CLOUDINARY_FOLDER || 'beyondlogik' };
};

const signParams = (params: Record<string, string | number>, secret: string) =>
  createHash('sha1').update(Object.keys(params).sort().map((k) => `${k}=${params[k]}`).join('&') + secret).digest('hex');

/** a one-time signature for one upload into <root>/<module> */
export function uploadSignature(module: string) {
  const { cloudName, apiKey, apiSecret, root } = env();
  const params = { folder: `${root}/${module.replace(/[^a-z0-9-]/gi, '')}`, timestamp: Math.floor(Date.now() / 1000) };
  return { cloudName, apiKey, ...params, signature: signParams(params, apiSecret) };
}

/** the newest images in a module's folder (for the media library) */
export async function listImages(module: string, cursor?: string) {
  const { cloudName, apiKey, apiSecret, root } = env();
  const q = new URLSearchParams({ prefix: `${root}/${module}/`, max_results: '60', type: 'upload', direction: 'desc' });
  if (cursor) q.set('next_cursor', cursor);
  const r = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/resources/image/upload?${q}`, {
    headers: { Authorization: 'Basic ' + Buffer.from(`${apiKey}:${apiSecret}`).toString('base64') }, cache: 'no-store',
  });
  if (!r.ok) throw Object.assign(new Error(`Cloudinary: ${r.status}`), { status: 502 });
  const j = await r.json() as { resources: { secure_url: string; width: number; height: number; bytes: number; created_at: string; public_id: string }[]; next_cursor?: string };
  return { items: j.resources.map((x) => ({ url: x.secure_url, width: x.width, height: x.height, bytes: x.bytes, createdAt: x.created_at, id: x.public_id })), next: j.next_cursor || null };
}
