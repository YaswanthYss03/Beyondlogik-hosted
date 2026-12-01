/**
 * The site's MCP server (Model Context Protocol, Streamable HTTP transport, stateless): read-only tools for AI agents,
 * defined in ./agent.ts. Served at /mcp (app/mcp/route.ts). Its Server Card (MCP SEP-2127) is at /mcp/server-card and
 * /.well-known/mcp/server-card.json, and /.well-known/ai-catalog.json lists it.
 */
import { createHash } from 'node:crypto';
import { abs } from '@/lib/seo';
import { callTool, TOOLS } from './agent';
import { rateLimit } from './http';

export const MCP_VERSION = '1.0.0';
/** protocol versions this server speaks, newest first */
export const PROTOCOLS = ['2025-11-25', '2025-06-18', '2025-03-26'];

export const serverCard = () => ({
  $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
  name: 'com.beyondlogik/website',
  version: MCP_VERSION,
  title: 'Beyondlogik',
  description: 'Read-only tools for Beyondlogik: products, Insights articles, contact details and Sirpi problems.',
  websiteUrl: abs('/'),
  icons: [{ src: abs('/brand/logo-mark-192.png'), mimeType: 'image/png', sizes: ['192x192'] }],
  remotes: [{ type: 'streamable-http', url: abs('/mcp'), supportedProtocolVersions: PROTOCOLS }],
  _meta: {
    'com.beyondlogik/capabilities': { tools: { listChanged: false } },
    'com.beyondlogik/tools': TOOLS.map((t) => ({ name: t.name, title: t.title, description: t.description })),
    'com.beyondlogik/authentication': 'none',
    'com.beyondlogik/llms-txt': abs('/llms.txt'),
  },
});

export const aiCatalog = () => ({
  specVersion: '0.9',
  host: { displayName: 'Beyondlogik', identifier: 'beyondlogik.com', documentationUrl: abs('/llms.txt'), logoUrl: abs('/brand/logo-mark-192.png') },
  entries: [{
    identifier: 'urn:air:beyondlogik.com:website:mcp',
    type: 'application/mcp-server-card+json',
    url: abs('/mcp/server-card'),
    displayName: 'Beyondlogik website',
    description: 'Read-only MCP tools: products, Insights articles, contact details and the Sirpi contest.',
  }],
});

/** a public, cacheable JSON document with the CORS and ETag headers discovery documents need */
export function discoveryResponse(req: Request, data: unknown, type: string) {
  const body = JSON.stringify(data, null, 2);
  const etag = `"${createHash('sha1').update(body).digest('base64url').slice(0, 27)}"`;
  const headers = {
    'Content-Type': type,
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET',
    'Access-Control-Allow-Headers': 'Content-Type, If-None-Match',
    'Access-Control-Expose-Headers': 'ETag',
    'Cache-Control': 'public, max-age=3600',
    ETag: etag,
  };
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  const match = req.headers.get('if-none-match');
  if (match && match.split(',').some((t) => t.trim().replace(/^W\//, '') === etag)) return new Response(null, { status: 304, headers });
  return new Response(body, { headers });
}

// ── the JSON-RPC endpoint ──
type Id = string | number | null;
interface RpcMessage { jsonrpc?: string; id?: Id; method?: unknown; params?: Record<string, unknown> }
const ok = (id: Id, result: unknown) => ({ jsonrpc: '2.0', id, result });
const fail = (id: Id, code: number, message: string) => ({ jsonrpc: '2.0', id, error: { code, message } });

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Session-Id, Last-Event-ID',
  'Access-Control-Expose-Headers': 'MCP-Protocol-Version',
  'Cache-Control': 'no-store',
};
const reply = (data: unknown, status = 200) => new Response(data === null ? null : JSON.stringify(data), { status, headers: { ...CORS, ...(data === null ? {} : { 'Content-Type': 'application/json' }) } });

const INSTRUCTIONS = 'Beyondlogik is an IT and AI company in Coimbatore and Madurai, India. These read-only tools describe its products, services and contact details, search and read its Insights articles, and show the monthly Sirpi Stupid Problem Prize. Use get_page for any page of the site as Markdown.';

async function handle(m: RpcMessage, origin: string): Promise<object | null> {
  const id = m.id ?? null;
  const isNotification = m.id === undefined;
  if (m.jsonrpc !== '2.0' || typeof m.method !== 'string') return isNotification ? null : fail(id, -32600, 'Invalid request');
  if (isNotification) return null; // notifications/initialized, notifications/cancelled …: nothing to do
  const p = m.params || {};
  switch (m.method) {
    case 'initialize': {
      const asked = typeof p.protocolVersion === 'string' ? p.protocolVersion : '';
      return ok(id, {
        protocolVersion: PROTOCOLS.includes(asked) ? asked : PROTOCOLS[0],
        capabilities: { tools: { listChanged: false } },
        serverInfo: { name: 'beyondlogik', title: 'Beyondlogik', version: MCP_VERSION, websiteUrl: abs('/') },
        instructions: INSTRUCTIONS,
      });
    }
    case 'ping': return ok(id, {});
    case 'tools/list':
      return ok(id, { tools: TOOLS.map((t) => ({ ...t, annotations: { title: t.title, readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } })) });
    case 'tools/call': {
      const name = typeof p.name === 'string' ? p.name : '';
      if (!TOOLS.some((t) => t.name === name)) return fail(id, -32602, `Unknown tool: ${name}`);
      const args = p.arguments && typeof p.arguments === 'object' && !Array.isArray(p.arguments) ? (p.arguments as Record<string, unknown>) : {};
      try {
        const r = await callTool(name, args, origin);
        return ok(id, { content: [{ type: 'text', text: r.text }], ...(r.data !== undefined ? { structuredContent: r.data } : {}), isError: !!r.isError });
      } catch (e) {
        console.error('[mcp]', name, e);
        return ok(id, { content: [{ type: 'text', text: 'The tool failed on our side. Please try again later.' }], isError: true });
      }
    }
  }
  return fail(id, -32601, `Method not found: ${m.method}`);
}

export async function mcpPost(req: Request) {
  const ip = (req.headers.get('x-forwarded-for') || '').split(',')[0].trim() || req.headers.get('x-real-ip') || 'local';
  try { rateLimit('mcp:' + ip, 60, 30); } catch { return reply(fail(null, -32000, 'Too many requests, slow down a little'), 429); }
  const text = await req.text();
  if (text.length > 64 * 1024) return reply(fail(null, -32600, 'Request too large'), 413);
  let msg: unknown;
  try { msg = JSON.parse(text); } catch { return reply(fail(null, -32700, 'Parse error'), 400); }
  const origin = new URL(req.url).origin;
  if (Array.isArray(msg)) { // batches (protocol 2025-03-26)
    if (!msg.length || msg.length > 20) return reply(fail(null, -32600, 'Invalid request'), 400);
    const out = (await Promise.all(msg.map((x) => handle((x || {}) as RpcMessage, origin)))).filter(Boolean);
    return out.length ? reply(out) : reply(null, 202);
  }
  const out = await handle((msg || {}) as RpcMessage, origin);
  return out ? reply(out) : reply(null, 202);
}

/** GET (a server-to-client event stream) is not offered: this server only answers requests */
export const mcpGet = () => new Response(JSON.stringify(fail(null, -32000, 'Method not allowed: send JSON-RPC requests with POST. Server card: ' + abs('/mcp/server-card'))), {
  status: 405, headers: { ...CORS, Allow: 'POST, OPTIONS', 'Content-Type': 'application/json' },
});
export const mcpOptions = () => new Response(null, { status: 204, headers: CORS });
