import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { ForgotForm } from '@/components/forms';
import { mailReady } from '@/lib/mail';
import { CONTACT } from '@/lib/site';

export const metadata: Metadata = { title: '비밀번호 찾기 · 온라인 집들이', robots: { index: false } };
export default function Page() { if (!mailReady()) redirect('/login'); return <><Top /><main className="narrow"><h1>비밀번호를 잊었어요</h1><ForgotForm contact={CONTACT} /></main><Foot /></>; }
