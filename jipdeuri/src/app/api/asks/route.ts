import { newId } from '@/lib/auth';
import { asksOf } from '@/lib/asks';
import { run } from '@/lib/db';
import { api, body, limit, needUser, Oops, text } from '@/lib/http';

export const POST = api(async req => {
  const u = await needUser(), b = await body(req), msg = text(b.body, 1000), kind = b.kind === 'idea' ? 'idea' : 'q';
  if (msg.length < 2) throw new Oops(400, '내용을 적어 주세요.');
  limit('ask:' + u.id, 10, 36e5);
  run('INSERT INTO asks(id,user_id,kind,body,created) VALUES(?,?,?,?,?)', newId(), u.id, kind, msg, Date.now());
  return asksOf(u.id);
});
