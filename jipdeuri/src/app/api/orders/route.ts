import { mayTest, newId } from '@/lib/auth';
import { run } from '@/lib/db';
import { api, body, limit, needUser, Oops } from '@/lib/http';
import { PLANS, siteUrl, tossReady, type PlanId } from '@/lib/site';

export const POST = api(async req => {
  const u = await needUser(), b = await body(req); limit('order:' + u.id, 20, 36e5);
  const plan = Object.hasOwn(PLANS, String(b.plan)) ? b.plan as PlanId : null;
  if (!plan) throw new Oops(400, '집 크기를 골라 주세요.');
  if (b.agree !== true) throw new Oops(400, '취소와 환불 안내를 확인하고 동의해 주세요.');
  if (!tossReady() && !(await mayTest())) throw new Oops(503, '아직 결제를 준비하고 있어요.');
  const id = 'jip_' + newId(18), p = PLANS[plan];
  run('INSERT INTO orders(id,user_id,plan,amount,created) VALUES(?,?,?,?,?)', id, u.id, plan, p.price, Date.now());
  return { orderId: id, amount: p.price, orderName: '온라인 집들이 ' + p.name, customerKey: 'user_' + u.id, customerEmail: u.email, customerName: u.name, clientKey: tossReady() ? process.env.TOSS_CLIENT_KEY : null, base: siteUrl() };
});
