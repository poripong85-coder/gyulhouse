import { newId } from '@/lib/auth';
import { all, one, run } from '@/lib/db';
import { bySlug } from '@/lib/houses';
import { me } from '@/lib/auth';
import { api, body, ip, limit, needUser, Oops, text } from '@/lib/http';

export const POST = api(async req => {
  const b = await body(req), h = bySlug(String(b.slug), (await me())?.id); if (!h) throw new Oops(404, '집을 찾지 못했어요.');
  if (h.house.taste) throw new Oops(409, '맛보기 집에는 방명록이 없어요.');
  limit('note:' + ip(req), 5, 10 * 60e3); limit('notes:' + h.house.id, 200, 36e5);
  const name = text(b.name, 12), msg = text(b.body, 200); if (!name || !msg) throw new Oops(400, '이름과 한마디를 적어 주세요.');
  run('INSERT INTO notes VALUES(?,?,?,?,?)', newId(), h.house.id, name, msg, Date.now());
  return all('SELECT id,name,body,created FROM notes WHERE house_id=? ORDER BY created DESC LIMIT 100', h.house.id);
});
export const DELETE = api(async req => {
  const u = await needUser(), id = String((await body(req)).id);
  if (!one('SELECT n.id FROM notes n JOIN houses h ON h.id=n.house_id WHERE n.id=? AND h.user_id=?', id, u.id)) throw new Oops(404, '글을 찾지 못했어요.');
  run('DELETE FROM notes WHERE id=?', id);
});
