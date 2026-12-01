// Admin · copy the Markdown posts in content/insights into the database (existing addresses are skipped).
import { checkWrite, json, requireAdmin, route } from '@/lib/server/http';
import { importFromFiles } from '@/lib/server/insights';

export const dynamic = 'force-dynamic';

export const POST = route(async (req: Request) => {
  checkWrite(req);
  return json(await importFromFiles(await requireAdmin('insights')));
});
