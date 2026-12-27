import { newId } from './auth';
import { all, one, run, tx } from './db';
import { Oops } from './http';
import { dropPhoto, entryOpen, ownHouse } from './houses';
import { approve, kakaoBack, openKakao } from './pay';
import { ADD } from './site';
import type { HouseConfig } from './types';

/* 지은 집에 돈을 더 내고 더하는 것: 공간(rooms개)과 입구 바꾸기(door). 한 번에 같이 살 수 있고, 취소도 같이 해요. */
export type Add = { id: string; user_id: string; house_id: string; rooms: number; door: number; amount: number; status: 'pending' | 'paid' | 'canceling' | 'canceled'; payment_key: string | null; method: string; was: string | null; created: number; paid_at: number | null };
const get = (id: string) => one<Add>('SELECT * FROM adds WHERE id=?', id);
export const addName = (a: Pick<Add, 'rooms' | 'door'>) => [a.rooms > 0 && `공간 ${a.rooms}개 추가`, a.door > 0 && '입구 바꾸기'].filter(Boolean).join(', ');
export const addsOf = (house: string) => all<Add>("SELECT * FROM adds WHERE house_id=? AND status<>'canceled' AND (status<>'pending' OR method='bank') ORDER BY created", house);

function check(user: string, house: string, rooms: number, door: number) {
  const h = ownHouse(house, user);
  if (h.plan === 'taste') throw new Oops(409, '맛보기 집은 먼저 1년 이용권으로 이어서 지어 주세요.');
  if (h.expires < Date.now()) throw new Oops(409, '기간이 끝난 집이에요. 먼저 연장해 주세요.');
  if (h.rooms_max + rooms > ADD.max) throw new Oops(409, `공간은 집마다 ${ADD.max}개까지 담을 수 있어요.`);
  if (door && entryOpen(h)) throw new Oops(409, '이미 입구를 바꿀 수 있는 집이에요.');
}
function order(user: string, b: Record<string, unknown>) {
  const rooms = Number(b.rooms ?? 0), door = b.door === true ? 1 : 0, house = String(b.house);
  if (!Number.isInteger(rooms) || rooms < 0 || rooms > ADD.max || !(rooms + door)) throw new Oops(400, '더할 것을 골라 주세요.');
  check(user, house, rooms, door);
  return { house, rooms, door, amount: rooms * ADD.room + door * ADD.door };
}
export function bankAdd(user: string, b: Record<string, unknown>, payer: string) {
  return tx(() => {
    const o = order(user, b), id = 'add_' + newId(18);
    if (one("SELECT 1 FROM adds WHERE house_id=? AND status='pending' AND method='bank'", o.house)) throw new Oops(409, '이 집에 입금을 기다리는 신청이 있어요. 먼저 입금하거나 지워 주세요.');
    run("INSERT INTO adds(id,user_id,house_id,rooms,door,amount,payment_key,method,created) VALUES(?,?,?,?,?,?,?,'bank',?)", id, user, o.house, o.rooms, o.door, o.amount, payer, Date.now()); return id;
  });
}
export async function kakaoAdd(user: string, b: Record<string, unknown>, mobile: boolean) {
  const o = order(user, b), id = 'add_' + newId(18), r = await openKakao({ id, user, name: '온라인 집들이 ' + addName(o), amount: o.amount, mobile, to: 'add' });
  run('INSERT INTO adds(id,user_id,house_id,rooms,door,amount,payment_key,method,created) VALUES(?,?,?,?,?,?,?,?,?)', id, user, o.house, o.rooms, o.door, o.amount, r.key, r.method, Date.now());
  return r.url;
}
/* 두 번 눌러도 한 번만 늘려요. 취소하면 되돌릴 수 있게 바꾸기 전 입구를 적어 둬요. */
const settle = (a: Add) => tx(() => { if (run("UPDATE adds SET status='paid', paid_at=? WHERE id=? AND status='pending'", Date.now(), a.id)) { run('UPDATE houses SET rooms_max=rooms_max+? WHERE id=?', a.rooms, a.house_id); run("UPDATE adds SET was=(SELECT json_object('door',config->>'$.door','home',config->>'$.home') FROM houses WHERE id=house_id) WHERE id=? AND door=1", a.id); } });
export async function confirmAdd(id: string, token: string): Promise<string> {
  const a = get(id); if (!a || a.method === 'bank') throw new Oops(404, '주문을 찾지 못했어요.');
  const to = a.house_id + (a.rooms ? '' : '?tab=1'); if (a.status === 'paid') return to;
  /* 승인 전에 살펴봐서, 더할 수 없게 됐다면 돈이 나가지 않아요. */
  check(a.user_id, a.house_id, a.rooms, a.door);
  if (!(await approve(a, token))) throw new Oops(402, '결제가 끝나지 않았어요. 카카오페이 내역을 확인하고, 결제됐다면 문의해 주세요.');
  settle(a); return to;
}
export function addPaid(id: string) {
  const a = get(id); if (!a || a.method !== 'bank' || !['pending', 'paid'].includes(a.status)) throw new Oops(404, '신청을 찾지 못했어요. 고객이 지웠을 수 있어요.');
  if (a.status === 'pending') { check(a.user_id, a.house_id, a.rooms, a.door); settle(a); }
}
export const dropAdd = (id: string, user?: string) => run("DELETE FROM adds WHERE id=? AND status='pending' AND method='bank' AND (? IS NULL OR user_id=?)", id, user ?? null, user ?? null);

/* 고객은 더한 것을 쓰기 전에만, 관리자는 언제든 전액 돌려줄 수 있어요. 돌려주는 동안에는 먼저 거둬서 쓰지 못하게 해요. */
const busy = new Set<string>();
export async function cancelAdd(id: string, user?: string) {
  if (busy.has(id)) throw new Oops(409, '취소를 처리하고 있어요.');
  busy.add(id); try { await back(id, user); } finally { busy.delete(id); }
}
async function back(id: string, user?: string) {
  const a = get(id); if (!a || user && a.user_id !== user || a.status === 'pending') throw new Oops(404, '주문을 찾지 못했어요.');
  if (a.status === 'canceled') return;
  const photos = tx(() => {
    if (a.status === 'canceling') return [];
    if (user) {
      const n = one<{ n: number; max: number }>("SELECT rooms_max max,(SELECT count(*) FROM rooms WHERE house_id=h.id AND kind='room') n FROM houses h WHERE id=?", a.house_id);
      if (n && n.n > n.max - a.rooms) throw new Oops(409, '더한 공간을 쓰고 있어요. 아직 그리지 않은 공간을 뺀 다음 다시 눌러 주세요. 그린 뒤에는 바로 취소할 수 없으니 문의해 주세요.');
      if (a.door && one("SELECT 1 FROM rooms WHERE house_id=? AND kind='door' AND (attempts>0 OR art IS NOT NULL)", a.house_id)) throw new Oops(409, '문을 그리기 시작해서 바로 취소할 수 없어요. 문의해 주시면 살펴볼게요.');
    }
    run("UPDATE adds SET status='canceling' WHERE id=?", id); run('UPDATE houses SET rooms_max=max(1,rooms_max-?) WHERE id=?', a.rooms, a.house_id);
    if (!a.door) return [];
    const h = one<{ config: string }>('SELECT config FROM houses WHERE id=?', a.house_id), c = h && JSON.parse(h.config) as HouseConfig;
    if (c) run('UPDATE houses SET config=? WHERE id=?', JSON.stringify({ ...c, ...(a.was ? JSON.parse(a.was) : {}) }), a.house_id);
    return all<{ id: string }>("SELECT id FROM rooms WHERE house_id=? AND kind='door'", a.house_id);
  });
  /* 계좌로 받은 돈은 관리자가 직접 보낸 뒤 마쳐요. */
  if (a.method === 'bank' ? !user : true) {
    const ok = a.method === 'bank' ? true : await kakaoBack(a, a.amount, 0, a.status === 'canceling');
    if (ok === false) { tx(() => { run("UPDATE adds SET status='paid' WHERE id=?", id); run('UPDATE houses SET rooms_max=rooms_max+? WHERE id=?', a.rooms, a.house_id); }); throw new Oops(502, '환불하지 못했어요. 잠시 뒤 다시 하거나 문의해 주세요.'); }
    if (ok === null) throw new Oops(502, '카카오페이의 답을 기다리고 있어요. 잠시 뒤 다시 눌러 확인해 주세요.');
    run("UPDATE adds SET status='canceled', canceled_at=? WHERE id=?", Date.now(), id);
  }
  for (const r of photos) { await dropPhoto(r.id); run('DELETE FROM rooms WHERE id=?', r.id); }
}
