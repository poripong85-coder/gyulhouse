import { notFound, redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { Maker } from '@/components/Maker';
import { me } from '@/lib/auth';
import { houseView, ownHouse } from '@/lib/houses';
import { aiReady, DRAWS_PER_ROOM, siteUrl } from '@/lib/site';
import type { HouseView } from '@/lib/types';

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params, u = await me(); if (!u) redirect('/login?next=/make/' + encodeURIComponent(id));
  let v: HouseView; try { v = houseView(ownHouse(id, u.id)); } catch { notFound(); }
  return <><Top /><main><Maker first={v} ai={aiReady()} base={siteUrl()} draws={DRAWS_PER_ROOM} /></main><Foot /></>;
}
