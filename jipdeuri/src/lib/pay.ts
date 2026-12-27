import { all, one, run, tx } from './db';
import { dropPhoto } from './houses';
import { newId } from './auth';
import { Oops } from './http';
import { OPEN_DAYS, PLANS, RENEW, kakaoKeys, kakaoTest, siteUrl, type Item, type PlanId } from './site';
import type { HouseConfig } from './types';

export type Order = { id: string; user_id: string; plan: Item | 'taste'; amount: number; status: 'pending' | 'paid' | 'canceling' | 'canceled'; payment_key: string | null; method: string | null; house_id: string | null; created: number; paid_at: number | null };
type Payment = { paymentKey: string; orderId: string; status: string; totalAmount: number; method?: string };

const BASE = () => process.env.TOSS_API_BASE || 'https://api.tosspayments.com';
async function toss(path: string, data?: object, idem?: string): Promise<{ ok: boolean; body: Payment & { code?: string; message?: string } }> {
  const r = await fetch(BASE() + path, {
    method: data ? 'POST' : 'GET', signal: AbortSignal.timeout(65_000), cache: 'no-store',
    headers: { Authorization: 'Basic ' + Buffer.from(process.env.TOSS_SECRET_KEY + ':').toString('base64'), 'Content-Type': 'application/json', ...(idem ? { 'Idempotency-Key': idem } : {}) },
    body: data ? JSON.stringify(data) : undefined
  });
  return { ok: r.ok, body: await r.json() };
}
/* 응답을 못 받았거나 이미 처리됐다고 할 때, 토스에 실제 상태를 물어봐요. */
const lookup = async (orderId: string) => { try { const r = await toss('/v1/payments/orders/' + encodeURIComponent(orderId)); return r.ok ? r.body : null; } catch { return null; } };

/* ---------- 카카오페이 단건결제: 준비(ready) → 고객이 카카오페이에서 확인 → 승인(approve) ---------- */
type Kakao = { tid?: string; partner_order_id?: string; status?: string; amount?: { total: number }; cancel_available_amount?: { total: number }; next_redirect_pc_url?: string; next_redirect_mobile_url?: string; error_code?: string | number; error_message?: string; extras?: { method_result_message?: string } };
async function kakao(what: 'ready' | 'approve' | 'order' | 'cancel', data: object): Promise<{ ok: boolean; status: number; body: Kakao }> {
  const ask = (head: string) => fetch((process.env.KAKAOPAY_API_BASE || 'https://open-api.kakaopay.com') + '/online/v1/payment/' + what, {
    method: 'POST', signal: AbortSignal.timeout(30_000), cache: 'no-store',
    headers: { Authorization: head + ' ' + kakaoKeys().secret, 'Content-Type': 'application/json' }, body: JSON.stringify(data)
  });
  /* 시험용 키는 머리말을 DEV_SECRET_KEY로 받는 경우가 있어서, 401이면 한 번만 바꿔서 물어봐요. 401은 처리되지 않은 요청이라 겹치지 않아요. */
  let r = await ask('SECRET_KEY'); if (r.status === 401 && kakaoTest()) r = await ask('DEV_SECRET_KEY');
  const body: Kakao = await r.json().catch(() => ({})); if (!r.ok) console.error('카카오페이', what, r.status, JSON.stringify(body).slice(0, 300));
  return { ok: r.ok, status: r.status, body };
}
/* 주문의 payment_key에는 '가맹점 코드:결제 번호'를 적어 둬요. 나중에 가맹점 코드를 바꿔도 예전 결제를 환불할 수 있어요. */
const kakaoKey = (o: { payment_key: string | null }) => { const [cid, tid] = (o.payment_key || '').split(':'); return { cid, tid }; };
const kakaoLook = async (o: { payment_key: string | null }) => { try { const r = await kakao('order', kakaoKey(o)); return r.ok ? r.body : null; } catch { return null; } };
/* 시험용 코드일 때만 붙이는 까닭. 시험 버튼은 관리자와 심사용 계정에만 보여요. 키 값은 적지 않아요. */
function why(r: { status: number; body: Kakao } | null) {
  if (!r) return ' (까닭: 카카오페이 서버에 닿지 못했어요)';
  const b = r.body, k = kakaoKeys().secret, hint = r.status !== 401 && r.status !== 403 ? '' : k.startsWith('DEV') ? `서버에 든 키는 DEV로 시작하는 ${k.length}글자예요. ` : `서버에 든 키가 DEV로 시작하지 않아요(${k.length}글자). `;
  return ` (까닭: ${hint}${[r.status, b.error_code, b.error_message, b.extras?.method_result_message].filter(x => x !== undefined && x !== '').join(' ').slice(0, 200)})`;
}
/* 결제창을 열어요. to는 멈추거나 실패했을 때 돌아갈 곳이에요. */
export async function openKakao(p: { id: string; user: string; name: string; amount: number; mobile: boolean; to: 'buy' | 'shop' | 'add' }) {
  const { cid } = kakaoKeys(), back = siteUrl(), fail = (why: string) => `${back}/pay/fail?to=${p.to}&why=${why}`;
  let r; try {
    r = await kakao('ready', { cid, partner_order_id: p.id, partner_user_id: p.user, item_name: p.name, quantity: 1, total_amount: p.amount, tax_free_amount: 0, approval_url: back + '/api/pay/kakao/' + p.id, cancel_url: fail('stop'), fail_url: fail('late') });
  } catch { r = null; }
  const url = p.mobile ? r?.body.next_redirect_mobile_url : r?.body.next_redirect_pc_url;
  if (!r?.ok || !r.body.tid || !url?.startsWith('https://')) throw new Oops(502, '카카오페이를 열지 못했어요. 잠시 뒤 다시 해 주세요.' + (kakaoTest() ? why(r) : ''));
  return { url, key: cid + ':' + r.body.tid, method: kakaoTest() ? 'kakao-test' : 'kakao' };
}
type Paid = { id: string; user_id: string; amount: number; payment_key: string | null };
/* 승인하고, 응답이 끊겼으면 카카오페이에 실제 상태를 물어봐요. 주문과 금액이 맞아야 true예요. */
export async function approve(o: Paid, token: string) {
  let done: Kakao | null = null;
  try { const r = await kakao('approve', { ...kakaoKey(o), partner_order_id: o.id, partner_user_id: o.user_id, pg_token: token }); if (r.ok) done = r.body; } catch { /* 아래에서 확인 */ }
  if (!done) { const r = await kakaoLook(o); if (r?.status === 'SUCCESS_PAYMENT') done = r; }
  return !!done && done.partner_order_id === o.id && done.amount?.total === o.amount;
}
/* 일부 금액 환불. before는 이미 돌려준 금액이에요. true: 돌려줬어요, false: 확실히 안 돌아갔어요, null: 알 수 없어요. */
export async function kakaoBack(o: Paid, amount: number, before: number, lookFirst = false): Promise<boolean | null> {
  const look = async () => { const n = (await kakaoLook(o))?.cancel_available_amount?.total; return typeof n === 'number' ? n <= o.amount - before - amount : null; };
  if (lookFirst) { const was = await look(); if (was !== false) return was; }
  try { if ((await kakao('cancel', { ...kakaoKey(o), cancel_amount: amount, cancel_tax_free_amount: 0 })).ok) return true; } catch { /* 아래에서 확인 */ }
  return look();
}
export async function startKakao(userId: string, plan: PlanId, mobile: boolean) {
  const id = 'jip_' + newId(18), p = PLANS[plan], r = await openKakao({ id, user: userId, name: '온라인 집들이 ' + p.name, amount: p.price, mobile, to: 'buy' });
  run('INSERT INTO orders(id,user_id,plan,amount,method,payment_key,created) VALUES(?,?,?,?,?,?,?)', id, userId, plan, p.price, r.method, r.key, Date.now());
  return r.url;
}
export async function confirmKakao(orderId: string, token: string): Promise<string> {
  const o = one<Order>("SELECT * FROM orders WHERE id=? AND method LIKE 'kakao%'", orderId);
  if (!o) throw new Oops(404, '주문을 찾지 못했어요.');
  if (o.house_id) return o.house_id;
  if (!(await approve(o, token))) throw new Oops(402, '결제가 끝나지 않았어요. 카카오페이 내역을 확인하고, 결제됐다면 문의해 주세요.');
  return settle(o.id, o.payment_key!, o.method!);
}

export const settle = (orderId: string, paymentKey: string, method: string) => tx(() => build(orderId, paymentKey, method));
/* 주문을 끝내고 집을 만들어요. 반드시 tx 안에서 불러요. 이용권 주문은 method가 code이고 payment_key에 번호가 들어가요. */
export function build(orderId: string, paymentKey: string, method: string): string {
  const o = one<Order>('SELECT * FROM orders WHERE id=?', orderId)!;
  if (o.house_id) return o.house_id;
  const id = newId(), now = Date.now();
  /* 맛보기 집이 있으면 새로 짓지 않고 이어서 지어요. 취소하면 되돌릴 수 있게 맛보기가 끝나는 날을 적어 둬요. */
  const taste = o.plan !== 'taste' && one<{ id: string; order_id: string; expires: number }>("SELECT h.id,h.order_id,h.expires FROM houses h JOIN orders t ON t.id=h.order_id WHERE h.user_id=? AND t.plan='taste'", o.user_id);
  if (taste) {
    run('UPDATE orders SET payment_key=? WHERE id=?', String(taste.expires), taste.order_id);
    run('UPDATE houses SET order_id=?, rooms_max=?, expires=? WHERE id=?', o.id, PLANS[o.plan as PlanId].rooms, now + OPEN_DAYS * 864e5, taste.id); run('UPDATE rooms SET base=attempts WHERE house_id=?', taste.id);
    run("UPDATE orders SET status='paid', payment_key=?, method=?, house_id=?, paid_at=? WHERE id=?", paymentKey, method, taste.id, now, o.id);
    return taste.id;
  }
  const user = one<{ name: string }>('SELECT name FROM users WHERE id=?', o.user_id)!, owner = user.name.slice(0, 12);
  const config: HouseConfig = { owner, sub: '', door: 'apt', home: 'apt', guide: { kind: 'cat', name: '고양이', color: '#F2A65A' }, ending: '' };
  /* 여러 채를 지어도 헷갈리지 않게, 같은 이름이 있으면 번호를 붙여요. */
  const names = new Set(all<{ name: string }>('SELECT name FROM houses WHERE user_id=?', o.user_id).map(h => h.name)); let name = owner + '네 집'; for (let i = 2; names.has(name); i++) name = `${owner}네 집 ${i}`;
  run('INSERT INTO houses(id,slug,user_id,order_id,name,config,rooms_max,created,expires) VALUES(?,?,?,?,?,?,?,?,?)', id, newId(14), o.user_id, o.id, name, JSON.stringify(config), o.plan === 'taste' ? 1 : PLANS[o.plan as PlanId].rooms, now, now + OPEN_DAYS * 864e5);
  run("UPDATE orders SET status='paid', payment_key=?, method=?, house_id=?, paid_at=? WHERE id=?", paymentKey, method, id, now, o.id);
  return id;
}

/* 계좌이체 신청: 입금을 기다리는 주문(pending, bank)이고, 입금 전에는 payment_key에 입금자 이름을 적어 둬요. 집마다 하나씩, 한 사람이 다섯 건까지 기다릴 수 있어요. */
export function applyBank(userId: string, plan: PlanId, payer: string) {
  return tx(() => { if (waitingBanks(userId).length >= 5) throw new Oops(409, '입금을 기다리는 신청이 다섯 건이에요. 먼저 입금하거나 지워 주세요.'); const id = 'jip_' + newId(18); run("INSERT INTO orders(id,user_id,plan,amount,method,payment_key,created) VALUES(?,?,?,?,'bank',?,?)", id, userId, plan, PLANS[plan].price, payer, Date.now()); return id; });
}
export const dropBank = (id: string, userId?: string) => run("DELETE FROM orders WHERE id=? AND status='pending' AND method='bank' AND (? IS NULL OR user_id=?)", id, userId ?? null, userId ?? null);
export const waitingBanks = (userId: string) => all<Order>("SELECT * FROM orders WHERE user_id=? AND status='pending' AND method='bank' ORDER BY created", userId);
export function bankPaid(orderId: string) {
  const o = one<Order>("SELECT * FROM orders WHERE id=? AND method='bank'", orderId);
  if (!o || !['pending', 'paid'].includes(o.status)) throw new Oops(404, '신청을 찾지 못했어요. 고객이 신청을 바꾸거나 지웠을 수 있어요.');
  return settle(o.id, o.payment_key || '', 'bank');
}

/* 이용권으로 그리기 시작한 공간. 맛보기 때 그린 것은 세지 않아요. */
export const DRAWN = '(CASE WHEN base<0 THEN attempts>0 OR art IS NOT NULL ELSE attempts>base END)';

export async function confirm(orderId: string, paymentKey: string, amount: number): Promise<string> {
  const o = one<Order>('SELECT * FROM orders WHERE id=?', orderId);
  if (!o) throw new Oops(404, '주문을 찾지 못했어요.');
  if (o.house_id) return o.house_id;
  /* 화면에서 넘어온 금액은 믿지 않아요. 서버가 적어 둔 주문 금액과 다르면 승인하지 않아요. */
  if (o.amount !== amount) throw new Oops(400, '결제 금액이 주문과 달라서 승인하지 않았어요. 돈은 빠져나가지 않아요.');
  let p: Payment | null = null, why = '';
  try { const r = await toss('/v1/payments/confirm', { paymentKey, orderId, amount: o.amount }, 'confirm-' + orderId); if (r.ok) p = r.body; else why = r.body.message || ''; } catch { why = ''; }
  if (!p) p = await lookup(orderId);
  if (!p || p.status !== 'DONE' || p.totalAmount !== o.amount || p.orderId !== o.id) throw new Oops(402, why || '결제가 끝나지 않았어요. 카드 내역을 확인하고, 결제됐다면 문의해 주세요.');
  return settle(o.id, p.paymentKey, p.method || '');
}

/* 고객은 그리기 전에만, 관리자(admin)는 언제든 전액 돌려줄 수 있어요. */
export async function cancel(orderId: string, by: { user: string } | { admin: string }) {
  const admin = 'admin' in by, o = one<Order>('SELECT * FROM orders WHERE id=?', orderId);
  if (o && !admin && o.user_id !== by.user) throw new Oops(404, '주문을 찾지 못했어요.');
  if (!o || !o.house_id || o.plan === 'taste') throw new Oops(404, '주문을 찾지 못했어요.');
  if (o.status === 'canceled') return;
  if (o.plan !== 'renew' && one("SELECT 1 FROM adds WHERE house_id=? AND status IN ('paid','canceling')", o.house_id)) throw new Oops(409, admin ? '이 집에 추가 결제가 있어요. 아래 ‘추가 결제’에서 먼저 환불해 주세요.' : '이 집에 더한 것이 있어요. ‘집 고치기’에서 추가 결제를 먼저 취소해 주세요.');
  if (o.plan === 'renew') {
    /* 연장 환불: 집은 그대로 두고 늘린 기간만 되돌려요. */
    if (!admin) throw new Oops(409, '연장은 문의해 주시면 취소를 도와드려요.');
    tx(() => {
      if (!run("UPDATE orders SET status='canceled', canceled_at=? WHERE id=? AND status='paid'", Date.now(), o.id)) return;
      run('UPDATE houses SET expires=expires-? WHERE id=?', RENEW.days * 864e5, o.house_id); run('UPDATE codes SET void_at=? WHERE order_id=?', Date.now(), o.id);
    });
    return;
  }
  const n = tx(() => !admin && one('SELECT id FROM rooms WHERE house_id=? AND ' + DRAWN, o.house_id) ? -1 : run("UPDATE orders SET status='canceling' WHERE id=? AND status IN ('paid',?)", o.id, admin ? 'canceling' : 'paid'));
  if (n === -1) throw new Oops(409, '공간을 그리기 시작한 집은 바로 취소할 수 없어요. 문의해 주시면 살펴볼게요.');
  if (!n) throw new Oops(409, '취소를 처리하고 있어요.');
  /* 계좌로 받은 돈은 저절로 돌아가지 않아요. 관리자가 돌려준 뒤 환불을 누르면 끝나요. */
  if (o.method === 'bank' && !admin) return;
  let ok = o.method === 'test' || o.method === 'code' || o.method === 'bank';
  if (!ok && o.method?.startsWith('kakao')) {
    try { ok = (await kakao('cancel', { ...kakaoKey(o), cancel_amount: o.amount, cancel_tax_free_amount: 0 })).ok; } catch { /* 아래에서 확인 */ }
    if (!ok) ok = (await kakaoLook(o))?.status === 'CANCEL_PAYMENT';
  } else if (!ok) {
    try { ok = (await toss(`/v1/payments/${encodeURIComponent(o.payment_key!)}/cancel`, { cancelReason: admin ? by.admin : '제작 시작 전 고객 취소' }, (admin ? 'refund-' : 'cancel-') + o.id)).ok; } catch { /* 아래에서 확인 */ }
    if (!ok) ok = (await lookup(o.id))?.status === 'CANCELED';
  }
  if (!ok) { run("UPDATE orders SET status='paid' WHERE id=?", o.id); throw new Oops(502, '취소하지 못했어요. 잠시 뒤 다시 하거나 문의해 주세요.'); }
  const gone = tx(() => {
    run("UPDATE orders SET status='canceled', canceled_at=? WHERE id=?", Date.now(), o.id);
    run("DELETE FROM adds WHERE house_id=? AND status='pending'", o.house_id);
    /* 고객이 취소하면 이용권이 되살아나고, 관리자가 환불하면 다시 못 쓰게 막아요. */
    if (admin) run('UPDATE codes SET void_at=? WHERE order_id=?', Date.now(), o.id); else run('UPDATE codes SET order_id=NULL, used_at=NULL WHERE order_id=?', o.id);
    /* 맛보기에서 이어 지은 집은 맛보기로 되돌려요. 이용권으로 더한 공간만 지워요. */
    const t = one<{ id: string; payment_key: string }>("SELECT id,payment_key FROM orders WHERE house_id=? AND plan='taste'", o.house_id);
    if (!t) return all<{ id: string }>('SELECT id FROM rooms WHERE house_id=?', o.house_id);
    const more = all<{ id: string }>('SELECT id FROM rooms WHERE house_id=? AND base<0', o.house_id);
    run('DELETE FROM rooms WHERE house_id=? AND base<0', o.house_id); run('UPDATE rooms SET base=-1, hidden=0 WHERE house_id=?', o.house_id);
    run('UPDATE houses SET order_id=?, rooms_max=1, expires=? WHERE id=?', t.id, Number(t.payment_key), o.house_id); return more;
  });
  /* 취소한 집의 사진은 남기지 않아요. */
  for (const r of gone) await dropPhoto(r.id);
}
