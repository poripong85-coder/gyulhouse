import { redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { BuyForm } from '@/components/forms';
import { mayTest, me } from '@/lib/auth';
import { tossReady } from '@/lib/site';

export default async function Page({ searchParams }: { searchParams: Promise<{ plan?: string }> }) {
  const plan = (await searchParams).plan === 'small' ? 'small' : 'big';
  if (!(await me())) redirect('/join?next=' + encodeURIComponent('/buy?plan=' + plan));
  const test = await mayTest();
  return <><Top /><main className="narrow"><h1>우리 집 짓기</h1><BuyForm first={plan} test={test} ready={tossReady() || test} /></main><Foot /></>;
}
