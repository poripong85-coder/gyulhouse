import { inSeason, ITEMS, monthNow } from '@/engine/decor.js';
import { newId } from './auth';
import { all, one, run, tx } from './db';
import { Oops } from './http';
import { approve, kakaoBack, openKakao } from './pay';
import { canReturn, giveBack, type Good } from './wallet';

/* 꾸미기 물건을 카카오페이로 바로 사기. 충전금을 거치지 않고, 무르면 카카오페이로 그 물건 값만 돌아가요. */
type Buy = { id: string; user_id: string; items: string; amount: number; back: number; status: 'pending' | 'paid'; payment_key: string; method: string; created: number; paid_at: number | null };
type Line = [string, number];
const lines = (b: Pick<Buy, 'items'>) => JSON.parse(b.items) as Line[];
export const itemNames = (b: Pick<Buy, 'items'>) => lines(b).map(l => ITEMS[l[0] as keyof typeof ITEMS]?.name ?? l[0]).join(', ');
const owns = (user: string, item: string) => !!one('SELECT 1 FROM goods WHERE user_id=? AND item=?', user, item);

export async function startGoods(user: string, v: unknown, mobile: boolean) {
  const ids = Array.isArray(v) ? [...new Set(v)] : []; if (!ids.length || ids.length > 5) throw new Oops(400, '살 물건을 골라 주세요.');
  const list = ids.map((k): Line => {
    const it = typeof k === 'string' && Object.hasOwn(ITEMS, k) ? ITEMS[k as keyof typeof ITEMS] : null; if (!it) throw new Oops(404, '그런 물건은 없어요.');
    if (!inSeason(it, monthNow())) throw new Oops(409, '지금은 팔지 않는 계절 물건이에요.');
    if (owns(user, k as string)) throw new Oops(409, '이미 가지고 있는 물건이에요. 화면을 새로 고쳐 주세요.');
    return [k as string, it.price];
  });
  const id = 'buy_' + newId(18), amount = list.reduce((n, l) => n + l[1], 0), first = ITEMS[list[0][0] as keyof typeof ITEMS].name;
  const r = await openKakao({ id, user, name: '꾸미기 ' + first + (list.length > 1 ? ` 외 ${list.length - 1}개` : ''), amount, mobile, to: 'shop' });
  run('INSERT INTO buys(id,user_id,items,amount,payment_key,method,created) VALUES(?,?,?,?,?,?,?)', id, user, JSON.stringify(list), amount, r.key, r.method, Date.now());
  return r.url;
}

export async function confirmGoods(id: string, token: string) {
  const b = one<Buy>('SELECT * FROM buys WHERE id=?', id); if (!b) throw new Oops(404, '주문을 찾지 못했어요.');
  if (b.status === 'paid') return;
  /* 다른 창에서 먼저 샀다면 승인하지 않아요. 승인 전이라 돈은 나가지 않아요. */
  if (lines(b).some(l => owns(b.user_id, l[0]))) throw new Oops(409, '이미 가지고 있는 물건이 있어서 결제하지 않았어요. 돈은 빠져나가지 않았어요.');
  if (!(await approve(b, token))) throw new Oops(402, '결제가 끝나지 않았어요. 카카오페이 내역을 확인하고, 결제됐다면 문의해 주세요.');
  const twice = tx(() => {
    if (!run("UPDATE buys SET status='paid', paid_at=? WHERE id=? AND status='pending'", Date.now(), id)) return 0;
    return lines(b).reduce((n, [item, price]) => n + (run('INSERT OR IGNORE INTO goods(user_id,item,price,created,buy) VALUES(?,?,?,?,?)', b.user_id, item, price, Date.now(), id) ? 0 : price), 0);
  });
  /* 거의 같은 순간에 두 번 샀다면 겹친 값만 바로 돌려줘요. */
  if (twice) await inLine(id, async () => { if (await kakaoBack(b, twice, 0)) run('UPDATE buys SET back=back+? WHERE id=?', twice, id); else console.error('겹친 결제를 돌려주지 못했어요', id, twice); });
}

/* 한 결제를 동시에 두 번 환불하지 않게 줄을 세워요. 서버는 한 대예요. */
const busy = new Set<string>();
async function inLine(id: string, fn: () => Promise<void>) {
  if (busy.has(id)) throw new Oops(409, '환불을 처리하고 있어요. 잠시 뒤 다시 봐 주세요.');
  busy.add(id); try { await fn(); } finally { busy.delete(id); }
}
const paidBuy = (id: string) => { const b = one<Buy>("SELECT * FROM buys WHERE id=? AND status='paid'", id); if (!b) throw new Oops(404, '주문을 찾지 못했어요.'); return b; };

export async function returnGood(user: string, item: string) {
  const find = () => one<Good>('SELECT * FROM goods WHERE user_id=? AND item=?', user, item), buy = find()?.buy;
  if (!buy) return giveBack(user, item);
  await inLine(buy, async () => {
    /* used=2: 환불하는 동안 집에 달지 못하게 막아요. 카카오페이 답을 못 받으면 그대로 두고, 다시 누르면 확인부터 해요. */
    const g = tx(() => {
      const g = find(); if (!g || g.buy !== buy) throw new Oops(404, '산 물건을 찾지 못했어요.');
      if (!canReturn(g)) throw new Oops(409, '산 지 7일 안이고 집에 달지 않은 물건만 무를 수 있어요.');
      run('UPDATE goods SET used=2 WHERE user_id=? AND item=?', user, item); return g;
    });
    const b = paidBuy(buy), done = await kakaoBack(b, g.price, b.back, g.used === 2);
    if (done === false) run('UPDATE goods SET used=0 WHERE user_id=? AND item=?', user, item);
    if (!done) throw new Oops(502, done === null ? '카카오페이의 답을 기다리고 있어요. 잠시 뒤 무르기를 다시 눌러 확인해 주세요.' : '무르지 못했어요. 잠시 뒤 다시 하거나 문의해 주세요.');
    tx(() => { run('DELETE FROM goods WHERE user_id=? AND item=?', user, item); run('UPDATE buys SET back=back+? WHERE id=?', g.price, buy); });
  });
}

/* 관리자가 남은 금액을 모두 돌려줘요. 집에 단 물건도 함께 떼요. */
export async function refundBuy(id: string) {
  await inLine(id, async () => {
    const b = paidBuy(id), left = b.amount - b.back; if (left <= 0) throw new Oops(409, '이미 모두 돌려준 주문이에요.');
    /* 고객의 무르기가 답을 기다리는 중이면 얼마가 돌아갔는지 몰라서, 그것부터 끝내요. */
    const wait = one<{ item: string }>('SELECT item FROM goods WHERE buy=? AND used=2', id); if (wait) throw new Oops(409, '고객이 무르기를 하는 중이에요. 고객이 상점에서 무르기를 다시 눌러 끝낸 뒤 해 주세요.');
    if (!(await kakaoBack(b, left, b.back, true))) throw new Oops(502, '환불하지 못했어요. 카카오페이 내역을 보고 다시 해 주세요.');
    tx(() => {
      const gone = new Set(all<{ item: string }>('SELECT item FROM goods WHERE buy=?', id).map(g => g.item)); run('DELETE FROM goods WHERE buy=?', id); run('UPDATE buys SET back=amount WHERE id=?', id);
      for (const h of all<{ id: string; config: string }>('SELECT id,config FROM houses WHERE user_id=?', b.user_id)) {
        const c = JSON.parse(h.config); if (!c.wear || !Object.values(c.wear).some(k => gone.has(k as string))) continue;
        c.wear = Object.fromEntries(Object.entries(c.wear).filter(e => !gone.has(e[1] as string))); run('UPDATE houses SET config=? WHERE id=?', JSON.stringify(c), h.id);
      }
    });
  });
}
