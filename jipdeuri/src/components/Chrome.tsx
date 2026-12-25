import Link from 'next/link';
import { me } from '@/lib/auth';
import { BUSINESS, CONTACT } from '@/lib/site';
import { Logout } from './forms';

export async function Top() {
  const u = await me();
  return <header className="top"><Link href="/" className="logo">온라인 집들이</Link><nav>{u ? <><Link href="/my">내 집</Link><Logout /></> : <Link href="/login">로그인</Link>}</nav></header>;
}
export function Foot() {
  const b = BUSINESS;
  return (
    <footer className="foot">
      <p>{b.company ? `${b.company} · 대표 ${b.owner} · 사업자등록번호 ${b.bizNo} · 통신판매업신고 ${b.salesNo}` : '사업자 정보 준비 중'}</p>
      {b.address && <p>{b.address} · {b.phone}</p>}
      <p>문의 {CONTACT} · <Link href="/terms">이용약관과 환불</Link> · <Link href="/privacy">개인정보 안내</Link></p>
    </footer>
  );
}
