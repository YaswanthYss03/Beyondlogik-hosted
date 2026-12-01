/**
 * The read-only tools Beyondlogik offers AI agents: the MCP server (/mcp, lib/server/mcp.ts) lists them, and
 * components/WebMcp.tsx registers the same tools with in-browser agents (WebMCP), which call /mcp to run them.
 * Their implementations: callTool in lib/server/agent.ts. No dependencies (it is shipped to the browser too).
 */
export interface AgentTool { name: string; title: string; description: string; inputSchema: Record<string, unknown> }
export const TOOLS: AgentTool[] = [
  { name: 'search_insights', title: 'Search Insights',
    description: 'Search Beyondlogik Insights, articles on AI, security, the web and technology in society. Returns matching articles with title, date, topic, summary and link; use get_insight to read one.',
    inputSchema: { type: 'object', properties: { query: { type: 'string', description: 'Words to look for, e.g. "agentic AI" or "UPI"' }, limit: { type: 'integer', minimum: 1, maximum: 20, description: 'How many results (default 5)' } }, required: ['query'], additionalProperties: false } },
  { name: 'get_insight', title: 'Read an insight',
    description: 'The full text of one Beyondlogik Insights article, as Markdown, by its slug (the last part of its address, e.g. "upi-25-billion-payments").',
    inputSchema: { type: 'object', properties: { slug: { type: 'string', description: 'The article slug' } }, required: ['slug'], additionalProperties: false } },
  { name: 'list_products', title: 'List products',
    description: 'All Beyondlogik products (the Enterprise Intelligence System, Craveo, Calcubill, RedHander and more) with what each does and its categories.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'get_contact_details', title: 'Contact details',
    description: 'How to reach Beyondlogik: email, the phone numbers of the Coimbatore and Madurai offices, the contact form for demos and pilots, and social profiles.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false } },
  { name: 'list_sirpi_problems', title: 'Sirpi contest problems',
    description: 'Problems posted to the Sirpi Stupid Problem Prize (a monthly contest where people post everyday problems and vote; Beyondlogik builds a fix for the winner), ranked by votes, with the contest\'s dates and prize.',
    inputSchema: { type: 'object', properties: { month: { type: 'string', pattern: '^\\d{4}-\\d{2}$', description: 'Month as YYYY-MM (default: this month)' }, limit: { type: 'integer', minimum: 1, maximum: 50, description: 'How many (default 10)' } }, additionalProperties: false } },
  { name: 'get_page', title: 'Read a page',
    description: 'Any page of beyondlogik.com as Markdown, by its path, e.g. "/", "/products", "/services", "/about-us", "/studio", "/privacy-policy".',
    inputSchema: { type: 'object', properties: { path: { type: 'string', description: 'The page path, starting with /' } }, required: ['path'], additionalProperties: false } },
];
