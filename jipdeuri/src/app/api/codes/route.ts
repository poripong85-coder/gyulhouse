import { redeem, tidy } from '@/lib/codes';
import { api, body, ip, limit, needUser, Oops } from '@/lib/http';

export const POST = api(async req => {
  const u = await needUser(), b = await body(req); limit('code:' + u.id, 10, 15 * 60e3); limit('code-ip:' + ip(req), 40, 15 * 60e3);
  if (b.agree !== true) throw new Oops(400, '취소와 환불 안내를 확인하고 동의해 주세요.');
  return { house: redeem(tidy(b.code), u.id) };
});
