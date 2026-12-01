/** Small helpers for the API route handlers (server only). */
import { NextResponse } from 'next/server';
import { canAdmin, getSession, type AdminModule, type Session } from './session';

export class HttpError extends Error { constructor(public status: number, message: string) { super(message); } }

export const json = (data: unknown, status = 200) => NextResponse.json(data, { status, headers: { 'Cache-Control': 'no-store' } });

/** wraps a handler: HttpErrors (and errors with .status) become JSON errors, anything else a logged 500 */
export function route<A extends unknown[]>(fn: (...a: A) => Promise<Response>) {
  return async (...a: A): Promise<Response> => {
    try { return await fn(...a); }
    catch (e) {
      const status = (e as { status?: number }).status || 500;
      if (status >= 500 && status !== 503) console.error('[api]', e);
      return json({ error: status === 500 ? 'something went wrong on our side' : (e as Error).message }, status);
    }
  };
}

/** state-changing requests: JSON only, and from this site (blocks other sites posting with a visitor's cookie) */
export function checkWrite(req: Request) {
  const origin = req.headers.get('origin');
  const host = req.headers.get('x-forwarded-host') || req.headers.get('host');
  if (origin && host && new URL(origin).host !== host) throw new HttpError(403, 'cross-site request refused');
  if (req.method !== 'DELETE' && !/application\/json/.test(req.headers.get('content-type') || '')) throw new HttpError(415, 'JSON expected');
}

export async function readJson<T = Record<string, unknown>>(req: Request, max = 512 * 1024): Promise<T> {
  const text = await req.text();
  if (text.length > max) throw new HttpError(413, 'too large');
  try { return (text ? JSON.parse(text) : {}) as T; } catch { throw new HttpError(400, 'invalid JSON'); }
}

export async function requireUser(): Promise<Session> {
  const s = await getSession();
  if (!s) throw new HttpError(401, 'please sign in');
  return s;
}

export async function requireAdmin(module: AdminModule): Promise<Session> {
  const s = await requireUser();
  if (!(await canAdmin(s, module))) throw new HttpError(403, 'your account has no access to this');
  return s;
}

/** per-process rate limit: `cost` tokens from a bucket refilled at `perMinute` */
const GB = globalThis as unknown as { __blBuckets?: Map<string, { t: number; at: number }> };
const buckets = (GB.__blBuckets ??= new Map());
export function rateLimit(key: string, perMinute = 20, burst = 10) {
  const now = Date.now() / 1000;
  const b = buckets.get(key) || { t: burst, at: now };
  b.t = Math.min(burst, b.t + (now - b.at) * (perMinute / 60)); b.at = now;
  if (b.t < 1) { buckets.set(key, b); throw new HttpError(429, 'slow down a little'); }
  b.t -= 1; buckets.set(key, b);
  if (buckets.size > 5000) buckets.clear();
}
