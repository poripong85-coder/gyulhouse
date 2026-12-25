import { api, needUser } from '@/lib/http';
import { all } from '@/lib/db';
import { dropPhoto } from '@/lib/houses';
import { cancel } from '@/lib/pay';
export const POST = api<{ id: string }>(async (_req, p) => {
  const u = await needUser(); await cancel(p.id, u.id);
  /* 취소한 집의 사진은 남기지 않아요. */
  for (const r of all<{ id: string }>('SELECT r.id FROM rooms r JOIN houses h ON h.id=r.house_id WHERE h.order_id=? AND h.user_id=?', p.id, u.id)) await dropPhoto(r.id);
});
