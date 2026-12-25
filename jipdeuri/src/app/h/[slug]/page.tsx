import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { GuestBook, type Note } from '@/components/GuestBook';
import { HouseStage } from '@/components/HouseStage';
import { me } from '@/lib/auth';
import { all } from '@/lib/db';
import { bySlug, toHouse } from '@/lib/houses';

type P = { params: Promise<{ slug: string }> };
export async function generateMetadata({ params }: P): Promise<Metadata> {
  const h = bySlug((await params).slug, (await me())?.id), title = h ? `${h.house.name} · 온라인 집들이` : '온라인 집들이', description = '문을 똑똑 두드리면 안내 친구가 나와 집 안을 구경시켜 줘요.';
  return { title, description, robots: { index: false, follow: false }, openGraph: { title, description, images: ['/og.png'] } };
}
export default async function Page({ params }: P) {
  const slug = (await params).slug, f = bySlug(slug, (await me())?.id); if (!f) notFound();
  const house = toHouse(f.house), notes = all<Note>('SELECT id,name,body,created FROM notes WHERE house_id=? ORDER BY created DESC LIMIT 100', f.house.id);
  return (
    <main className="wrap">
      {f.owner && f.house.status !== 'open' && <p className="note">아직 닫힌 집이에요. 나에게만 보여요.</p>}
      {f.owner && f.house.status === 'open' && f.house.expires < Date.now() && <p className="note">기간이 끝나서 나에게만 보여요. <a href="/my">연장하면</a> 다시 열려요.</p>}
      <header><p className="eyebrow">{house.owner ? `집주인 ${house.owner}` : '온라인 집들이'}</p><h1>{house.name}<span className="dot">.</span></h1>{house.sub && <p className="sub">{house.sub}</p>}</header>
      <HouseStage house={house} storageKey={'jip-found-' + slug} />
      <GuestBook slug={slug} first={notes} owner={f.owner} />
      <p className="hint">집 사진을 바탕으로 {f.house.rooms.some(r => r.art?.scene.type === 'ops') ? 'AI가 그린' : '만든'} 그림이에요. <a href="/">우리 집도 짓기</a></p>
    </main>
  );
}
