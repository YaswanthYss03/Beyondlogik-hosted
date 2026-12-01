// /.well-known/ai-catalog.json: what AI agents can use on this domain (AI Catalog 0.9): the MCP server card.
import { aiCatalog, discoveryResponse } from '@/lib/server/mcp';

const send = (req: Request) => discoveryResponse(req, aiCatalog(), 'application/ai-catalog+json');
export const GET = send;
export const OPTIONS = send;
