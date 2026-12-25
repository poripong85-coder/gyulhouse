import { HouseStage } from '@/components/HouseStage';
import { Foot, Top } from '@/components/Chrome';
import { SAMPLE } from '@/engine/sample.js';
import { DRAWS_PER_ROOM, PLANS, RENEW, tossReady, won } from '@/lib/site';
import type { House } from '@/lib/types';

export default function Home() {
  return (<>
    <Top />
    <main className="page">
      <section className="hero">
        <div className="copy">
          <h1>우리 집으로<br />놀러 와</h1>
          <p>집 사진을 올리면 온라인에서 문을 두드리고, 방을 구경하고, 소파에서 쉬어 갈 수 있는 작은 도트 집을 지어 드려요.</p>
          <a className="btn" href="/buy">우리 집 짓기</a>
          <p className="soft">견본으로 지은 모카네 집이에요. 문을 두드려 보세요.</p>
        </div>
        <HouseStage house={SAMPLE as House} noKeys />
      </section>
      <section className="narrow" style={{ maxWidth: 'none' }}><h2>네 걸음이면 집들이 준비 끝</h2>
        <ol className="steps"><li><b>가입</b>이메일로 간단하게</li><li><b>{tossReady() ? '결제' : '이용권 넣기'}</b>매달 내는 돈은 없어요</li><li><b>집 사진</b>방마다 한 장씩 올리고 이야기를 적어요</li><li><b>온라인 집 완성</b>초대 링크를 친구들에게 보내요</li></ol>
      </section>
      <section className="narrow" style={{ maxWidth: 'none' }}><h2>집 크기를 골라 주세요</h2>
        <div className="cards">{Object.entries(PLANS).map(([k, p]) => <article className="card" key={k}><h3>{p.name}</h3><p className="price">{won(p.price)}</p><p className="soft">{p.note}</p><ul className="plain"><li>방 {p.rooms}개까지</li><li>방마다 {DRAWS_PER_ROOM}번까지 그리기</li><li>안내 친구 고르기, 우리 집 문 맞추기</li><li>방명록과 초대 링크</li><li>1년 동안 열어 두기</li></ul><a className="btn" href={'/buy?plan=' + k}>{p.name} 짓기</a></article>)}</div>
      </section>
      <section className="narrow" style={{ maxWidth: 'none' }}><h2>궁금한 점</h2><div>
        <details><summary>우리 집이 인터넷에 공개되나요?</summary><p>초대 링크를 아는 사람만 들어올 수 있고 검색에는 나오지 않아요. 주소는 어디에도 적지 않고, 언제든 문을 닫을 수 있어요.</p></details>
        <details><summary>올린 사진은 어떻게 되나요?</summary><p>그림을 그리는 데만 써요. 집들이를 열면 완성한 방의 원본 사진을 서버에서 지워요.</p></details>
        <details><summary>그림이 마음에 안 들면요?</summary><p>방마다 {DRAWS_PER_ROOM}번까지 그릴 수 있어요. 안내 친구의 말과 눌러 볼 물건은 횟수 제한 없이 고칠 수 있어요.</p></details>
        <details><summary>1년이 지나면요?</summary><p>원하면 {won(RENEW.price)}에 1년씩 연장할 수 있어요. 저절로 결제되지 않아요. 연장하지 않으면 손님은 들어올 수 없지만 집은 지워지지 않고, 나중에 연장하면 다시 열려요.</p></details>
        <details><summary>환불할 수 있나요?</summary><p>방을 그리기 전에는 &lsquo;내 집&rsquo;에서 바로 취소할 수 있어요. 카드 결제는 전액 취소되고, 이용권은 다시 쓸 수 있게 돌아와요. 쓰지 않은 이용권은 산 곳에서 환불받아요.</p></details>
      </div></section>
    </main>
    <Foot />
  </>);
}
