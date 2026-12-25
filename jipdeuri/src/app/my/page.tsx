import { redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { Install } from '@/components/Install';
import { CancelOrder, Leave } from '@/components/forms';
import { me } from '@/lib/auth';
import { all } from '@/lib/db';
import { PLANS, won, type PlanId } from '@/lib/site';

type Row = { id: string; plan: PlanId; amount: number; status: string; method: string; back: string | null; paid_at: number; house_id: string; name: string; slug: string; open: string; started: number };
export default async function Page() {
  const u = await me(); if (!u) redirect('/login?next=/my');
  const rows = all<Row>("SELECT o.*, (SELECT code FROM codes c WHERE c.code=o.payment_key AND o.method='code' AND o.status='canceled' AND c.order_id IS NULL AND c.void_at IS NULL) AS back, h.name, h.slug, h.status AS open, (SELECT count(*) FROM rooms r WHERE r.house_id=h.id AND (r.attempts>0 OR r.art IS NOT NULL)) AS started FROM orders o JOIN houses h ON h.id=o.house_id WHERE o.user_id=? ORDER BY o.paid_at DESC", u.id);
  return <><Top /><main className="narrow"><h1>{u.name}님의 집</h1>
    {rows.length === 0 && <div className="card"><h2>아직 지은 집이 없어요</h2><p>사진 몇 장이면 첫 집을 지을 수 있어요.</p><a className="btn" href="/buy">우리 집 짓기</a></div>}
    {rows.map(r => <article className="card" key={r.id}>
      <div className="row between"><h2>{r.name}</h2><span className="badge">{r.status === 'canceled' ? '취소됨' : r.status === 'canceling' ? '취소 처리 중' : r.open === 'open' ? '집들이 중' : '짓는 중'}</span></div>
      <p className="soft">{PLANS[r.plan].name} · {r.method === 'code' ? '이용권' : won(r.amount)} · {new Date(r.paid_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })}</p>
      {r.status === 'paid' && <div className="row"><a className="btn small" href={'/make/' + r.house_id}>집 고치기</a>{r.open === 'open' && <a className="btn ghost small" href={'/h/' + r.slug}>집 보러 가기</a>}</div>}
      {r.back && <a className="btn small" href={'/buy?code=' + r.back}>이용권 다시 쓰기</a>}
      {r.status === 'paid' && !r.started && <CancelOrder id={r.id} code={r.method === 'code'} />}
    </article>)}
    {rows.length > 0 && <a className="btn ghost" href="/buy">집 한 채 더 짓기</a>}
    <Install /><Leave />
  </main><Foot /></>;
}
