import { cookies } from "next/headers";
import { getUserId } from "./auth";
import { countReferrals, recordReferral, referralCodeOf } from "./referrals";
import type { Viewer } from "./types";
import { isReferralCode, isVisitorId, REFERRER_COOKIE, VISITOR_COOKIE } from "./visitor-cookie";

async function getVisitorId(): Promise<string | undefined> {
  const value = (await cookies()).get(VISITOR_COOKIE)?.value;
  return isVisitorId(value) ? value : undefined;
}

/** 지금 보고 있는 사람 */
export async function getViewer(): Promise<Viewer> {
  const [visitorId, userId] = await Promise.all([getVisitorId(), getUserId()]);
  return { visitorId, userId };
}

/**
 * 초대 링크로 들어온 방문자라면 초대한 사람에게 1명을 더한다(같은 사람은 한 번만).
 * 레이아웃에서 매 요청마다 부르지만 기록은 멱등이라 여러 번 불려도 괜찮다.
 */
export async function claimReferral(): Promise<void> {
  const ref = (await cookies()).get(REFERRER_COOKIE)?.value;
  const visitorId = await getVisitorId();
  if (visitorId && isReferralCode(ref)) await recordReferral(ref, visitorId);
}

/** 내 초대 코드와, 그 코드로 온 친구 수 */
export async function getMyInvite(): Promise<{ code: string; friends: number } | undefined> {
  const visitorId = await getVisitorId();
  if (!visitorId) return undefined;
  const code = referralCodeOf(visitorId);
  return { code, friends: await countReferrals(code) };
}
