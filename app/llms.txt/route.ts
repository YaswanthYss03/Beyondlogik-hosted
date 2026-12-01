// /llms.txt (llmstxt.org): a summary of Beyondlogik for AI agents, linking the Markdown version of each key page.
import { llmsTxt } from '@/lib/server/agent';

export const revalidate = 3600;

export async function GET() {
  return new Response(await llmsTxt(), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=3600', 'Access-Control-Allow-Origin': '*' },
  });
}
