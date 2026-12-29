import { redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { BankForm, BankWait, BuyForm, UseCode } from '@/components/forms';
import { mayKakao, mayTest, me } from '@/lib/auth';
import { tidy } from '@/lib/codes';
import { tasteHouse } from '@/lib/taste';
import { all } from '@/lib/db';
import { waitingBanks } from '@/lib/pay';
import { bankAccount, CONTACT, kakaoTest, onSale, payReady, shopUrl, tossReady, type PlanId } from '@/lib/site';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const q = await searchParams, code = tidy(q.code), want = onSale(q.plan) ? q.plan : 'home';
  const u = await me(); if (!u) redirect('/join?next=' + encodeURIComponent(code ? '/buy?code=' + code : '/buy?plan=' + want));
  const test = await mayTest(), kakao = await mayKakao(), live = payReady(), account = bankAccount(), waits = account ? waitingBanks(u.id) : [];
  const useCode = <UseCode first={code} shop={shopUrl()} contact={CONTACT} bank={!!account} />;
  const now = (tossReady() || test || kakao) && <><h2>{live ? '바로 결제하기' : '시험으로 지어 보기'}</h2><BuyForm want={want} test={test} card={tossReady()} kakao={kakao} trial={kakaoTest()} /></>;
  const taste = tasteHouse(u.id), homes = all("SELECT h.id FROM houses h JOIN orders o ON o.id=h.order_id WHERE h.user_id=? AND o.status='paid'", u.id).length;
  const ways = <>{live && now}{account && <BankForm want={want} name={u.name} />}{!code && useCode}{!live && now}</>;
  return <><Top /><main className="narrow"><h1>{homes && !taste ? '한 채 더 짓기' : '우리 집 짓기'}</h1>
    {taste ? <p className="note">맛보기로 지은 집에 이어서 지어요. 이미 그린 공간은 그대로 남아요.</p> : homes > 0 && <p className="note">새 집을 따로 지어요. 지금 있는 {homes}채는 그대로 있고, 1년 이용 기간도 집마다 따로예요.</p>}
    {code && useCode}
    {waits.map(w => <BankWait key={w.id} id={w.id} plan={w.plan as PlanId} amount={w.amount} payer={w.payment_key || ''} account={account} contact={CONTACT} />)}
    {waits.length ? <details><summary>다른 집도 한 채 더 짓기</summary><div className="narrow" style={{ marginTop: 14 }}>{ways}</div></details> : code ? <details><summary>이용권 없이 직접 신청하기</summary><div className="narrow" style={{ marginTop: 14 }}>{ways}</div></details> : ways}
  </main><Foot /></>;
}
