import { notFound, redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { Maker } from '@/components/Maker';
import { me } from '@/lib/auth';
import { houseView, ownHouse } from '@/lib/houses';
import { aiReady, DRAWS_PER_ROOM, siteUrl } from '@/lib/site';
import { goods } from '@/lib/wallet';
import type { HouseView } from '@/lib/types';

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params, u = await me(); if (!u) redirect('/login?next=/make/' + encodeURIComponent(id));
  let v: HouseView; try { v = houseView(ownHouse(id, u.id)); } catch { notFound(); }
  return <><Top /><main><Maker first={v} ai={aiReady()} base={siteUrl()} draws={v.taste ? 1 : DRAWS_PER_ROOM} mine={goods(u.id).map(g => g.item)} start={(await searchParams).tab === '1' ? 1 : 0} /></main><Foot /></>;
}
