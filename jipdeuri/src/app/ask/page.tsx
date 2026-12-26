import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { AskBox } from '@/components/Ask';
import { asksOf, seenAnswers } from '@/lib/asks';
import { me } from '@/lib/auth';

export const metadata: Metadata = { title: '문의와 제안 · 온라인 집들이', robots: { index: false, follow: false } };
export default async function Page() {
  const u = await me(); if (!u) redirect('/login?next=/ask');
  const list = asksOf(u.id); seenAnswers(u.id);
  return <><Top /><main className="narrow"><h1>문의와 제안</h1><AskBox first={list} /></main><Foot /></>;
}
