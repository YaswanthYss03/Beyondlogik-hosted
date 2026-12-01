// /mcp: the site's read-only MCP server for AI agents (Streamable HTTP, JSON-RPC over POST). See lib/server/mcp.ts.
import { mcpGet, mcpOptions, mcpPost } from '@/lib/server/mcp';

export const dynamic = 'force-dynamic';
export const POST = mcpPost;
export const GET = mcpGet;
export const OPTIONS = mcpOptions;
