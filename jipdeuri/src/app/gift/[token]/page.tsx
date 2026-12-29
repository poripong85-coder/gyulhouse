import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { Card, GiftCancel, GiftEdit, GiftSend, GiftWait } from '@/components/Gift';
import { Hit } from '@/components/Hit';
import { me } from '@/lib/auth';
import { giftTitle } from '@/lib/gift';
import { giftBy, giftState } from '@/lib/gifts';
import { bankAccount, CONTACT, PLANS, siteUrl } from '@/lib/site';

type P = { params: Promise<{ token: string }> };
/* 입금 전 선물은 산 사람에게만 보여요. */
async function find(token: string) { const g = giftBy(token), u = await me(), mine = !!g && g.user_id === u?.id; return g && (mine || g.status !== 'pending') ? { g, mine, st: giftState(g) } : null; }
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const f = await find((await params).token), title = f?.st === 'ready' ? giftTitle({ to: f.g.to_name, from: f.g.from_name }) : '집들이 선물 · 온라인 집들이', description = '카드를 열면 우리 집을 도트 그림으로 지을 수 있는 이용권이 들어 있어요.';
  return { title, description, robots: { index: false, follow: false }, referrer: 'no-referrer', openGraph: { title, description, images: ['/og-gift.png'] } };
}
export default async function Page({ params }: P) {
  const f = await find((await params).token); if (!f) notFound();
  const { g, mine, st } = f, card = { to: g.to_name, from: g.from_name, note: g.note, look: g.look }, dead = st === 'canceled' || st === 'refunding' || st === 'void';
  if (mine) return <><Top /><main className="narrow"><h1>{g.to_name ? `${g.to_name}님에게 보내는 선물` : '보내는 선물'}</h1>
    {st === 'pending' && <GiftWait id={g.id} token={g.token} amount={g.amount} payer={g.payer} account={bankAccount()} contact={CONTACT} />}
    {st === 'ready' && <GiftSend v={card} link={siteUrl() + '/gift/' + g.token} code={g.code!} />}
    {st === 'used' && <p className="note"><b>친구가 선물을 열었어요.</b> 집을 다 지으면 초대 링크를 보내 달라고 해 보세요.</p>}
    {st === 'refunding' && <p className="note"><b>선물을 취소했어요.</b> {CONTACT}로 돌려받을 계좌를 알려 주세요. 3영업일 안에 전액 보내 드려요.</p>}
    {st === 'canceled' && <p className="note">환불을 마친 선물이에요.</p>}
    {st === 'void' && <p className="note">쓸 수 없게 된 선물이에요. {CONTACT}로 문의해 주세요.</p>}
    {st === 'pending' || st === 'ready' ? <GiftEdit id={g.id} first={card} plan={g.plan} /> : <Card v={card} plan={g.plan} />}
    {st === 'ready' && <GiftCancel id={g.id} contact={CONTACT} />}
    <a className="btn ghost" href="/gift">다른 친구에게도 선물하기</a></main><Foot /></>;
  return <><Hit at="gift-open" /><Top /><main className="narrow">
    {dead ? <><h1>열 수 없는 선물이에요</h1><p>취소된 선물이에요. 보낸 분께 확인해 주세요.</p><a className="btn ghost" href="/">온라인 집들이 구경하기</a></> : <><h1>{g.from_name ? `${g.from_name}님이 보낸 선물` : '선물이 도착했어요'}</h1><Card v={card} plan={g.plan} />
      {st === 'used' ? <><p className="note">이미 연 선물이에요. 내가 열었다면 로그인해서 &lsquo;내 집&rsquo;에서 이어서 지을 수 있어요.</p><a className="btn" href="/my">내 집으로 가기</a></>
        : <><a className="btn" href={'/buy?code=' + g.code}>선물 열고 집 짓기</a><p className="soft">집 사진을 올리면 AI가 도트 그림으로 바꿔 드려요. 방 {PLANS[g.plan].rooms}개를 담을 수 있고, 여는 날부터 1년 동안 친구들을 초대할 수 있어요. 선물에는 기한이 없으니 이사를 마친 뒤 천천히 열어도 돼요. 내실 돈은 없어요.</p><a className="btn ghost small" href="/">어떤 집인지 먼저 구경하기</a></>}</>}
  </main><Foot /></>;
}
