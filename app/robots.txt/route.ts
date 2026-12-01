// /robots.txt: everything public may be crawled; the admin, the APIs and the preview pages may not.
// Content-Signal (contentsignals.org) says how the content may be used once it is fetched:
//   search=yes    search engines may index it and show it in results (with links)
//   ai-input=yes  AI assistants may use it to answer a question in the moment (grounding, with a link back)
//   ai-train=no   it may not be used to train or fine-tune AI models
// These are a policy choice: change the values here if that changes.
import { abs, SITE_URL } from '@/lib/seo';

export const dynamic = 'force-static';

export function GET() {
  const body = [
    'User-Agent: *',
    'Content-Signal: search=yes, ai-input=yes, ai-train=no',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /api/',
    'Disallow: /md/',
    'Disallow: /insights-preview',
    'Disallow: /studio/prize-preview',
    '',
    `Host: ${SITE_URL}`,
    `Sitemap: ${abs('/sitemap.xml')}`,
    '',
  ].join('\n');
  return new Response(body, { headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600' } });
}
