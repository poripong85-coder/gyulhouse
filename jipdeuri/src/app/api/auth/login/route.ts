import { checkPw, startSession } from '@/lib/auth';
import { one } from '@/lib/db';
import { api, body, ip, limit, Oops, text } from '@/lib/http';

export const POST = api(async req => {
  const b = await body(req), email = text(b.email, 200).toLowerCase(), pw = typeof b.password === 'string' ? b.password.slice(0, 200) : '';
  limit('login:' + email, 8, 15 * 60e3); limit('loginip:' + ip(req), 40, 15 * 60e3);
  const u = one<{ id: string; pw: string }>('SELECT id,pw FROM users WHERE email=?', email);
  if (!u || !(await checkPw(pw, u.pw))) throw new Oops(401, '이메일이나 비밀번호가 맞지 않아요.');
  await startSession(u.id);
});
