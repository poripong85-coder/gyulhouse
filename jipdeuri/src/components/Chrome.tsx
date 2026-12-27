import Link from 'next/link';
import { me } from '@/lib/auth';
import { BUSINESS, CONTACT, talkKey } from '@/lib/site';
import { Logout } from './forms';
import { Talk } from './Talk';

export async function Top() {
  const u = await me();
  return <header className="top"><Link href="/" className="logo">온라인 집들이</Link><nav><Link href="/shop">상점</Link>{u ? <><Link href="/my">내 집</Link><Logout /></> : <Link href="/login">로그인</Link>}</nav></header>;
}
export function Foot() {
  /* 채운 칸만 보여 줘요. 사업자번호는 숫자만 적어도 000-00-00000 모양으로 바꿔요. */
  const b = BUSINESS, no = b.bizNo.replace(/^(\d{3})(\d{2})(\d{5})$/, '$1-$2-$3');
  const lines = [[b.company, b.owner && `대표 ${b.owner}`, no && `사업자등록번호 ${no}`, b.salesNo && `통신판매업신고 ${b.salesNo}`], [b.address, b.phone]].map(l => l.filter(Boolean).join(' · '));
  return (
    <footer className="foot">
      <p>{lines[0] || '사업자 정보 준비 중'}</p>
      {lines[1] && <p>{lines[1]}</p>}
      <p>호스팅 제공 Render</p>
      <p><Link href="/ask">문의와 제안</Link> · {CONTACT} · <Link href="/terms">이용약관과 환불</Link> · <Link href="/privacy">개인정보 안내</Link></p>
      {talkKey() && <Talk pluginKey={talkKey()} />}
    </footer>
  );
}
