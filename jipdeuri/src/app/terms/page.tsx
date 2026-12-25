import { Foot, Top } from '@/components/Chrome';
import { ATTEMPTS_PER_ROOM, CONTACT, DRAWS_PER_ROOM } from '@/lib/site';
export const metadata = { title: '이용약관과 환불 · 온라인 집들이' };
export default function Page() {
  return <><Top /><main className="narrow"><h1>이용약관과 환불</h1><div className="card">
    <h3>무엇을 드리나요</h3><p>올려 주신 집 사진을 바탕으로 온라인에서 둘러볼 수 있는 도트 집을 만들고, 결제일부터 1년 동안 링크로 열어 드려요. 방마다 {DRAWS_PER_ROOM}번까지 AI 그림을 그릴 수 있고, 실패한 시도를 합치면 {ATTEMPTS_PER_ROOM}번까지예요. 기간이 끝나기 전에 연장 방법을 이메일로 알려 드려요.</p>
    <h3>취소와 환불</h3><p>방을 하나도 그리지 않았다면 &lsquo;내 집&rsquo;에서 바로 전액 취소할 수 있어요. 첫 방을 그리기 시작하면 고객님의 집에 맞춘 제작이 시작되어 단순 변심으로는 환불되지 않아요. 첫 화면의 견본 집에서 완성된 모습을 미리 체험할 수 있어요.</p><p>서비스에 문제가 있어 쓸 수 없거나 결과물이 안내와 다르면 받은 날부터 3개월 안에, 그 사실을 안 날부터 30일 안에 {CONTACT}로 알려 주세요. 다시 만들어 드리거나 환불해 드려요.</p>
    <h3>올릴 수 있는 사진</h3><p>직접 찍었거나 쓸 권리가 있는 사진만 올려 주세요. 다른 사람의 얼굴, 주소, 서류가 보이는 사진은 올리지 말아 주세요. 다른 사람을 괴롭히거나 속이는 집은 닫을 수 있어요.</p>
    <h3>그림의 권리</h3><p>사진과 글의 권리는 집주인에게 있어요. 완성된 우리 집 화면은 개인 용도로 자유롭게 캡처하고 공유할 수 있어요. 집주인의 허락 없이 홍보에 쓰지 않아요.</p>
  </div></main><Foot /></>;
}
