// The Markdown version of a page, for AI agents: /products.md, /index.md, or any page asked for with
// Accept: text/markdown (proxy.ts rewrites both here). Built in lib/server/agent.ts from the same data as the pages.
import type { NextRequest } from 'next/server';
import { pageMarkdown } from '@/lib/server/agent';
import { abs } from '@/lib/seo';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest, { params }: { params: Promise<{ path?: string[] }> }) {
  const { path = [] } = await params;
  const page = path.length === 0 || (path.length === 1 && path[0] === 'index') ? '/' : '/' + path.map(encodeURIComponent).join('/');
  let md: string | null = null;
  try { md = await pageMarkdown(page, req.nextUrl.origin, req.nextUrl.search); }
  catch (e) { console.error('[md]', page, e); }
  const headers: Record<string, string> = {
    'Content-Type': 'text/markdown; charset=utf-8',
    Vary: 'Accept',
    'X-Content-Type-Options': 'nosniff',
    'Access-Control-Allow-Origin': '*',
  };
  if (!md) return new Response(`# Page not found\n\nThere is no page at ${page}. Start from ${abs('/llms.txt')}.\n`, { status: 404, headers: { ...headers, 'Cache-Control': 'no-store' } });
  return new Response(md.trim() + '\n', {
    headers: {
      ...headers,
      // the HTML page is the one to index; this is the same content in another format
      Link: `<${abs(page)}>; rel="canonical", </llms.txt>; rel="describedby"; type="text/plain"`,
      // at /page.md it can be cached anywhere; at the page's own address (Accept: text/markdown) only by the agent
      'Cache-Control': req.headers.get('x-bl-negotiated') ? 'private, max-age=300' : 'public, max-age=300, stale-while-revalidate=3600',
      'X-Markdown-Tokens': String(Math.ceil(md.length / 4)),
    },
  });
}
