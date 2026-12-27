import { redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { BankForm, BankWait, BuyForm, UseCode } from '@/components/forms';
import { mayKakao, mayTest, me } from '@/lib/auth';
import { tidy } from '@/lib/codes';
import { tasteHouse } from '@/lib/taste';
import { waitingBank } from '@/lib/pay';
import { bankAccount, CONTACT, kakaoTest, payReady, shopUrl, tossReady, type PlanId } from '@/lib/site';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const plan = (s => (s.plan === 'small' ? 'small' as const : 'big' as const))(await searchParams), code = tidy((await searchParams).code);
  const u = await me(); if (!u) redirect('/join?next=' + encodeURIComponent(code ? '/buy?code=' + code : '/buy?plan=' + plan));
  const test = await mayTest(), kakao = await mayKakao(), live = payReady(), account = bankAccount(), wait = account ? waitingBank(u.id) : undefined;
  const useCode = <UseCode first={code} shop={shopUrl()} contact={CONTACT} bank={!!account} />;
  const now = (tossReady() || test || kakao) && <><h2>{live ? '바로 결제하기' : '시험으로 지어 보기'}</h2><BuyForm first={plan} test={test} card={tossReady()} kakao={kakao} trial={kakaoTest()} /></>;
  return <><Top /><main className="narrow"><h1>우리 집 짓기</h1>{tasteHouse(u.id) && <p className="note">맛보기로 지은 집에 이어서 지어요. 이미 그린 공간은 그대로 남아요.</p>}{code && useCode}{live && !wait && now}{account && (wait ? <BankWait id={wait.id} plan={wait.plan as PlanId} amount={wait.amount} payer={wait.payment_key || ''} account={account} contact={CONTACT} /> : <BankForm first={plan} name={u.name} />)}{!code && useCode}{!(live && !wait) && now}</main><Foot /></>;
}
