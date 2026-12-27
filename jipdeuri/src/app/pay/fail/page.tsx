import { Foot, Top } from '@/components/Chrome';
import { CONTACT } from '@/lib/site';
export default async function Page({ searchParams }: { searchParams: Promise<{ message?: string; to?: string; why?: string }> }) {
  const { message, to, why } = await searchParams, m = why === 'stop' ? '결제를 멈췄어요. 돈은 빠져나가지 않았어요.' : why === 'late' ? '결제 시간이 지났거나 결제하지 못했어요.' : message, shop = to === 'shop';
  return <><Top /><main className="narrow"><h1>결제를 마치지 못했어요</h1><div className="card"><p>{typeof m === 'string' ? m.slice(0, 200) : '다시 한번 해 주세요.'}</p><a className="btn" href={shop ? '/shop' : to === 'add' ? '/my' : '/buy'}>{shop ? '상점으로 돌아가기' : to === 'add' ? '내 집으로 돌아가기' : '다시 결제하기'}</a><p className="soft">같은 일이 반복되면 {CONTACT}로 알려 주세요.</p></div></main><Foot /></>;
}
