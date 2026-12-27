import { mayKakao, mayTest, newId } from '@/lib/auth';
import { one, run } from '@/lib/db';
import { api, body, limit, needUser, Oops, text } from '@/lib/http';
import { applyBank, dropBank, startKakao, waitingBank } from '@/lib/pay';
import { bankAccount, PLANS, siteUrl, tossReady, type PlanId } from '@/lib/site';

/* 신청한 화면이 입금 확인을 기다리며 물어봐요. */
export const GET = api(async req => {
  const u = await needUser(), o = one<{ status: string; house_id: string | null }>("SELECT status,house_id FROM orders WHERE id=? AND user_id=? AND method='bank'", new URL(req.url).searchParams.get('id') || '', u.id);
  return { house: o?.status === 'paid' ? o.house_id : null, waiting: !!waitingBank(u.id) };
});
export const POST = api(async req => {
  const u = await needUser(), b = await body(req); limit('order:' + u.id, 20, 36e5);
  if (b.do === 'drop') { dropBank(String(b.id), u.id); return; }
  const plan = Object.hasOwn(PLANS, String(b.plan)) ? b.plan as PlanId : null;
  if (!plan) throw new Oops(400, '집 크기를 골라 주세요.');
  if (b.agree !== true) throw new Oops(400, '취소와 환불 안내를 확인하고 동의해 주세요.');
  if (b.bank === true) {
    if (!bankAccount()) throw new Oops(503, '아직 신청을 받을 준비를 하고 있어요.');
    const payer = text(b.payer, 20).replace(/\s+/g, ' '); if (!payer) throw new Oops(400, '입금하실 분의 이름을 적어 주세요.');
    return { orderId: applyBank(u.id, plan, payer) };
  }
  if (b.pay === 'kakao') {
    if (!(await mayKakao())) throw new Oops(503, '아직 카카오페이를 준비하고 있어요.');
    return { url: await startKakao(u.id, plan, /iPhone|iPad|Android|Mobile/i.test(req.headers.get('user-agent') || '')) };
  }
  if (!tossReady() && !(await mayTest())) throw new Oops(503, '아직 결제를 준비하고 있어요.');
  const id = 'jip_' + newId(18), p = PLANS[plan];
  run('INSERT INTO orders(id,user_id,plan,amount,created) VALUES(?,?,?,?,?)', id, u.id, plan, p.price, Date.now());
  return { orderId: id, amount: p.price, orderName: '온라인 집들이 ' + p.name, customerKey: 'user_' + u.id, customerEmail: u.email, customerName: u.name, clientKey: tossReady() ? process.env.TOSS_CLIENT_KEY : null, base: siteUrl() };
});
