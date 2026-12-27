import { mayKakao, mayTest } from '@/lib/auth';
import { refundCoins, startCharge } from '@/lib/coins';
import { one } from '@/lib/db';
import { api, body, limit, needUser, onPhone, Oops, text } from '@/lib/http';
import { bankAccount, kakaoCoins } from '@/lib/site';
import { askCharge, balance, buy, dropCharge, giveBack, testCharge } from '@/lib/wallet';

/* 충전을 기다리는 화면이 물어봐요. */
export const GET = api(async req => {
  const u = await needUser(), c = one<{ status: string }>('SELECT status FROM charges WHERE id=? AND user_id=?', new URL(req.url).searchParams.get('id') || '', u.id);
  return { status: c?.status ?? null, balance: balance(u.id) };
});
export const POST = api(async req => {
  const u = await needUser(), b = await body(req); limit('shop:' + u.id, 120, 36e5);
  if (b.do === 'charge' && b.pay === 'kakao') {
    if (!kakaoCoins() || !(await mayKakao())) throw new Oops(503, '아직 카카오페이를 준비하고 있어요.');
    if (b.agree !== true) throw new Oops(400, '충전과 환불 안내를 확인하고 동의해 주세요.');
    return { url: await startCharge(u.id, b.amount, onPhone(req)) };
  }
  if (b.do === 'refund') return { sent: await refundCoins(u.id), balance: balance(u.id) };
  if (b.do === 'charge') {
    if (!bankAccount()) throw new Oops(503, '아직 충전을 준비하고 있어요.');
    if (b.agree !== true) throw new Oops(400, '충전과 환불 안내를 확인하고 동의해 주세요.');
    const payer = text(b.payer, 20).replace(/\s+/g, ' '); if (!payer) throw new Oops(400, '입금하실 분의 이름을 적어 주세요.');
    return { id: askCharge(u.id, b.amount, payer) };
  }
  if (b.do === 'test') { if (!(await mayTest())) throw new Oops(404, '없는 주소예요.'); testCharge(u.id, b.amount); }
  else if (b.do === 'drop') dropCharge(String(b.id), u.id);
  else if (b.do === 'buy') buy(u.id, String(b.item));
  else if (b.do === 'return') giveBack(u.id, String(b.item));
  else throw new Oops(400, '잘못된 요청이에요.');
  return { balance: balance(u.id) };
});
