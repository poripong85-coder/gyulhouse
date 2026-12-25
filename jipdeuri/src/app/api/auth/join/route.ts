import { hashPw, newId, startSession } from '@/lib/auth';
import { one, run } from '@/lib/db';
import { api, body, ip, limit, Oops, text } from '@/lib/http';

export const POST = api(async req => {
  limit('join:' + ip(req), 10, 36e5);
  const b = await body(req), email = text(b.email, 200).toLowerCase(), name = text(b.name, 20), pw = typeof b.password === 'string' ? b.password : '';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new Oops(400, '이메일 주소를 확인해 주세요.');
  if (!name) throw new Oops(400, '이름이나 별명을 적어 주세요.');
  if (pw.length < 8 || pw.length > 200) throw new Oops(400, '비밀번호는 8자 이상으로 정해 주세요.');
  if (b.agree !== true) throw new Oops(400, '이용약관과 개인정보 안내에 동의해 주세요.');
  const taken = () => new Oops(409, '이미 가입한 이메일이에요. 로그인해 주세요.');
  if (one('SELECT id FROM users WHERE email=?', email)) throw taken();
  const id = newId(), hash = await hashPw(pw);
  if (!run('INSERT OR IGNORE INTO users VALUES(?,?,?,?,?)', id, email, name, hash, Date.now())) throw taken();
  await startSession(id);
});
