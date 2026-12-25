import type { Metadata } from 'next';
import { AdminLogin, CodeMaker, CodeTools } from '@/components/Admin';
import { isAdmin } from '@/lib/auth';
import { listCodes } from '@/lib/codes';
import { one } from '@/lib/db';
import { itemName, siteUrl, won } from '@/lib/site';

export const metadata: Metadata = { title: '이용권 · 온라인 집들이', robots: { index: false, follow: false } };
const PER = 50, day = (t: number) => new Date(t).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul' });
export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!(await isAdmin())) return <main className="narrow"><h1>이용권</h1><AdminLogin /></main>;
  const s = await searchParams, q = String(s.q ?? '').trim().slice(0, 100), page = Math.min(1e5, Math.max(0, Math.floor(Number(s.p)) || 0)), rows = listCodes(q, PER + 1, page * PER), base = siteUrl();
  const sum = one<{ unused: number; used: number }>('SELECT coalesce(sum(order_id IS NULL AND void_at IS NULL),0) unused, coalesce(sum(order_id IS NOT NULL AND void_at IS NULL),0) used FROM codes')!;
  const link = (p: number) => `/admin/codes?p=${p}&q=${encodeURIComponent(q)}`;
  return <main className="narrow">
    <div className="row between"><h1>이용권</h1><a href="/admin">관리로</a></div>
    <p>아직 안 쓴 이용권 <b>{sum.unused}장</b> · 쓴 이용권 <b>{sum.used}장</b></p>
    <CodeMaker base={base} />
    <h2>만든 이용권</h2>
    <form className="row"><input name="q" defaultValue={q} aria-label="번호, 메모, 이메일로 찾기" placeholder="번호, 메모, 이메일" /><button className="btn small">찾기</button></form>
    {rows.length === 0 && <p className="soft">{q ? '찾는 이용권이 없어요.' : '아직 만든 이용권이 없어요.'}</p>}
    {rows.slice(0, PER).map(c => <article className="card" key={c.code}>
      <div className="row between"><h3>{c.code}</h3><span className="badge">{c.void_at ? '막음' : c.order_id ? '썼어요' : '안 썼어요'}</span></div>
      <p style={{ overflowWrap: 'anywhere' }}>{itemName(c.plan)} · {c.amount ? won(c.amount) : '선물'} · {day(c.created)}에 만듦{c.memo && <><br />{c.memo}</>}{c.used_at && <><br />{day(c.used_at)}에 {c.email?.includes('@') ? c.email : '탈퇴한 회원'}</>}</p>
      {!c.void_at && !c.order_id && <CodeTools code={c.code} plan={c.plan} base={base} />}</article>)}
    {(page > 0 || rows.length > PER) && <div className="row between">{page > 0 ? <a href={link(page - 1)}>최근 이용권</a> : <span />}{rows.length > PER && <a href={link(page + 1)}>지난 이용권</a>}</div>}
  </main>;
}
