import type { Metadata } from 'next';
import { Hit } from '@/components/Hit';
import { Foot, Top } from '@/components/Chrome';
import { Cyan } from '@/components/Cyan';
import { tasteInfo } from '@/lib/taste';

const title = '시안 북스테이 온라인 집들이', description = '집에 가기 전 미리 둘러보고 싶을 때. 문을 똑똑 두드리고 광덕산 호두마을의 벽돌 뾰족집을 구경해 보세요.';
export const metadata: Metadata = { title, description, openGraph: { title, description, images: ['/cyan.png'], type: 'website', locale: 'ko_KR' } };

/* 예약 방법과 시간은 cyanhouse.kr에 적힌 대로예요. 바뀌면 여기도 고쳐요. */
export default function Page() {
  return <><Hit at="cyan" /><Top /><main className="wrap">
    <header><p className="eyebrow">집에 가기 전 미리 둘러보고 싶을 때</p><h1>시안 북스테이<span className="dot">.</span></h1><p className="sub">가족이 운영하는 광덕산 호두마을의 북스테이. 붉은 벽돌에 노란 벽, 북유럽 산장을 닮은 독채예요.</p></header>
    <Cyan />
    <section className="card"><h2>진짜 문을 두드리고 싶다면</h2>
      <ul className="plain"><li>충남 천안 광덕산 호두마을</li><li>일층과 이층을 통째로 쓰는 독채, 4인까지</li><li>오후 3시 입실, 오전 11시 퇴실</li></ul>
      <div className="row"><a className="btn" href="https://naver.me/FeXaVi3J" target="_blank" rel="noopener">네이버로 예약하기</a><a className="btn ghost" href="https://www.airbnb.co.kr/rooms/1488210354094882942" target="_blank" rel="noopener">에어비앤비</a></div>
      <p className="soft">날짜와 요금은 예약 사이트에서 확인해 주세요. <a href="https://cyanhouse.kr" target="_blank" rel="noopener">시안 홈페이지</a> · <a href="https://www.instagram.com/cyan_gallery.house" target="_blank" rel="noopener">인스타그램</a></p></section>
    <section className="card peel"><h2>우리 집도 이렇게 보여 주고 싶다면</h2><p>집 사진을 올리면 놀러 갈 수 있는 작은 도트 집을 지어 드려요.</p><a className="btn" href={tasteInfo().open ? '/taste' : '/'}>나도 만들어 보기</a></section>
    <p className="hint">시안 북스테이는 온라인 집들이를 만든 사람의 가족이 운영해요. 이 집은 사진을 보고 그린 뒤 손으로 다듬은 예시라서, AI가 지어 드리는 집과 느낌이 다를 수 있어요.</p>
  </main><Foot /></>;
}
