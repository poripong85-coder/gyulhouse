/* 집들이 선물하기. 화면과 서버가 함께 쓰는 부분이에요. */
import type { Look } from './invite';
export type GiftCard = { to: string; from: string; note: string; look: Look };
/* pending 입금 기다림, ready 친구가 열 수 있음, used 친구가 열었음, refunding 돌려주는 중, canceled 끝난 환불, void 관리자가 막음 */
export type GiftState = 'pending' | 'ready' | 'used' | 'refunding' | 'canceled' | 'void';
export const GIFT_STATE: Record<GiftState, string> = { pending: '입금 기다리는 중', ready: '아직 안 열었어요', used: '친구가 열었어요', refunding: '환불 처리 중', canceled: '환불한 선물', void: '쓸 수 없어요' };
export const giftTitle = (g: Pick<GiftCard, 'to' | 'from'>) => `${g.from ? g.from + '님이 ' : ''}${g.to ? g.to + '님에게 ' : ''}집들이 선물을 보냈어요`;
/* 메신저에 붙여 보낼 글. 번호가 아니라 링크를 보내서, 친구는 누르기만 하면 돼요. */
export const giftText = (g: GiftCard, link: string) => [`${giftTitle(g)} 🎁`, g.note && '\n' + g.note, '\n아래 링크를 누르면 온라인 집을 지을 수 있는 이용권이 들어 있어요.', link].filter(Boolean).join('\n');
