import type { Metadata } from 'next';
import { Foot, Top } from '@/components/Chrome';
import { ResetForm } from '@/components/forms';
export const metadata: Metadata = { title: '비밀번호 새로 정하기 · 온라인 집들이', robots: { index: false }, referrer: 'no-referrer' };
export default async function Page({ params }: { params: Promise<{ token: string }> }) { return <><Top /><main className="narrow"><h1>비밀번호 새로 정하기</h1><ResetForm token={(await params).token} /></main><Foot /></>; }
