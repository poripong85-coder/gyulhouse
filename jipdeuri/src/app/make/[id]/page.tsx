import { notFound, redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { Maker } from '@/components/Maker';
import { addName, addsOf } from '@/lib/adds';
import { mayKakao, me } from '@/lib/auth';
import { houseView, ownHouse } from '@/lib/houses';
import { aiReady, bankAccount, CONTACT, kakaoTest, siteUrl } from '@/lib/site';
import { invitesOf } from '@/lib/invites';
import { goods } from '@/lib/wallet';
import type { HouseView } from '@/lib/types';

export default async function Page({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<{ tab?: string }> }) {
  const { id } = await params, u = await me(); if (!u) redirect('/login?next=/make/' + encodeURIComponent(id));
  let v: HouseView; try { v = houseView(ownHouse(id, u.id)); } catch { notFound(); }
  const more = { payer: u.name, account: bankAccount(), kakao: await mayKakao(), trial: kakaoTest(), contact: CONTACT, lines: addsOf(v.id).map(a => ({ id: a.id, name: addName(a), amount: a.amount, payer: a.status === 'pending' ? a.payment_key || '' : '', status: a.status, bank: a.method === 'bank' })) };
  return <><Top /><main><Maker first={v} ai={aiReady()} base={siteUrl()} more={more} mine={goods(u.id).map(g => g.item)} invites={invitesOf(v.id)} start={Math.max(0, ['0', '1', '2', '3'].indexOf((await searchParams).tab ?? '0'))} /></main><Foot /></>;
}
