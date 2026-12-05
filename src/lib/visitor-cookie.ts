/**
 * 미들웨어(엣지)와 서버 양쪽에서 쓰는 쿠키 이름. 여기에는 node 전용 코드를 두지 않는다.
 */

/** 로그인 전 단계에서 궁금해요 중복을 막기 위한 익명 방문자 쿠키 */
export const VISITOR_COOKIE = "qs_vid";

/** 초대 링크로 처음 들어온 방문자에게 붙는, 초대한 사람의 코드 */
export const REFERRER_COOKIE = "qs_ref";

/** 초대 코드 형식: base64url 8자 */
export function isReferralCode(value: unknown): value is string {
  return typeof value === "string" && /^[A-Za-z0-9_-]{8}$/.test(value);
}
