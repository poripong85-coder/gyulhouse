import type { Metadata } from 'next';
import Link from 'next/link';
import { Foot, Top } from '@/components/Chrome';
import { Bought, ChargeForm, ChargeWait, Shop } from '@/components/Shop';
import { monthNow } from '@/engine/decor.js';
import { mayKakao, mayTest, me } from '@/lib/auth';
import { one } from '@/lib/db';
import { doorOf } from '@/lib/door';
import { houseView, ownHouse } from '@/lib/houses';
import { bankAccount, CONTACT, kakaoTest, won } from '@/lib/site';
import { balance, canReturn, goods, waitingCharge } from '@/lib/wallet';

export const metadata: Metadata = { title: '꾸미기 상점 · 온라인 집들이' };
export default async function Page({ searchParams }: { searchParams: Promise<{ done?: string }> }) {
  const u = await me(), account = bankAccount(), test = await mayTest(), kakao = await mayKakao(), mine = u ? goods(u.id) : [], done = !!u && (await searchParams).done === '1', left = u ? balance(u.id) : 0, wait = u && account ? waitingCharge(u.id) : undefined;
  /* 지은 집이 있으면 그 집 문과 친구에게 달아 봐요. */
  const last = u && one<{ id: string }>("SELECT h.id FROM houses h JOIN orders o ON o.id=h.order_id WHERE h.user_id=? AND o.status='paid' ORDER BY h.created DESC LIMIT 1", u.id);
  const v = last ? houseView(ownHouse(last.id, u.id)) : null;
  return <><Top /><main className="narrow"><h1>꾸미기 상점</h1>
    <p>문 앞 장식과 안내 친구 옷이에요. 한 번 사면 철이 지나도 계속 쓸 수 있고, 집이 여러 채면 모두 달 수 있어요.</p>
    {done && <div className="note" role="status"><p><b>잘 샀어요!</b> {v ? '이제 우리 집에 달 수 있어요.' : '집을 지으면 바로 달 수 있어요.'}</p></div>}
    {u && (v || !kakao || left > 0) && <div className="card">{(!kakao || left > 0) && <div className="row between"><h2>충전금 {won(left)}</h2>{!kakao && <a className="btn small" href="#charge">충전하기</a>}</div>}{v && <Link href={'/make/' + v.id + '?tab=1'}>산 물건 우리 집에 달기</Link>}</div>}
    {mine.length > 0 && <Bought open={done} list={mine.map(g => ({ item: g.item, price: g.price, used: g.used, back: canReturn(g), kakao: !!g.buy }))} />}
    <Shop kakao={kakao ? (kakaoTest() ? 'test' : 'live') : ''} login={!!u} balance={left} mine={mine.map(g => g.item)} month={monthNow()} look={v?.config.guide ?? { kind: 'gyul', name: '귤', color: '#F98A1C' }} door={v ? { ...doorOf(v), wear: undefined } : null} />
    {u && (wait ? <ChargeWait id={wait.id} amount={wait.amount} payer={wait.payer} account={account} contact={CONTACT} /> : !kakao && <ChargeForm name={u.name} bank={!!account} test={test} />)}
    {(!kakao || left > 0) && <p className="soft">남은 충전금을 돌려받고 싶으면 {CONTACT}로 계좌를 알려 주세요. 3영업일 안에 보내 드려요.</p>}
  </main><Foot /></>;
}
