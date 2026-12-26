import { newId } from './auth';
import { one, run, tx } from './db';
import { Oops } from './http';
import { build } from './pay';

/* 맛보기: 돈을 내지 않고 공간 하나를 지어 봐요. 값이 0원인 주문(plan이 taste)으로 적어 두고, 이용권을 사면 같은 집을 이어서 지어요. */
const get = (k: string) => one<{ v: string }>('SELECT v FROM settings WHERE k=?', k)?.v;
const put = (k: string, v: string) => run('INSERT INTO settings(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v', k, v);
export const TASTE_MAX = 100;
export function tasteInfo() {
  const on = get('taste_on') === '1', max = Number(get('taste_max') ?? TASTE_MAX);
  const n = one<{ n: number }>("SELECT count(*) n FROM orders WHERE plan='taste'")!.n;
  return { on, max, n, open: on && n < max };
}
export const setTaste = (on: boolean, max: number) => tx(() => { put('taste_on', on ? '1' : '0'); put('taste_max', String(max)); });
export const tasteHouse = (userId: string) => one<{ id: string }>("SELECT h.id FROM houses h JOIN orders o ON o.id=h.order_id WHERE h.user_id=? AND o.plan='taste'", userId)?.id;

/* 한 사람에 한 번. 두 번 누르면 방금 지은 집으로 보내요. */
export function startTaste(userId: string) {
  return tx(() => {
    const had = tasteHouse(userId); if (had) return had;
    if (one("SELECT 1 FROM orders WHERE user_id=? AND plan='taste'", userId)) throw new Oops(409, '맛보기는 한 번만 할 수 있어요.');
    if (one("SELECT 1 FROM orders WHERE user_id=? AND status IN ('paid','canceling')", userId)) throw new Oops(409, '이미 지은 집이 있어요. ‘내 집’에서 이어서 지어 주세요.');
    if (!tasteInfo().open) throw new Oops(409, '지금은 맛보기를 받지 않아요.');
    const id = 'jip_' + newId(18); run("INSERT INTO orders(id,user_id,plan,amount,created) VALUES(?,?,'taste',0,?)", id, userId, Date.now());
    return build(id, '', 'taste');
  });
}
