// Admin · Insights settings: topics, default author, the featured (highlighted) insight.
import { checkWrite, json, readJson, requireAdmin, route } from '@/lib/server/http';
import { getSettings, saveSettings } from '@/lib/server/insights';

export const dynamic = 'force-dynamic';

export const GET = route(async () => { await requireAdmin('insights'); return json({ settings: await getSettings() }); });

export const PUT = route(async (req: Request) => {
  checkWrite(req);
  await requireAdmin('insights');
  return json({ settings: await saveSettings(await readJson(req)) });
});
