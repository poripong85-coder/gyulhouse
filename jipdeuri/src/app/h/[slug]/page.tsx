import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Hit } from '@/components/Hit';
import { GuestBook, type Note } from '@/components/GuestBook';
import { InvitePop } from '@/components/Invite';
import { HouseStage } from '@/components/HouseStage';
import { me } from '@/lib/auth';
import { all } from '@/lib/db';
import { bySlug, toHouse } from '@/lib/houses';
import { whenText } from '@/lib/invite';
import { inviteNow } from '@/lib/invites';
import { dayText } from '@/lib/site';
import { tasteInfo } from '@/lib/taste';

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const h = bySlug((await params).slug, (await me())?.id), v = h && !h.house.taste ? inviteNow(h.house.id) : null, title = v ? `${v.title} · ${h!.house.name}` : h ? `${h.house.name} · 온라인 집들이` : '온라인 집들이', description = (v?.day ? whenText(v) + '. ' : '') + '문을 똑똑 두드리면 안내 친구가 나와 집 안을 구경시켜 줘요.';
  return { title, description, robots: { index: false, follow: false }, openGraph: { title, description, images: ['/og.png'] } };
}
export default async function Page({ params }: P) {
  const slug = (await params).slug, taste = tasteInfo().open, f = bySlug(slug, (await me())?.id); if (!f) notFound();
  const invite = f.house.taste ? null : inviteNow(f.house.id), house = toHouse(f.house), notes = all<Note>('SELECT id,name,body,created FROM notes WHERE house_id=? ORDER BY created DESC LIMIT 100', f.house.id);
  return (
    <main className="wrap">
      {!f.owner && <Hit at="house" />}
      {f.owner && f.house.status !== 'open' && <p className="note">아직 닫힌 집이에요. 나에게만 보여요.</p>}
      {f.owner && f.house.status === 'open' && f.house.expires < Date.now() && <p className="note">기간이 끝나서 나에게만 보여요. {f.house.taste ? <><a href="/buy">1년 이용권으로 이어서 지으면</a> 다시 열려요.</> : <><a href="/my">연장하면</a> 다시 열려요.</>}</p>}
      <header><p className="eyebrow">{house.owner ? `집주인 ${house.owner}` : '온라인 집들이'}</p><h1>{house.name}<span className="dot">.</span></h1>{house.sub && <p className="sub">{house.sub}</p>}</header>
      {invite && <InvitePop v={invite} house={house} />}
      <HouseStage house={house} storageKey={'jip-found-' + slug} />
      {f.house.taste ? <section className="card peel"><h2>{f.owner ? '공간을 더 담고 싶다면' : '우리 집도 이렇게 보여 주고 싶다면'}</h2><p>{f.owner ? '1년 이용권으로 이 집에 이어서 지을 수 있어요. 방명록도 생겨요.' : `맛보기로 지은 집이에요. ${dayText(f.house.expires)}까지 놀러 올 수 있어요.`}</p><a className="btn" href={f.owner ? '/buy' : taste ? '/taste' : '/'}>{f.owner ? '이어서 짓기' : '나도 만들어 보기'}</a></section> : <GuestBook slug={slug} first={notes} owner={f.owner} />}
      <p className="hint">집 사진을 바탕으로 {f.house.rooms.some(r => r.art?.scene.type === 'ops') ? 'AI가 그린' : '만든'} 그림이에요. {!f.house.taste && <a href={taste ? '/taste' : '/'}>나도 만들어 보기</a>}</p>
    </main>
  );
}
