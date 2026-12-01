/**
 * Runs before the pages (Next.js 16 proxy, formerly middleware). For AI agents:
 *  - /products.md, /index.md …           → the page as Markdown (app/md)
 *  - any page asked for with Accept: text/markdown (preferred over text/html) → the same Markdown at the same address
 *  - every page answer carries an RFC 8288 Link header to its Markdown version and to /llms.txt
 * Everything else passes through untouched. No database or server modules here: it runs on every page request.
 */
import { NextResponse, type NextRequest } from 'next/server';
import { hasMarkdown, mdPath } from '@/lib/agent-paths';

/** the q-value a client gives a media type in its Accept header (0 when it is not listed) */
function quality(accept: string, type: string) {
  for (const part of accept.toLowerCase().split(',')) {
    const [t, ...params] = part.trim().split(';');
    if (t.trim() !== type) continue;
    const q = params.map((p) => p.trim()).find((p) => p.startsWith('q='));
    const n = q ? Number(q.slice(2)) : 1;
    return Number.isFinite(n) ? n : 1;
  }
  return 0;
}
/** an agent that would rather have Markdown than HTML (browsers never list text/markdown) */
const wantsMarkdown = (accept: string | null) => {
  if (!accept) return false;
  const md = quality(accept, 'text/markdown');
  return md > 0 && md >= quality(accept, 'text/html');
};

const toMd = (req: NextRequest, page: string) => {
  const url = req.nextUrl.clone();
  url.pathname = page === '/' ? '/md' : '/md' + page;
  return url;
};

export function proxy(req: NextRequest) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return NextResponse.next();
  const path = req.nextUrl.pathname;

  if (path.endsWith('.md')) {
    const page = path === '/index.md' ? '/' : path.slice(0, -3);
    return NextResponse.rewrite(toMd(req, page));
  }
  if (!hasMarkdown(path)) return NextResponse.next();

  if (wantsMarkdown(req.headers.get('accept'))) {
    // same address as the HTML page: app/md marks the answer private, so a shared cache never serves it to a browser
    const headers = new Headers(req.headers);
    headers.set('x-bl-negotiated', '1');
    return NextResponse.rewrite(toMd(req, path), { request: { headers } }); // app/md adds Vary: Accept
  }
  const res = NextResponse.next();
  res.headers.set('Link', `<${mdPath(path)}>; rel="alternate"; type="text/markdown", </llms.txt>; rel="describedby"; type="text/plain"`);
  return res;
}

export const config = {
  // pages and *.md only: not the APIs, the admin, Next's own files, static files (anything else with a dot) or /md itself
  matcher: ['/((?!api/|_next/|admin|mcp|md(?:/|$)|\\.well-known/)(?:[^.]*|[^.]*\\.md))'],
};
