import { redirect } from 'next/navigation';
import { Hit } from '@/components/Hit';
import { Foot, Top } from '@/components/Chrome';
import { AuthForm } from '@/components/forms';
import { me } from '@/lib/auth';

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  /* 우리 사이트 안의 주소로만 돌려보내요 */
  const n = (await searchParams).next, next = typeof n === 'string' && /^\/(?![\/\\])[\w\-\/?=&]*$/.test(n) ? n : '/my';
  if (await me()) redirect(next);
  return <><Hit at={next.startsWith('/taste') ? 'join-taste' : next.startsWith('/buy') ? 'join-buy' : 'join'} /><Top /><main className="narrow"><h1>집주인으로 가입하기</h1><AuthForm join={true} next={next} /></main><Foot /></>;
}
