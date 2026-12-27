import { redirect } from 'next/navigation';
import { Foot, Top } from '@/components/Chrome';
import { AuthForm } from '@/components/forms';
import { me } from '@/lib/auth';
import { mailReady } from '@/lib/mail';
import { CONTACT } from '@/lib/site';

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
  /* 우리 사이트 안의 주소로만 돌려보내요 */
  const n = (await searchParams).next, next = typeof n === 'string' && /^\/(?![\/\\])[\w\-\/?=&]*$/.test(n) ? n : '/my';
  if (await me()) redirect(next);
  return <><Top /><main className="narrow"><h1>다시 오셨네요</h1><AuthForm join={false} next={next} />{mailReady() ? <p><a href="/forgot">비밀번호를 잊었어요</a></p> : <details><summary>비밀번호를 잊었어요</summary><p>가입한 이메일 주소에서 {CONTACT}로 메일을 보내 주세요. 비밀번호를 새로 정하는 링크를 답장으로 드려요.</p></details>}</main><Foot /></>;
}
