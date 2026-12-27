import { ITEMS, inSeason, monthNow, SLOTS } from '@/engine/decor.js';
import { newId } from './auth';
import { all, one, run, tx } from './db';
import { Oops } from './http';
import { CHARGES } from './site';
import type { Wear } from './types';

/* 코인 충전금(원으로 적어요): 드나든 기록(wallet)을 모두 더한 값이 남은 돈이에요. 이 서비스의 꾸미기 상점에서만 써요. */
export type Charge = { id: string; user_id: string; amount: number; status: 'pending' | 'paid'; payer: string; method: string; payment_key: string | null; back: number; moving: number; created: number; paid_at: number | null };
type Good = { item: string; price: number; used: number; created: number };
export const RETURN_DAYS = 7;
export const move = (user: string, delta: number, why: string, ref: string) => run('INSERT INTO wallet(id,user_id,delta,why,ref,created) VALUES(?,?,?,?,?,?)', newId(18), user, delta, why, ref, Date.now());
export const balance = (user: string) => one<{ n: number }>('SELECT coalesce(sum(delta),0) n FROM wallet WHERE user_id=?', user)!.n;
export const goods = (user: string) => all<Good>('SELECT item,price,used,created FROM goods WHERE user_id=? ORDER BY created', user).filter(g => Object.hasOwn(ITEMS, g.item));
export const canReturn = (g: Good) => !g.used && Date.now() - g.created < RETURN_DAYS * 864e5;

/* 계좌이체 충전 신청. 기다리는 신청은 한 사람에 하나만 둬요. */
export const waitingCharge = (user: string) => one<Charge>("SELECT * FROM charges WHERE user_id=? AND status='pending' AND method='bank'", user);
export const dropCharge = (id: string, user?: string) => run("DELETE FROM charges WHERE id=? AND status='pending' AND method='bank' AND (? IS NULL OR user_id=?)", id, user ?? null, user ?? null);
export function amountOf(v: unknown) { const n = Number(v); if (!CHARGES.includes(n)) throw new Oops(400, '충전할 금액을 골라 주세요.'); return n; }
export function askCharge(user: string, amount: unknown, payer: string) {
  const n = amountOf(amount), id = 'chg_' + newId(18);
  tx(() => { run("DELETE FROM charges WHERE user_id=? AND status='pending' AND method='bank'", user); run("INSERT INTO charges(id,user_id,amount,payer,method,created) VALUES(?,?,?,?,'bank',?)", id, user, n, payer, Date.now()); });
  return id;
}
/* 두 번 눌러도 한 번만 들어가요. */
export function chargePaid(id: string) {
  tx(() => {
    const c = one<Charge>("SELECT * FROM charges WHERE id=? AND method='bank'", id); if (!c) throw new Oops(404, '신청을 찾지 못했어요. 고객이 신청을 바꾸거나 지웠을 수 있어요.');
    if (c.status === 'paid') return;
    run("UPDATE charges SET status='paid', paid_at=? WHERE id=?", Date.now(), id); move(c.user_id, c.amount, 'charge', id);
  });
}
export function testCharge(user: string, amount: unknown) {
  const n = amountOf(amount), id = 'chg_' + newId(18), now = Date.now();
  tx(() => { run("INSERT INTO charges(id,user_id,amount,status,payer,method,created,paid_at) VALUES(?,?,?,'paid','','test',?,?)", id, user, n, now, now); move(user, n, 'charge', id); });
}
/* 관리자가 남은 돈을 고객 계좌로 돌려준 뒤 적어요. 그 사이 금액이 바뀌었으면 멈춰요. */
export function refundWallet(user: string, amount: number) {
  tx(() => { const n = balance(user); if (n <= 0) throw new Oops(409, '남은 코인이 없어요.'); if (n !== amount) throw new Oops(409, '그 사이 남은 코인이 바뀌었어요. 화면을 새로 고쳐 금액을 다시 봐 주세요.'); move(user, -n, 'refund', ''); });
}

export function buy(user: string, item: string) {
  const it = Object.hasOwn(ITEMS, item) ? ITEMS[item as keyof typeof ITEMS] : null; if (!it) throw new Oops(404, '그런 물건은 없어요.');
  tx(() => {
    if (one('SELECT 1 FROM goods WHERE user_id=? AND item=?', user, item)) return;
    if (!inSeason(it, monthNow())) throw new Oops(409, '지금은 팔지 않는 계절 물건이에요.');
    if (balance(user) < it.price) throw new Oops(402, '코인이 모자라요. 먼저 충전해 주세요.');
    run('INSERT INTO goods(user_id,item,price,created) VALUES(?,?,?,?)', user, item, it.price, Date.now()); move(user, -it.price, 'buy', item);
  });
}
export function giveBack(user: string, item: string) {
  tx(() => {
    const g = one<Good>('SELECT item,price,used,created FROM goods WHERE user_id=? AND item=?', user, item); if (!g) throw new Oops(404, '산 물건을 찾지 못했어요.');
    if (!canReturn(g)) throw new Oops(409, `산 지 ${RETURN_DAYS}일 안이고 집에 달지 않은 물건만 무를 수 있어요.`);
    run('DELETE FROM goods WHERE user_id=? AND item=?', user, item); move(user, g.price, 'return', item);
  });
}
/* 산 물건만, 맞는 자리에 달 수 있어요. 처음 달 때 쓴 물건으로 적어요. tx 안에서 불러요. */
export function putOn(user: string, v: unknown): Wear {
  const w = (v && typeof v === 'object' ? v : {}) as Record<string, unknown>, out: Wear = {};
  for (const slot of Object.keys(SLOTS) as (keyof Wear)[]) {
    const id = w[slot]; if (!id) continue;
    if (typeof id !== 'string' || !Object.hasOwn(ITEMS, id) || ITEMS[id as keyof typeof ITEMS].slot !== slot) throw new Oops(400, '그 자리에는 달 수 없는 물건이에요.');
    if (!run('UPDATE goods SET used=1 WHERE user_id=? AND item=?', user, id)) throw new Oops(409, '상점에서 산 물건만 달 수 있어요.');
    out[slot] = id;
  }
  return out;
}
