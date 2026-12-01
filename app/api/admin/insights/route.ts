// Admin · Insights: GET every insight (drafts too), POST creates one.
import { checkWrite, json, readJson, requireAdmin, route } from '@/lib/server/http';
import { adminListInsights, createInsight } from '@/lib/server/insights';

export const dynamic = 'force-dynamic';

export const GET = route(async () => { await requireAdmin('insights'); return json({ insights: await adminListInsights() }); });

export const POST = route(async (req: Request) => {
  checkWrite(req);
  const s = await requireAdmin('insights');
  return json({ insight: await createInsight(await readJson(req), s) }, 201);
});
