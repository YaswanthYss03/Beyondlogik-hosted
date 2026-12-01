// Admin · images (Cloudinary). GET ?module=insights lists the folder; POST { module } returns a one-time upload
// signature (the browser then uploads straight to Cloudinary). Every admin module can use this with its own folder.
import { checkWrite, json, readJson, requireAdmin, route, HttpError } from '@/lib/server/http';
import { listImages, uploadSignature } from '@/lib/server/cloudinary';

export const dynamic = 'force-dynamic';
const MODULES = new Set(['insights', 'sirpi']);
const mod = (m: unknown) => { const s = String(m || 'insights'); if (!MODULES.has(s)) throw new HttpError(400, 'unknown module'); return s; };

export const GET = route(async (req: Request) => {
  const p = new URL(req.url).searchParams;
  const m = mod(p.get('module'));
  await requireAdmin(m);
  return json(await listImages(m, p.get('cursor') || undefined));
});

export const POST = route(async (req: Request) => {
  checkWrite(req);
  const m = mod((await readJson<{ module?: string }>(req, 1024)).module);
  await requireAdmin(m);
  return json(uploadSignature(m));
});
