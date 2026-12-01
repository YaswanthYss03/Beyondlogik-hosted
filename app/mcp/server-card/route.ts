// /mcp/server-card: the MCP Server Card (SEP-2127) of /mcp; also at /.well-known/mcp/server-card.json.
import { discoveryResponse, serverCard } from '@/lib/server/mcp';

const send = (req: Request) => discoveryResponse(req, serverCard(), 'application/mcp-server-card+json');
export const GET = send;
export const OPTIONS = send;
