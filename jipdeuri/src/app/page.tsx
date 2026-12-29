import { Hit } from '@/components/Hit';
import { Sample } from '@/components/Sample';
import { Foot, Top } from '@/components/Chrome';
import { redirect } from 'next/navigation';
import { Install } from '@/components/Install';
import { me } from '@/lib/auth';
import { tasteInfo } from '@/lib/taste';
import { GUIDES } from '@/engine/house.js';
import { ADD, bankAccount, DRAWS_PER_ROOM, PLANS, RENEW, SELL, TASTE_DAYS, payReady, won } from '@/lib/site';

export default async function Home({ searchParams }: { searchParams: Promise<{ app?: string }> }) {
  /* 설치한 앱으로 열면, 로그인한 사람은 바로 내 집으로 가요. */
  if ((await searchParams).app && await me()) redirect('/my');
  const taste = tasteInfo().open;
  return (<>
    <Hit at="home" /><Top />
    <main className="page">
      <section className="hero">
        <div className="copy">
          <h1>우리 집으로<br />놀러 와</h1>
          <p>집 사진을 올리면 온라인에서 문을 두드리고, 공간을 구경하고, 소파에서 쉬어 갈 수 있는 작은 도트 집을 지어 드려요.</p>
          {taste ? <div className="row"><a className="btn" href="/taste">무료로 맛보기</a><a className="btn ghost" href="/buy">우리 집 짓기</a></div> : <a className="btn" href="/buy">우리 집 짓기</a>}
        </div>
        <div className="show"><p>예시인 귤 하우스예요. 문을 두드려 보세요.</p><Sample /><p>다른 집도 궁금하다면 <a href="/cyan">시안 북스테이 온라인 집들이</a></p></div>
      </section>
      <section className="narrow" style={{ maxWidth: 'none' }}><h2>네 걸음이면 집들이 준비 끝</h2>
        <ol className="steps"><li><b>가입</b>이메일로 간단하게</li><li><b>{payReady() ? '결제' : bankAccount() ? '신청하고 입금' : '이용권 넣기'}</b>방 {PLANS.home.rooms}개나 {PLANS.wide.rooms}개 중에 골라요</li><li><b>집 사진</b>공간마다 한 장씩 올리고 이야기를 적어요</li><li><b>온라인 집 완성</b>초대 링크를 친구들에게 보내요</li></ol>
      </section>
      <section className="narrow" style={{ maxWidth: 'none' }}><h2>집 크기만 고르면 돼요</h2>
        <div className="cards">{SELL.map(k => <article className="card plan" key={k}><h3>{PLANS[k].name}</h3><p className="soft">{k === 'home' ? '좋아하는 곳만 골라 담아요' : '집 전체를 넉넉하게 담아요'}</p>
          <ul className="plain"><li><b>방 {PLANS[k].rooms}개</b>, 다시 그리기 {DRAWS_PER_ROOM - 1}번씩</li><li>아파트나 주택 입구, 어울리는 집 바깥 모습</li><li>안내 친구 {Object.keys(GUIDES).length}가지</li><li>집들이 초대장 만들기</li><li>방명록과 초대 링크</li></ul>
          <p className="cost">{won(PLANS[k].price)} · 1년 이용권</p><a className="btn" href={'/buy?plan=' + k}>{PLANS[k].name} 짓기</a></article>)}
        <article className="card plan"><h3>더하고 싶을 때만</h3><p className="soft">지은 뒤에 언제든 골라서 더해요</p>
          <ul className="plain"><li><b>공간 추가</b> 하나에 {won(ADD.room)}, 모두 {ADD.max}개까지</li><li><b>입구 바꾸기</b> {won(ADD.door)}. 나무 문이나 우리 집 문 사진까지, 바깥 모습도 함께</li></ul>
          <p className="soft" style={{ marginTop: 'auto', paddingTop: 12 }}>한 번만 내고, 저절로 결제되지 않아요.</p></article></div>
      </section>
      {bankAccount() && <section className="narrow" style={{ maxWidth: 'none' }}><h2>집들이 선물, 뭐 살지 고민된다면</h2><div className="card peel"><p>이사한 친구에게 온라인 집을 선물해 보세요. 한마디를 적은 카드를 카카오톡이나 문자로 보내면, 친구가 열어서 자기 집을 지어요.</p><a className="btn" href="/gift">특별한 집들이 선물하기</a></div></section>}
      <Install />
      <section className="narrow" style={{ maxWidth: 'none' }}><h2>궁금한 점</h2><div>
        <details><summary>우리 집도 귤 하우스처럼 나오나요?</summary><p>귤 하우스는 손으로 다듬은 예시예요. 우리 집은 AI가 사진을 보고 그려서, 사진에 따라 느낌이 다르거나 더 단순할 수 있어요.</p></details>
        {taste && <details><summary>먼저 해 볼 수 있나요?</summary><p>네, <a href="/taste">무료 맛보기</a>로 공간 하나를 지어 볼 수 있어요. AI 그림 1번이 들어 있고, 친구도 {TASTE_DAYS}일 동안 초대할 수 있어요. 마음에 들면 그 집에 이어서 지어요.</p></details>}
        <details><summary>집을 여러 채 지을 수 있나요?</summary><p>네, 한 번 가입하고 여러 채를 지을 수 있어요. 자취방, 부모님 댁, 작업실처럼 집마다 이용권이 하나씩 필요해요. 초대 링크와 방명록도 집마다 따로예요.</p></details>
        <details><summary>집들이 초대장은 뭔가요?</summary><p>제목, 날짜, 장소, 한마디를 적어 초대장을 만들고 &lsquo;초대장 띄우기&rsquo;를 누르면, 친구가 링크를 열었을 때 집 첫 화면에 초대장이 나와요. 집들이를 할 때마다 새로 만들 수 있고, 날짜가 지나면 저절로 내려가요.</p></details>
        <details><summary>우리 집이 인터넷에 공개되나요?</summary><p>초대 링크를 아는 사람만 들어올 수 있고 검색에는 나오지 않아요. 집 주소는 저희가 묻지 않고, 언제든 문을 닫을 수 있어요.</p></details>
        <details><summary>올린 사진은 어떻게 되나요?</summary><p>그림을 그리는 데만 써요. 집들이를 열면 완성한 공간의 원본 사진을 서버에서 지워요.</p></details>
        <details><summary>그림이 마음에 안 들면요?</summary><p>공간마다 다시 그리기 {DRAWS_PER_ROOM - 1}번이 들어 있어요. 그래도 아쉬운 공간은 손님에게 안 보이게 숨길 수 있어요. 안내 친구의 말과 눌러 볼 물건은 횟수 제한 없이 고칠 수 있어요.</p></details>
        <details><summary>따로 사는 것도 있나요?</summary><p>네, 원할 때만요. 공간은 하나에 {won(ADD.room)}, 입구 바꾸기는 {won(ADD.door)}이에요. 더하지 않아도 집은 기본 입구와 안내 친구로 완성돼요. 크리스마스 리스나 산타 모자 같은 장식은 원할 때만 <a href="/shop">꾸미기 상점</a>에서 살 수 있어요.</p></details>
        <details><summary>1년이 지나면요?</summary><p>원하면 {won(RENEW.price)}에 1년씩 연장할 수 있어요. 저절로 결제되지 않아요. 연장하지 않으면 손님은 들어올 수 없지만 집은 지워지지 않고, 나중에 연장하면 다시 열려요.</p></details>
        <details><summary>환불할 수 있나요?</summary><p>공간을 그리기 전에는 &lsquo;내 집&rsquo;에서 바로 취소할 수 있어요. 낸 돈은 전액 돌려 드리고, 이용권은 다시 쓸 수 있게 돌아와요. 쓰지 않은 이용권은 산 곳에서 환불받아요.</p></details>
        {bankAccount() && <details><summary>친구에게 선물할 수 있나요?</summary><p>네, <a href="/gift">집들이 선물하기</a>에서 카드에 한마디를 적고 계좌로 입금하면 선물 링크가 생겨요. 기한은 없고, 친구가 열기 전에는 취소하고 전액 돌려받을 수 있어요.</p></details>}
        <details><summary>더 물어보고 싶어요</summary><p><a href="/ask">문의와 제안</a>에 남겨 주세요. 나와 운영자만 볼 수 있어요.</p></details>
      </div></section>
    </main>
    <Foot />
  </>);
}
