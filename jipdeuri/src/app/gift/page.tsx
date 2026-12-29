import type { Metadata } from 'next';
import { Foot, Top } from '@/components/Chrome';
import { Card, GiftForm } from '@/components/Gift';
import { Hit } from '@/components/Hit';
import { me } from '@/lib/auth';
import { bankAccount, CONTACT, onSale, PLANS, SELL, won } from '@/lib/site';

const title = '특별한 집들이 선물하기 · 온라인 집들이', description = '새집을 도트 그림 온라인 집으로 지을 수 있는 이용권을 모바일 카드로 선물해요.';
export const metadata: Metadata = { title, description, openGraph: { title, description, images: ['/og-gift.png'] } };
export default async function Page({ searchParams }: { searchParams: Promise<{ plan?: string | string[] }> }) {
  const u = await me(), plan = (await searchParams).plan, want = onSale(plan) ? plan : 'home', open = !!bankAccount();
  return <><Hit at="gift" /><Top /><main className="narrow"><h1>특별한 집들이 선물</h1>
    <p>이사한 친구에게 온라인 집을 선물해 보세요. 친구가 집 사진을 올리면 도트 그림으로 된 집이 지어지고, 다른 친구들을 초대할 수 있어요.</p>
    {!u && <Card v={{ to: '모카', from: '보리', note: '이사 축하해!\n네 집 꼭 구경시켜 줘.', look: 'peel' }} plan={want} />}
    <section className="card"><h2>이렇게 전해져요</h2><ol className="plain" style={{ paddingLeft: 20, listStyle: 'decimal' }}><li>집 크기를 고르고 카드에 한마디를 적어요</li><li>계좌로 입금하면 선물 카드 링크가 생겨요</li><li>카카오톡이나 문자로 친구에게 보내요</li><li>친구가 선물을 열고 자기 집을 지어요</li></ol><p className="soft">{SELL.map(k => `${PLANS[k].name} ${won(PLANS[k].price)}`).join(', ')}. 받는 친구가 내는 돈은 없고, 저절로 결제되지 않아요.</p></section>
    {!open ? <p className="note">아직 선물하기를 준비하고 있어요. 궁금한 점은 {CONTACT}로 알려 주세요.</p> : u ? <GiftForm name={u.name} want={want} /> : <a className="btn" href={'/join?next=' + encodeURIComponent('/gift?plan=' + want)}>가입하고 선물하기</a>}
  </main><Foot /></>;
}
