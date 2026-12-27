import { spendReset, startSession } from '@/lib/auth';
import { api, body, ip, limit, Oops } from '@/lib/http';

export const POST = api(async req => {
  limit('reset:' + ip(req), 20, 36e5);
  const b = await body(req), pw = typeof b.password === 'string' ? b.password : '';
  if (pw.length < 8 || pw.length > 200) throw new Oops(400, '비밀번호는 8자 이상으로 정해 주세요.');
  const id = await spendReset(String(b.token), pw); if (!id) throw new Oops(410, '이미 썼거나 시간이 지난 링크예요. 로그인 화면에서 다시 받아 주세요.');
  await startSession(id);
});
