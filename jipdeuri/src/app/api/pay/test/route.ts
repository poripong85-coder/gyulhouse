import { mayTest } from '@/lib/auth';
import { one } from '@/lib/db';
import { api, body, needUser, Oops } from '@/lib/http';
import { settle } from '@/lib/pay';

export const POST = api(async req => {
  if (!(await mayTest())) throw new Oops(404, '없는 주소예요.');
  const u = await needUser(), id = String((await body(req)).orderId);
  if (!one('SELECT id FROM orders WHERE id=? AND user_id=?', id, u.id)) throw new Oops(404, '주문을 찾지 못했어요.');
  return { house: settle(id, 'test', 'test') };
});
