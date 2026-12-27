import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { TasteForm } from '@/components/forms';
import { me } from '@/lib/auth';
import { TASTE_DAYS } from '@/lib/site';
import { tasteHouse, tasteInfo } from '@/lib/taste';

export const metadata: Metadata = { title: '무료 맛보기 · 온라인 집들이' };
export default async function Page() {
  const u = await me(), had = u && tasteHouse(u.id); if (had) redirect('/make/' + had);
  const { open } = tasteInfo(); if (open && !u) redirect('/join?next=/taste');
  return <><Top /><main className="narrow"><h1>무료 맛보기</h1>{open ? <section className="card"><h2>공간 하나를 먼저 지어 보세요</h2>
    <ul className="plain"><li>집 사진 1장으로 공간 1개</li><li>AI 그림 1번</li><li>안내 친구와 입구 고르기</li><li>친구 초대 {TASTE_DAYS}일</li></ul>
    <p className="soft">한 사람에 한 번이고, 저절로 결제되는 돈은 없어요. 공간 더 담기, 다시 그리기, 방명록, 집들이 초대장은 1년 이용권에 들어 있어요. 마음에 들면 맛보기로 지은 집에 이어서 지을 수 있어요.</p><TasteForm /></section>
    : <section className="card"><h2>지금은 맛보기를 쉬고 있어요</h2><p>첫 화면의 귤 하우스는 언제든 둘러볼 수 있어요.</p><a className="btn" href="/">처음으로</a></section>}</main><Foot /></>;
}
