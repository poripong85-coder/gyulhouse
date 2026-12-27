import { Foot, Top } from '@/components/Chrome';
import { mailReady } from '@/lib/mail';
import { CONTACT, kakaoReady, kakaoTest, tossReady, talkKey } from '@/lib/site';
export const metadata = { title: '개인정보 안내 · 온라인 집들이' };
export default function Page() {
  return <><Top /><main className="narrow"><h1>개인정보 안내</h1><div className="card">
    <h3>모으는 정보</h3><p>가입할 때 이메일, 이름 또는 별명, 비밀번호(알아볼 수 없게 바꿔 저장). 집을 지을 때 집 사진과 적어 주신 글. 문의와 제안에 적어 주신 글. 결제할 때 주문 번호, 금액, 결제 수단 종류, 입금하는 분의 이름, 이용권 번호, 충전하고 쓴 기록과 산 물건. 돈을 돌려드릴 때 알려 주신 계좌. 카드 번호는 저희에게 오지 않아요.</p>
    <h3>방문 수</h3><p>어느 화면을 몇 명이 봤는지, 인스타그램이나 검색처럼 어디에서 왔는지 날짜별 숫자만 세요. 쿠키를 쓰지 않고, 누가 봤는지는 저장하지 않아요.</p>
    <h3>쓰는 곳</h3><p>로그인, 온라인 집 제작, 결제와 환불, 문의 답변에만 써요.</p>
    <h3>집 사진</h3><p>올릴 때 촬영 위치 같은 숨은 정보를 지워요. 집들이를 열면 완성한 공간의 원본 사진을 저희 서버에서 지워요. 그 전에도 &lsquo;공간 빼기&rsquo;나 문의로 지울 수 있어요.</p>
    <h3>맡기는 곳</h3><p>{tossReady() && '결제: 토스페이먼츠. '}{kakaoReady() && !kakaoTest() && '간편결제: 카카오페이. '}{mailReady() && '비밀번호 메일 보내기: 미국 Resend(Plus Five Five, Inc.), 이메일 주소만 전달해요. '}{talkKey() && '채팅 문의: 주식회사 채널코퍼레이션(채널톡). 문의하기 단추를 누른 분만, 대화 내용과 접속 기기, 보고 있던 화면 주소가 전달돼요. '}그림 그리기: 미국 Anthropic PBC. AI 그림을 고르면 공간 사진, 공간 이름, 이야기가 그릴 때마다 인터넷으로 전송되고, Anthropic은 안전 점검을 위해 최대 30일 보관할 수 있어요. 원하지 않으면 &lsquo;사진 그대로 도트로&rsquo;를 골라 주세요. 이 방식은 사진을 AI 회사로 보내지 않아요.</p><p>서버: 미국 Render Services, Inc.의 싱가포르 서버. 가입 정보, 집 사진과 글, 결제 기록이 서비스를 쓰는 동안 이 서버에 보관돼요.</p>
    <h3>보관 기간</h3><p>&lsquo;내 집&rsquo;에서 탈퇴하면 이메일, 이름, 집, 사진을 바로 지워요. 고장에 대비한 백업에서는 7일 안에 사라져요. 다만 법에 따라 계약과 결제 기록은 5년, 문의와 소비자 불만 기록은 3년 보관해요.</p>
    <h3>내 권리</h3><p>언제든 내 정보를 보거나 고치거나 지워 달라고 할 수 있어요. {CONTACT}로 알려 주세요.</p>
  </div></main><Foot /></>;
}
