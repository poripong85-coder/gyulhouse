import { randomBytes } from 'node:crypto';
import { all, one, run, tx } from './db';
import { newId } from './auth';
import { Oops } from './http';
import { ownHouse } from './houses';
import { build, type Order } from './pay';
import { RENEW, type Item } from './site';

/* 이용권: 돈은 앱 밖(계좌이체, 스마트스토어)에서 받고, 번호를 넣으면 집 한 채를 지을 수 있어요. 연장 이용권(renew)은 이미 지은 집의 기간을 늘려요. 번호에는 유효기간이 없어요. */
export type Code = { code: string; plan: Item; amount: number; memo: string; created: number; order_id: string | null; used_at: number | null; void_at: number | null };
const A = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';   // 헷갈리는 0 O 1 I L 은 빼요
function fresh() { let s = ''; while (s.length < 12) for (const b of randomBytes(16)) if (b < 248 && s.length < 12) s += A[b % 31]; return s; }
export const tidy = (v: unknown) => { const s = (typeof v === 'string' ? v : '').slice(0, 60).toUpperCase().replace(/[^A-Z0-9]/g, ''); return s.length === 12 ? s.match(/.{4}/g)!.join('-') : ''; };

export function newCode(plan: Item, amount: number, memo: string) { const c = tidy(fresh()); run('INSERT INTO codes(code,plan,amount,memo,created) VALUES(?,?,?,?,?)', c, plan, amount, memo, Date.now()); return c; }
export const makeCodes = (plan: Item, count: number, amount: number, memo: string) => tx(() => Array.from({ length: count }, () => newCode(plan, amount, memo)));
export function voidCode(code: string) { if (!run('UPDATE codes SET void_at=? WHERE code=? AND order_id IS NULL AND void_at IS NULL', Date.now(), code)) throw new Oops(409, '이미 썼거나 막은 이용권이에요.'); }

function find(code: string): Code {
  const c = code ? one<Code>('SELECT * FROM codes WHERE code=?', code) : undefined;
  if (!c) throw new Oops(404, '이용권 번호가 맞지 않아요. 받은 번호를 다시 확인해 주세요.');
  if (c.void_at) throw new Oops(410, '쓸 수 없는 이용권이에요. 산 곳에 문의해 주세요.');
  return c;
}
/* 남은 기간 뒤에 1년을 붙여요. 이미 끝났다면 오늘부터 세요. */
export function renew(code: string, houseId: string, userId: string) {
  tx(() => {
    const c = find(code), h = ownHouse(houseId, userId), id = 'jip_' + newId(18), now = Date.now();
    if (c.plan !== 'renew') throw new Oops(409, '이 번호는 새 집을 짓는 이용권이에요. 연장 이용권 번호를 넣어 주세요.');
    if (h.plan === 'taste') throw new Oops(409, '맛보기 집은 연장할 수 없어요. 1년 이용권으로 이어서 지어 주세요.');
    if (c.order_id) { if (one('SELECT id FROM orders WHERE id=? AND house_id=? AND user_id=?', c.order_id, houseId, userId)) return; throw new Oops(409, '이미 쓴 이용권이에요.'); }
    run("INSERT INTO orders(id,user_id,plan,amount,status,payment_key,method,house_id,created,paid_at) VALUES(?,?,'renew',?,'paid',?,'code',?,?,?)", id, userId, c.amount, code, houseId, now, now);
    run('UPDATE codes SET order_id=?, used_at=? WHERE code=?', id, now, code);
    run('UPDATE houses SET expires=? WHERE id=?', Math.max(now, h.expires) + RENEW.days * 864e5, houseId);
  });
}

export function redeem(code: string, userId: string): string {
  return tx(() => {
    const c = find(code);
    if (c.plan === 'renew') throw new Oops(409, '이 번호는 연장 이용권이에요. ‘내 집’에서 연장할 집을 골라 넣어 주세요.');
    if (c.order_id) {
      /* 버튼을 두 번 눌렀을 때는 방금 생긴 집으로 보내요. */
      const o = one<Order>('SELECT * FROM orders WHERE id=? AND user_id=?', c.order_id, userId);
      if (o?.house_id && o.status === 'paid') return o.house_id;
      throw new Oops(409, '이미 쓴 이용권이에요.');
    }
    const id = 'jip_' + newId(18), now = Date.now();
    run('INSERT INTO orders(id,user_id,plan,amount,created) VALUES(?,?,?,?,?)', id, userId, c.plan, c.amount, now);
    run('UPDATE codes SET order_id=?, used_at=? WHERE code=?', id, now, code);
    return build(id, code, 'code');
  });
}
export const listCodes = (q: string, n: number, from: number) => all<Code & { email: string | null }>(`SELECT c.*,u.email FROM codes c LEFT JOIN orders o ON o.id=c.order_id LEFT JOIN users u ON u.id=o.user_id
  WHERE ?='' OR instr(lower(c.memo),lower(?))>0 OR instr(u.email,lower(?))>0 OR c.code=? ORDER BY c.created DESC, c.rowid DESC LIMIT ? OFFSET ?`, q, q, q, tidy(q), n, from);
