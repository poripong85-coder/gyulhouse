import { rm } from 'node:fs/promises';
import { FX, H, W } from '@/engine/scene.js';
import { run } from '@/lib/db';
import { cleanLeaf } from '@/lib/draw';
import { ownRoom, photoPath } from '@/lib/houses';
import { api, body, needUser, Oops, text } from '@/lib/http';
import type { Fx, RoomArt, Spot } from '@/lib/types';

type P = { id: string };
export const PATCH = api<P>(async (req, p) => {
  const { room } = ownRoom(p.id, (await needUser()).id), b = await body(req);
  if (room.status === 'drawing') throw new Oops(409, '그리는 중에는 고칠 수 없어요.');
  const name = text(b.name, 12) || room.name, memo = 'memo' in b ? text(b.memo, 300) : room.memo;
  let art = room.art;
  if (art && Array.isArray(b.spots)) {
    const a = JSON.parse(art) as RoomArt, n = (v: unknown, lo: number, hi: number) => Math.max(lo, Math.min(hi, Math.round(Number(v)) || 0));
    a.line = text(b.line, 200) || a.line; a.hint = text(b.hint, 200) || a.hint;
    a.spots = b.spots.slice(0, 10).map((s): Spot => { const q = (s || {}) as Record<string, unknown>, r = Array.isArray(q.r) ? q.r : [], x = n(r[0], 0, W - 6), y = n(r[1], 0, H - 6); return { name: text(q.name, 20) || '물건', say: text(q.say, 160), fx: Object.hasOwn(FX, String(q.fx)) ? q.fx as Fx : 'look', r: [x, y, n(r[2], 6, W - x), n(r[3], 6, H - y)] }; });
    art = JSON.stringify(a);
  }
  /* 현관문: 열리는 문짝 자리와 경첩 쪽 */
  if (art && room.kind === 'door' && Array.isArray(b.leaf)) art = JSON.stringify({ ...JSON.parse(art) as RoomArt, leaf: cleanLeaf(b.leaf), hinge: b.hinge === 'right' ? 'right' : 'left' });
  run('UPDATE rooms SET name=?, memo=?, art=? WHERE id=?', name, memo, art, room.id);
});
export const DELETE = api<P>(async (_req, p) => {
  const { room } = ownRoom(p.id, (await needUser()).id);
  /* 방을 지웠다 다시 만들어 그리기 횟수를 늘리지 못하게, AI로 그린 방은 새 사진으로만 바꿀 수 있어요. */
  if (room.attempts > 0) throw new Oops(409, '이미 그린 방은 지울 수 없어요. 대신 사진을 바꿔서 다시 그릴 수 있어요.');
  await rm(photoPath(room.id), { force: true }); run('DELETE FROM rooms WHERE id=? AND attempts=0', room.id);
});
