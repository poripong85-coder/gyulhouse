import { readFile, writeFile } from 'node:fs/promises';
import { run } from '@/lib/db';
import { ownRoom, photoPath } from '@/lib/houses';
import { api, limit, needUser, Oops } from '@/lib/http';
import { cleanPhoto } from '@/lib/photo';

type P = { id: string };
export const GET = api<P>(async (_req, p) => {
  const { room } = ownRoom(p.id, (await needUser()).id); if (!room.photo) throw new Oops(404, '사진을 이미 지웠어요.');
  return new Response(new Uint8Array(await readFile(photoPath(room.id))), { headers: { 'Content-Type': 'image/jpeg', 'Cache-Control': 'private, no-store' } });
});
export const POST = api<P>(async (req, p) => {
  const u = await needUser(), { room } = ownRoom(p.id, u.id); limit('photo:' + u.id, 60, 36e5);
  if (room.status === 'drawing') throw new Oops(409, '그리는 중에는 사진을 바꿀 수 없어요.');
  const { jpg } = await cleanPhoto(req); await writeFile(photoPath(room.id), jpg); run('UPDATE rooms SET photo=1 WHERE id=?', room.id);
});
