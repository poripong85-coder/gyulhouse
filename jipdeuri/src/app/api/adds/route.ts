import { bankAdd, cancelAdd, dropAdd, kakaoAdd } from '@/lib/adds';
import { mayKakao } from '@/lib/auth';
import { one } from '@/lib/db';
import { api, body, limit, needUser, onPhone, Oops, text } from '@/lib/http';
import { bankAccount } from '@/lib/site';

/* 입금 확인을 기다리는 화면이 물어봐요. */
export const GET = api(async req => ({ waiting: !!one("SELECT 1 FROM adds WHERE id=? AND user_id=? AND status='pending'", new URL(req.url).searchParams.get('id') || '', (await needUser()).id) }));
export const POST = api(async req => {
  const u = await needUser(), b = await body(req); limit('add:' + u.id, 30, 36e5);
  if (b.do === 'drop') { dropAdd(String(b.id), u.id); return; }
  if (b.do === 'cancel') { await cancelAdd(String(b.id), u.id); return; }
  if (b.agree !== true) throw new Oops(400, '취소와 환불 안내를 확인하고 동의해 주세요.');
  if (b.pay === 'kakao') { if (!(await mayKakao())) throw new Oops(503, '아직 카카오페이를 준비하고 있어요.'); return { url: await kakaoAdd(u.id, b, onPhone(req)) }; }
  if (!bankAccount()) throw new Oops(503, '아직 신청을 받을 준비를 하고 있어요.');
  const payer = text(b.payer, 20).replace(/\s+/g, ' '); if (!payer) throw new Oops(400, '입금하실 분의 이름을 적어 주세요.');
  return { id: bankAdd(u.id, b, payer) };
});
