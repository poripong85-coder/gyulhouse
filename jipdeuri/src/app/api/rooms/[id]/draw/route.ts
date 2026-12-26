import { run } from '@/lib/db';
import { drawRoom } from '@/lib/draw';
import { ownRoom } from '@/lib/houses';
import { api, body, limit, needUser, Oops } from '@/lib/http';
import { aiReady, ATTEMPTS_PER_ROOM, DRAWS_PER_ROOM } from '@/lib/site';

export const POST = api<{ id: string }>(async (req, p) => {
  const u = await needUser(), { room } = ownRoom(p.id, u.id), mode = (await body(req)).mode === 'ai' ? 'ai' : 'pixel', ai = mode === 'ai' ? 1 : 0;
  limit('draw:' + u.id, 60, 36e5);
  if (!room.photo) throw new Oops(409, '사진을 먼저 올려 주세요.');
  if (ai && !aiReady()) throw new Oops(503, 'AI 그림은 아직 준비 중이에요.');
  if (ai && (room.draws >= DRAWS_PER_ROOM || room.attempts >= ATTEMPTS_PER_ROOM)) throw new Oops(409, `한 공간은 ${DRAWS_PER_ROOM}번까지 그릴 수 있어요. 말과 물건은 언제든 고칠 수 있어요.`);
  /* 두 번 눌러도 한 번만, 결제가 살아 있을 때만 시작해요. */
  const ok = run("UPDATE rooms SET status='drawing', error='', attempts=attempts+?, started=? WHERE id=? AND status<>'drawing' AND EXISTS(SELECT 1 FROM houses h JOIN orders o ON o.id=h.order_id WHERE h.id=rooms.house_id AND o.status='paid')", ai, Date.now(), room.id);
  if (!ok) throw new Oops(409, '이미 그리고 있어요.');
  void drawRoom(room.id, mode);
});
