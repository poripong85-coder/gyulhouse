/* 상품과 가격. 값을 바꿀 땐 이 파일만 고치면 돼요. */
export type PlanId = 'home' | 'wide' | 'small' | 'big';
export const PLANS: Record<PlanId, { name: string; price: number; rooms: number }> = {
  home: { name: '방 3개 집', price: 9900, rooms: 3 },
  wide: { name: '방 5개 집', price: 13900, rooms: 5 },
  /* 예전에 팔던 이용권. 이제 팔지 않지만, 산 분의 공간 수와 입구는 그대로 지켜요. */
  small: { name: '작은 집', price: 19900, rooms: 6 },
  big: { name: '넓은 집', price: 29900, rooms: 12 }
};
/* 지금 파는 이용권 */
export const SELL = ['home', 'wide'] as const;
export const onSale = (k: unknown): k is (typeof SELL)[number] => (SELL as readonly unknown[]).includes(k);
/* 지은 집에 돈을 더 내고 더하는 것. max는 한 집에 담을 수 있는 공간 수예요. */
export const ADD = { room: 1900, door: 1500, max: 12 };
/* 처음 산 이용권에 들어 있는 기간과, 그 뒤에 한 번 연장할 때의 값과 기간 */
export const OPEN_DAYS = 365;
export const RENEW = { name: '1년 연장', price: 3900, days: 365 };
/* 꾸미기 상점에서 한 번에 충전할 수 있는 금액. 카카오페이로 바로 살 수 있게 되면 충전은 닫혀요. 물건 값은 src/engine/decor.js에 있어요. */
export const CHARGES = [1000, 3000, 5000];
/* 무료 맛보기: 공간 하나, AI 그림 한 번, 집들이를 연 날부터 7일. 받을 인원은 관리 화면에서 정해요. */
export const TASTE_DAYS = 7, TASTE_BYE = '놀러 와 줘서 고마워! 다음에는 더 많은 공간을 보여 줄게.';
export type Item = PlanId | 'renew';
export const itemName = (k: Item) => (k === 'renew' ? RENEW.name : PLANS[k].name);
export const dayText = (t: number) => new Date(t).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'long' });
export const DRAWS_PER_ROOM = 2;      // 공간마다 AI가 그려 주는 횟수 (처음 한 번 + 다시 그리기)
export const ATTEMPTS_PER_ROOM = 4;   // 실패까지 합친 상한
export const TASTE_ATTEMPTS = 2;      // 맛보기는 그림 한 번, 실패까지 합치면 두 번
export const CONTACT = process.env.CONTACT_EMAIL || '(문의 이메일 준비 중)';

/* 채널톡 플러그인 키. 화면에 그대로 나가는 공개 값이고, 비어 있으면 채팅 단추가 나오지 않아요. */
export const talkKey = () => { const k = (process.env.CHANNEL_PLUGIN_KEY || '').trim(); return /^[\w-]{8,80}$/.test(k) ? k : ''; };
/* 사업자 정보는 공개 저장소에 남지 않게 서버 설정값(BIZ_*)에서 읽어요. 비어 있으면 화면 아래에 '준비 중'으로 나와요. */
const E = process.env;
export const BUSINESS = { company: E.BIZ_COMPANY || '', owner: E.BIZ_OWNER || '', bizNo: E.BIZ_NO || '', salesNo: E.BIZ_SALES_NO || '', address: E.BIZ_ADDRESS || '', phone: E.BIZ_PHONE || '' };

export const won = (n: number) => n.toLocaleString('ko-KR') + '원';
export const siteUrl = () => (process.env.SITE_URL || process.env.RENDER_EXTERNAL_URL || 'http://localhost:3000').replace(/\/$/, '');
export const tossReady = () => !!(process.env.TOSS_CLIENT_KEY && process.env.TOSS_SECRET_KEY);
/* 이용권을 살 수 있는 곳(스마트스토어 상품 주소 등). 비어 있으면 문의 이메일을 안내해요. */
export const shopUrl = () => (/^https:\/\/\S+$/.test(process.env.SHOP_URL || '') ? process.env.SHOP_URL! : '');
/* 카카오페이: 시크릿 키와 가맹점 코드(CID)가 다 있어야 켜져요. 시험용 코드(TC로 시작)는 돈이 나가지 않아서 관리자에게만 보여요. */
/* 복사할 때 딸려 온 빈칸, 따옴표, 'SECRET_KEY ' 머리말은 지우고 써요. */
const clean = (v?: string) => (v || '').replace(/["'\s\u200b\ufeff]/g, '');
export const kakaoKeys = () => ({ secret: clean((process.env.KAKAOPAY_SECRET_KEY || '').replace(/^\s*(DEV_)?SECRET_KEY\s+/, '')), cid: clean(process.env.KAKAOPAY_CID) });
export const kakaoReady = () => { const k = kakaoKeys(); return !!(k.secret && k.cid); };
export const kakaoTest = () => kakaoReady() && kakaoKeys().cid.startsWith('TC');
/* 고객이 바로 결제할 수 있는지 */
export const kakaoLive = () => kakaoReady() && !kakaoTest();
export const payReady = () => tossReady() || kakaoLive();
export const testPay = () => !tossReady() && (process.env.NODE_ENV !== 'production' || process.env.ALLOW_TEST_PAY === '1');
/* 계좌이체로 신청받을 계좌. '은행 계좌번호 예금주'를 그대로 적어요. 비어 있으면 신청 칸이 나오지 않아요. */
/* 입금을 사람이 확인해서, 언제쯤 열리는지 신청 전후로 알려 줘요. */
export const bankWhen = (what: string) => `입금은 사람이 직접 확인해요. 보통 저녁 8시 전에 보내면 그날, 그 뒤에 보내면 다음 날 ${what}.`;
export const BANK_WHEN = bankWhen('집 짓기가 열려요');
export const bankAccount = () => (process.env.BANK_ACCOUNT || '').trim();
export const aiReady = () => !!process.env.ANTHROPIC_API_KEY;
