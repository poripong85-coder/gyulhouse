import { Foot, Top } from '@/components/Chrome';
import { CONTACT } from '@/lib/site';
export default async function Page({ searchParams }: { searchParams: Promise<{ message?: string }> }) {
  const m = (await searchParams).message;
  return <><Top /><main className="narrow"><h1>결제를 마치지 못했어요</h1><div className="card"><p>{typeof m === 'string' ? m.slice(0, 200) : '다시 한번 해 주세요.'}</p><a className="btn" href="/buy">다시 결제하기</a><p className="soft">같은 일이 반복되면 {CONTACT}로 알려 주세요.</p></div></main><Foot /></>;
}
