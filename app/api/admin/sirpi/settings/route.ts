// Admin · Sirpi contest settings: PUT { prizeType?, cashAmount?, goody?, postLimit?, voteLimit?, shareBonus?, winner?: { month, problemId | null } }.
import { checkWrite, json, readJson, requireAdmin, route } from '@/lib/server/http';
import { saveSirpiSettings } from '@/lib/server/sirpi';

export const dynamic = 'force-dynamic';

export const PUT = route(async (req: Request) => {
  checkWrite(req);
  await requireAdmin('sirpi');
  return json({ settings: await saveSirpiSettings(await readJson(req, 4096)) });
});
