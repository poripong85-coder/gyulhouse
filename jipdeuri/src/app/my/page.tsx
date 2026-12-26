import { redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { Install } from '@/components/Install';
import { CancelOrder, Leave, Renew } from '@/components/forms';
import { me } from '@/lib/auth';
import { all } from '@/lib/db';
import { waitingBank } from '@/lib/pay';
import { balance } from '@/lib/wallet';
import { bankAccount, CONTACT, dayText, PLANS, shopUrl, won, type PlanId } from '@/lib/site';

type Row = { id: string; plan: PlanId; amount: number; status: string; method: string; back: string | null; paid_at: number; house_id: string; name: string; slug: string; open: string; expires: number; started: number };
export default async function Page() {
  const u = await me(); if (!u) redirect('/login?next=/my');
  const rows = all<Row>("SELECT o.*, (SELECT code FROM codes c WHERE c.code=o.payment_key AND o.method='code' AND o.status='canceled' AND c.order_id IS NULL AND c.void_at IS NULL) AS back, h.name, h.slug, h.status AS open, h.expires, (SELECT count(*) FROM rooms r WHERE r.house_id=h.id AND (r.attempts>0 OR r.art IS NOT NULL)) AS started FROM orders o JOIN houses h ON h.order_id=o.id WHERE o.user_id=? ORDER BY o.paid_at DESC", u.id);
  const left = balance(u.id), wait = bankAccount() ? waitingBank(u.id) : undefined;
  return <><Top /><main className="narrow"><h1>{u.name}님의 집</h1>
    {wait && <div className="card peel"><h2>입금을 기다리고 있어요</h2><p>{PLANS[wait.plan as PlanId].name} · {won(wait.amount)}. 확인되면 여기에 집이 생겨요.</p><a className="btn small" href="/buy">계좌 다시 보기</a></div>}
    {rows.length === 0 && !wait && <div className="card"><h2>아직 지은 집이 없어요</h2><p>사진 몇 장이면 첫 집을 지을 수 있어요.</p><a className="btn" href="/buy">우리 집 짓기</a></div>}
    {rows.map(r => <article className="card" key={r.id}>
      <div className="row between"><h2>{r.name}</h2><span className="badge">{r.status === 'canceled' ? '취소됨' : r.status === 'canceling' ? '취소 처리 중' : r.expires < Date.now() ? '기간 끝남' : r.open === 'open' ? '집들이 중' : '짓는 중'}</span></div>
      <p className="soft">{PLANS[r.plan].name} · {r.method === 'code' ? '이용권' : won(r.amount)} · {new Date(r.paid_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })}</p>
      {r.status === 'paid' && <div className="row"><a className="btn small" href={'/make/' + r.house_id}>집 고치기</a>{r.open === 'open' && <a className="btn ghost small" href={'/h/' + r.slug}>집 보러 가기</a>}</div>}
      {r.status === 'paid' && <><p>{r.expires < Date.now() ? '기간이 끝나서 손님은 들어올 수 없어요. 집은 그대로 있고, 연장하면 다시 열려요.' : `${dayText(r.expires)}까지 열어 둘 수 있어요.`}</p><Renew key={r.expires} house={r.house_id} soon={r.expires - Date.now() < 30 * 864e5} shop={shopUrl()} contact={CONTACT} /></>}
      {r.back && <a className="btn small" href={'/buy?code=' + r.back}>이용권 다시 쓰기</a>}
      {r.status === 'canceling' && r.method === 'bank' && <p className="note">{CONTACT}로 돌려받을 계좌를 알려 주세요. 3영업일 안에 전액 보내 드려요.</p>}
      {r.status === 'paid' && !r.started && <CancelOrder id={r.id} code={r.method === 'code'} bank={r.method === 'bank'} contact={CONTACT} />}
    </article>)}
    {rows.length > 0 && <a className="btn ghost" href="/buy">집 한 채 더 짓기</a>}
    <div className="card"><div className="row between"><h2>꾸미기 상점</h2><a className="btn small" href="/shop">구경하기</a></div><p>충전금 {won(left)}</p></div>
    <Install /><Leave left={left} contact={CONTACT} />
  </main><Foot /></>;
}
