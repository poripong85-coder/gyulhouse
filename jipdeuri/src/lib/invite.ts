/* 집들이 초대장. 화면과 서버가 함께 쓰는 부분이에요. */
export type Invite = { id: string; title: string; day: string; time: string; place: string; note: string; look: Look; shown: boolean };
export const LOOKS = { peel: '귤', leaf: '잔디', sky: '하늘', pink: '분홍' } as const;
export type Look = keyof typeof LOOKS;
export const INVITES = 30;
/* 한국 날짜로 오늘. 날짜를 고르지 않은 초대장은 내릴 때까지 떠 있어요. */
export const today = (now = Date.now()) => new Date(now + 9 * 36e5).toISOString().slice(0, 10);
export const isOver = (v: Pick<Invite, 'day'>, now?: number) => !!v.day && v.day < today(now);
export function whenText({ day, time }: Pick<Invite, 'day' | 'time'>) {
  if (!day) return '';
  const [y, m, d] = day.split('-').map(Number), w = '일월화수목금토'[new Date(Date.UTC(y, m - 1, d)).getUTCDay()], head = `${m}월 ${d}일 ${w}요일`;
  if (!time) return head;
  const [h, n] = time.split(':').map(Number);
  return `${head} ${h < 12 ? '오전' : '오후'} ${h % 12 || 12}시${n ? ` ${n}분` : ''}`;
}
/* 메신저에 붙여 보낼 초대 글 */
export const inviteText = (v: Invite, link: string) => [v.title, '', whenText(v) && '언제: ' + whenText(v), v.place && '어디서: ' + v.place, v.note && '\n' + v.note, '\n먼저 온라인 집에 놀러 와', link].filter((x, i) => x || i === 1).join('\n');
