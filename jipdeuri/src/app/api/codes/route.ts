import { redeem, renew, tidy } from '@/lib/codes';
import { one } from '@/lib/db';
import { api, body, ip, limit, needUser, Oops } from '@/lib/http';

export const POST = api(async req => {
  const u = await needUser(), b = await body(req); limit('code:' + u.id, 10, 15 * 60e3); limit('code-ip:' + ip(req), 40, 15 * 60e3);
  if (typeof b.house === 'string') { renew(tidy(b.code), b.house, u.id); return { expires: one<{ expires: number }>('SELECT expires FROM houses WHERE id=?', b.house)!.expires }; }
  if (b.agree !== true) throw new Oops(400, '취소와 환불 안내를 확인하고 동의해 주세요.');
  return { house: redeem(tidy(b.code), u.id) };
});
