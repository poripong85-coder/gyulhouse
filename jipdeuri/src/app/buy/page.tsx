import { redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { BuyForm, UseCode } from '@/components/forms';
import { mayTest, me } from '@/lib/auth';
import { tidy } from '@/lib/codes';
import { CONTACT, shopUrl, tossReady } from '@/lib/site';

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const plan = (s => (s.plan === 'small' ? 'small' as const : 'big' as const))(await searchParams), code = tidy((await searchParams).code);
  if (!(await me())) redirect('/join?next=' + encodeURIComponent(code ? '/buy?code=' + code : '/buy?plan=' + plan));
  const test = await mayTest();
  return <><Top /><main className="narrow"><h1>우리 집 짓기</h1><UseCode first={code} shop={shopUrl()} contact={CONTACT} />{(tossReady() || test) && <><h2>{test ? '시험으로 지어 보기' : '카드로 결제하기'}</h2><BuyForm first={plan} test={test} /></>}</main><Foot /></>;
}
