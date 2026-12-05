import { cookies } from "next/headers";
import { countReferrals, recordReferral, referralCodeOf } from "./referrals";
import { isReferralCode, REFERRER_COOKIE, VISITOR_COOKIE } from "./visitor-cookie";

export async function getVisitorId(): Promise<string | undefined> {
  return (await cookies()).get(VISITOR_COOKIE)?.value;
}

/**
 * 초대 링크로 들어온 방문자라면 초대한 사람에게 1명을 더한다(같은 사람은 한 번만).
 * 레이아웃에서 매 요청마다 부르지만 기록은 멱등이라 여러 번 불려도 괜찮다.
 */
export async function claimReferral(): Promise<void> {
  const jar = await cookies();
  const visitorId = jar.get(VISITOR_COOKIE)?.value;
  const ref = jar.get(REFERRER_COOKIE)?.value;
  if (visitorId && isReferralCode(ref)) recordReferral(ref, visitorId);
}

/** 내 초대 코드와, 그 코드로 온 친구 수 */
export async function getMyInvite(): Promise<{ code: string; friends: number } | undefined> {
  const visitorId = await getVisitorId();
  if (!visitorId) return undefined;
  const code = referralCodeOf(visitorId);
  return { code, friends: countReferrals(code) };
}
