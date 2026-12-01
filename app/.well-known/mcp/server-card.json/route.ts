// /.well-known/mcp/server-card.json: the MCP Server Card at its well-known address (same card as /mcp/server-card).
import { discoveryResponse, serverCard } from '@/lib/server/mcp';

const send = (req: Request) => discoveryResponse(req, serverCard(), 'application/mcp-server-card+json');
export const GET = send;
export const OPTIONS = send;
