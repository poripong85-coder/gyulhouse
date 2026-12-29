import { redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { Install } from '@/components/Install';
import { CancelOrder, Leave, Renew } from '@/components/forms';
import { me } from '@/lib/auth';
import { all } from '@/lib/db';
import { DRAWN, waitingBanks } from '@/lib/pay';
import { GIFT_STATE } from '@/lib/gift';
import { giftsOf, giftState } from '@/lib/gifts';
import { newAnswers } from '@/lib/asks';
import { tasteInfo } from '@/lib/taste';
import { balance, goods } from '@/lib/wallet';
import { itemName } from '@/lib/goodspay';
import { bankAccount, CONTACT, dayText, PLANS, TASTE_DAYS, shopUrl, won, type PlanId } from '@/lib/site';

type Row = { id: string; plan: PlanId | 'taste'; amount: number; status: string; method: string; back: string | null; paid_at: number; house_id: string; name: string; slug: string; open: string; rooms_max: number; expires: number; started: number };
export default async function Page() {
  const u = await me(); if (!u) redirect('/login?next=/my');
  const rows = all<Row>(`SELECT o.*, (SELECT code FROM codes c WHERE c.code=o.payment_key AND o.method='code' AND o.status='canceled' AND c.order_id IS NULL AND c.void_at IS NULL) AS back, h.name, h.slug, h.status AS open, h.expires, h.rooms_max, (SELECT count(*) FROM rooms r WHERE r.house_id=h.id AND ${DRAWN}) AS started FROM orders o JOIN houses h ON h.id=o.house_id WHERE o.user_id=? AND o.plan<>'renew' AND (h.order_id=o.id OR o.status='canceled') ORDER BY o.paid_at DESC`, u.id);
  const left = balance(u.id), mine = goods(u.id), waits = bankAccount() ? waitingBanks(u.id) : [];
  const homes = rows.filter(r => r.status === 'paid').length, taste = tasteInfo().open, told = newAnswers(u.id), gifts = giftsOf(u.id);
  return <><Top /><main className="narrow"><h1>{u.name}님의 집</h1>{homes > 1 && <p className="soft">모두 {homes}채를 지었어요.</p>}
    {waits.map(wait => <div className="card peel" key={wait.id}><h2>입금을 기다리고 있어요</h2><p>{PLANS[wait.plan as PlanId].name} · {won(wait.amount)}. 확인되면 여기에 집이 생겨요.</p><a className="btn small" href="/buy">계좌 다시 보기</a></div>)}
    {rows.length === 0 && !waits.length && <div className="card"><h2>아직 지은 집이 없어요</h2><p>사진 몇 장이면 첫 집을 지을 수 있어요.</p><div className="row">{taste && <a className="btn" href="/taste">무료로 맛보기</a>}<a className={taste ? 'btn ghost' : 'btn'} href="/buy">우리 집 짓기</a></div></div>}
    {rows.map(r => <article className="card" key={r.id}>
      <div className="row between"><h2>{r.name}</h2><span className="badge">{r.status === 'canceled' ? '취소됨' : r.status === 'canceling' ? '취소 처리 중' : r.expires < Date.now() ? '기간 끝남' : r.open === 'open' ? '집들이 중' : '짓는 중'}</span></div>
      <p className="soft">{r.plan === 'taste' ? '무료 맛보기' : PLANS[r.plan].name} · {r.plan === 'taste' ? '공간 1개' : `공간 ${r.rooms_max}개` + ' · ' + (r.method === 'code' ? '이용권' : won(r.amount))} · {new Date(r.paid_at).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' })}</p>
      {r.status === 'paid' && <div className="row"><a className="btn small" href={'/make/' + r.house_id}>집 고치기</a>{r.plan !== 'taste' && <a className="btn ghost small" href={'/make/' + r.house_id + '?tab=3'}>초대장 만들기</a>}{r.open === 'open' && <a className="btn ghost small" href={'/h/' + r.slug}>집 보러 가기</a>}</div>}
      {r.plan === 'taste' && <><p>{r.expires < Date.now() ? '맛보기 기간이 끝나서 손님은 들어올 수 없어요. 집은 그대로 있어요.' : r.open === 'open' || r.expires < r.paid_at + 300 * 864e5 ? `${dayText(r.expires)}까지 친구를 초대할 수 있어요.` : `집들이를 연 날부터 ${TASTE_DAYS}일 동안 친구를 초대할 수 있어요.`} 1년 이용권으로 이 집에 이어서 지을 수 있어요.</p><a className="btn small" href="/buy">이어서 짓기</a></>}
      {r.status === 'paid' && r.plan !== 'taste' && <><p>{r.expires < Date.now() ? '기간이 끝나서 손님은 들어올 수 없어요. 집은 그대로 있고, 연장하면 다시 열려요.' : `${dayText(r.expires)}까지 열어 둘 수 있어요.`}</p><Renew key={r.expires} house={r.house_id} soon={r.expires - Date.now() < 30 * 864e5} shop={shopUrl()} contact={CONTACT} /></>}
      {r.back && <a className="btn small" href={'/buy?code=' + r.back}>이용권 다시 쓰기</a>}
      {r.status === 'canceling' && r.method === 'bank' && <p className="note">{CONTACT}로 돌려받을 계좌를 알려 주세요. 3영업일 안에 전액 보내 드려요.</p>}
      {r.status === 'paid' && r.plan !== 'taste' && !r.started && <CancelOrder id={r.id} code={r.method === 'code'} bank={r.method === 'bank'} contact={CONTACT} />}
    </article>)}
    {rows.some(r => r.plan !== 'taste') && <a className="btn ghost" href="/buy">집 한 채 더 짓기</a>}
    {(gifts.length > 0 || bankAccount()) && <div className="card"><div className="row between"><h2>집들이 선물</h2><a className="btn small" href="/gift">선물하기</a></div>{gifts.length === 0 && <p className="soft">이사한 친구에게 온라인 집을 카드로 보낼 수 있어요.</p>}{gifts.map(g => { const st = giftState(g); return <div className="row between" key={g.id}><span style={{ overflowWrap: 'anywhere' }}><b>{g.to_name}</b>님 · {PLANS[g.plan].name}<br /><span className="soft">{GIFT_STATE[st]}</span></span><a className="btn ghost small" href={'/gift/' + g.token}>{st === 'pending' ? '계좌 보기' : st === 'ready' ? '카드 보내기' : '카드 보기'}</a></div>; })}</div>}
    <div className="card"><div className="row between"><h2>꾸미기 상점</h2><a className="btn small" href="/shop">구경하기</a></div>{mine.length > 0 && <p><b>산 물건</b> {mine.map(g => itemName(g.item)).join(', ')}</p>}{left > 0 ? <p>충전금 {won(left)}</p> : !mine.length && <p className="soft">문 앞 장식과 안내 친구 옷을 달아 보세요.</p>}</div>
    <div className={told ? 'card peel' : 'card'}><div className="row between"><h2>{told ? '새 답변이 왔어요' : '문의와 제안'}</h2><a className="btn small" href="/ask">{told ? '답변 보기' : '보내기'}</a></div></div>
    <Install /><Leave left={left} contact={CONTACT} />
  </main><Foot /></>;
}
