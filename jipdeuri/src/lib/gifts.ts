import { newId } from './auth';
import { newCode } from './codes';
import { all, one, run, tx } from './db';
import { Oops, text } from './http';
import type { GiftState } from './gift';
import { LOOKS, type Look } from './invite';
import { onSale, PLANS, type PlanId } from './site';

/* 집들이 선물하기: 계좌이체로 신청하고, 입금이 확인되면 이용권 번호가 생겨요. 친구에게는 번호 대신 선물 카드 링크(token)를 보내요.
   매출은 다른 이용권처럼 친구가 번호를 쓴 날 주문으로 잡혀요. */
export type Gift = { id: string; token: string; user_id: string; plan: PlanId; amount: number; payer: string; to_name: string; from_name: string; note: string; look: Look; status: 'pending' | 'paid' | 'canceling' | 'canceled'; code: string | null; created: number; paid_at: number | null; used: number | null; void_at: number | null };
const SEE = 'SELECT g.*,c.used_at AS used,c.void_at FROM gifts g LEFT JOIN codes c ON c.code=g.code';
export const giftState = (g: Gift): GiftState => (g.status === 'pending' ? 'pending' : g.status === 'canceling' ? 'refunding' : g.status === 'canceled' ? 'canceled' : g.void_at ? 'void' : g.used ? 'used' : 'ready');
export const giftBy = (token: string) => one<Gift>(SEE + ' WHERE g.token=?', token);
export const giftsOf = (user: string) => all<Gift>(SEE + ' WHERE g.user_id=? ORDER BY g.created DESC', user);
/* 관리 화면: 입금을 기다리는 것과 돌려줄 것을 먼저 보여 줘요. */
export const giftsFor = (q: string) => all<Gift & { email: string; user: string }>(`SELECT g.*,c.used_at AS used,c.void_at,u.email,u.name AS user FROM gifts g LEFT JOIN codes c ON c.code=g.code JOIN users u ON u.id=g.user_id
  WHERE g.status IN ('pending','canceling') OR ?='' OR instr(u.email,lower(?))>0 OR g.id=? OR g.code=? ORDER BY g.status IN ('pending','canceling') DESC, g.created DESC LIMIT 100`, q, q, q, q.toUpperCase());

function read(b: Record<string, unknown>) {
  const line = (v: unknown, n: number) => text(v, n).replace(/\s+/g, ' '), to = line(b.to, 20), from = line(b.from, 20), look = String(b.look);
  if (!to) throw new Oops(400, '선물 받을 분의 이름을 적어 주세요.');
  if (!from) throw new Oops(400, '보내는 분의 이름을 적어 주세요.');
  if (!Object.hasOwn(LOOKS, look)) throw new Oops(400, '카드 색을 골라 주세요.');
  return { to, from, note: text(b.note, 200), look };
}
export function applyGift(user: string, b: Record<string, unknown>) {
  const plan = b.plan; if (!onSale(plan)) throw new Oops(400, '가격이 바뀌었어요. 화면을 새로 고친 뒤 다시 해 주세요.');
  const v = read(b), payer = text(b.payer, 20).replace(/\s+/g, ' '); if (!payer) throw new Oops(400, '입금하실 분의 이름을 적어 주세요.');
  return tx(() => {
    if (one<{ n: number }>("SELECT count(*) n FROM gifts WHERE user_id=? AND status='pending'", user)!.n >= 5) throw new Oops(409, '입금을 기다리는 선물이 다섯 개예요. 먼저 입금하거나 지워 주세요.');
    const token = newId(20);
    run('INSERT INTO gifts(id,token,user_id,plan,amount,payer,to_name,from_name,note,look,created) VALUES(?,?,?,?,?,?,?,?,?,?,?)', 'gift_' + newId(18), token, user, plan, PLANS[plan].price, payer, v.to, v.from, v.note, v.look, Date.now());
    return token;
  });
}
const get = (id: string, user?: string) => { const g = one<Gift>(SEE + ' WHERE g.id=?', id); if (!g || user && g.user_id !== user) throw new Oops(404, '선물을 찾지 못했어요. 이미 지웠을 수 있어요.'); return g; };
/* 카드에 적은 말은 친구가 열기 전까지 고칠 수 있어요. */
export function editGift(user: string, b: Record<string, unknown>) {
  const v = read(b), g = get(String(b.id), user); if (!['pending', 'ready'].includes(giftState(g))) throw new Oops(409, '이미 열었거나 취소한 선물이라 고칠 수 없어요.');
  run('UPDATE gifts SET to_name=?,from_name=?,note=?,look=? WHERE id=?', v.to, v.from, v.note, v.look, g.id);
}
export const dropGift = (id: string, user?: string) => run("DELETE FROM gifts WHERE id=? AND status='pending' AND (? IS NULL OR user_id=?)", id, user ?? null, user ?? null);
/* 입금 확인. 두 번 눌러도 번호는 하나만 생겨요. */
export function giftPaid(id: string) {
  tx(() => {
    const g = get(id); if (g.status === 'paid') return; if (g.status !== 'pending') throw new Oops(409, '이미 취소한 선물이에요.');
    run("UPDATE gifts SET status='paid', code=?, paid_at=? WHERE id=?", newCode(g.plan, g.amount, '집들이 선물하기'), Date.now(), id);
  });
}
/* 친구가 열기 전에는 언제든 환불해요. 먼저 번호를 막아서, 돈을 돌려준 선물로 집을 짓지 못하게 해요. 고객이 취소하면 관리자가 돈을 보낸 뒤 끝내요. */
export function cancelGift(id: string, user?: string) {
  tx(() => {
    const g = get(id, user); if (g.status === 'canceled' || user && g.status === 'canceling') return;
    if (g.status === 'pending') throw new Oops(409, '아직 입금 전이에요. 신청을 지워 주세요.');
    if (g.status === 'paid') {
      if (g.used && !g.void_at) throw new Oops(409, user ? '친구가 이미 선물을 열었어요. 문제가 있으면 문의해 주세요.' : '친구가 이미 연 선물이에요. 아래 ‘주문’에서 그 집을 찾아 환불해 주세요.');
      if (user && g.void_at) throw new Oops(409, '막아 둔 선물이에요. 문의해 주세요.');
      if (!g.void_at) run('UPDATE codes SET void_at=? WHERE code=? AND order_id IS NULL', Date.now(), g.code);
    }
    run('UPDATE gifts SET status=?, canceled_at=? WHERE id=?', user ? 'canceling' : 'canceled', Date.now(), id);
  });
}
/* 탈퇴: 입금 전 신청은 지우고, 보낸 선물은 카드에 적은 이름과 말만 지워요. 친구는 그대로 열 수 있어요. tx 안에서 불러요. */
export function forgetGifts(user: string) { run("DELETE FROM gifts WHERE user_id=? AND status='pending'", user); run("UPDATE gifts SET to_name='', from_name='', note='' WHERE user_id=?", user); }
