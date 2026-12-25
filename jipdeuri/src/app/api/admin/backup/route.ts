import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { backup, db } from '@/lib/db';
import { api, needAdmin, Oops } from '@/lib/http';

export const GET = api(async () => {
  await needAdmin(); db(); const f = backup(true); if (!f) throw new Oops(500, '백업을 만들지 못했어요.');
  return new Response(new Uint8Array(await readFile(f)), { headers: { 'Content-Type': 'application/octet-stream', 'Content-Disposition': `attachment; filename="jipdeuri-${path.basename(f)}"`, 'Cache-Control': 'private, no-store' } });
});
