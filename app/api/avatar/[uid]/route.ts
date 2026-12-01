// A person's avatar as an SVG image (/api/avatar/<uid>?v=<version>). The version in the address changes whenever they
// save a new one, so a versioned address can be cached for good. Without a saved avatar: a stable default one.
import { avatarSvg, randomAvatar } from '@/lib/avatar';
import { route } from '@/lib/server/http';
import { findUser, seedOf } from '@/lib/server/users';

export const dynamic = 'force-dynamic';

export const GET = route(async (req: Request, { params }: { params: Promise<{ uid: string }> }) => {
  const uid = decodeURIComponent((await params).uid).slice(0, 128);
  const u = await findUser(uid).catch(() => null);
  const v = new URL(req.url).searchParams.get('v');
  const current = !!u?.avatar && v === String(u.avatar.v);
  return new Response(avatarSvg(u?.avatar?.cfg || randomAvatar(seedOf(uid))), {
    headers: {
      'Content-Type': 'image/svg+xml; charset=utf-8',
      'Cache-Control': current ? 'public, max-age=31536000, immutable' : 'public, max-age=300',
      'X-Content-Type-Options': 'nosniff',
      'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'",
    },
  });
});
