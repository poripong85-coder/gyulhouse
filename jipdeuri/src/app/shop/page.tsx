import type { Metadata } from 'next';
import Link from 'next/link';
import { Foot, Top } from '@/components/Chrome';
import { ChargeForm, ChargeWait, Shop } from '@/components/Shop';
import { monthNow } from '@/engine/decor.js';
import { mayTest, me } from '@/lib/auth';
import { one } from '@/lib/db';
import { doorOf } from '@/lib/door';
import { houseView, ownHouse } from '@/lib/houses';
import { bankAccount, CONTACT, won } from '@/lib/site';
import { balance, canReturn, goods, waitingCharge } from '@/lib/wallet';

export const metadata: Metadata = { title: '꾸미기 상점 · 온라인 집들이' };
export default async function Page() {
  const u = await me(), account = bankAccount(), test = await mayTest(), left = u ? balance(u.id) : 0, wait = u && account ? waitingCharge(u.id) : undefined;
  /* 지은 집이 있으면 그 집 문과 친구에게 달아 봐요. */
  const last = u && one<{ id: string }>("SELECT h.id FROM houses h JOIN orders o ON o.id=h.order_id WHERE h.user_id=? AND o.status='paid' ORDER BY h.created DESC LIMIT 1", u.id);
  const v = last ? houseView(ownHouse(last.id, u.id)) : null;
  return <><Top /><main className="narrow"><h1>꾸미기 상점</h1>
    <p>문 앞 장식과 안내 친구 옷이에요. 한 번 사면 철이 지나도 계속 쓸 수 있고, 집이 여러 채면 모두 달 수 있어요.</p>
    {u && <div className="card"><div className="row between"><h2>충전금 {won(left)}</h2><a className="btn small" href="#charge">충전하기</a></div>{v && <Link href={'/make/' + v.id + '?tab=1'}>산 물건 우리 집에 달기</Link>}</div>}
    <Shop login={!!u} balance={left} mine={u ? goods(u.id).map(g => ({ item: g.item, back: canReturn(g) })) : []} month={monthNow()} look={v?.config.guide ?? { kind: 'gyul', name: '귤', color: '#F98A1C' }} door={v ? { ...doorOf(v), wear: undefined } : null} />
    {u && (wait ? <ChargeWait id={wait.id} amount={wait.amount} payer={wait.payer} account={account} contact={CONTACT} /> : <ChargeForm name={u.name} bank={!!account} test={test} />)}
    <p className="soft">남은 충전금을 돌려받고 싶으면 {CONTACT}로 계좌를 알려 주세요. 3영업일 안에 보내 드려요.</p>
  </main><Foot /></>;
}
