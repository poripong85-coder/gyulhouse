import { createHash } from "node:crypto";

/**
 * 초대(바이럴) 기록. MVP라 프로세스 메모리에만 남는다.
 *
 * 초대 코드는 방문자 id에서 해시로 만든다. 저장소 없이도 서버를 재시작해도 같은 코드가 나오고,
 * 코드만 보고 방문자 id(궁금해요 중복 방지에 쓰는 값)를 알아낼 수는 없다.
 */
const holder = globalThis as unknown as { __referrals?: Map<string, Set<string>> };
holder.__referrals ??= new Map();
/** 초대 코드 → 그 코드로 처음 들어온 방문자 id들 */
const invited = holder.__referrals;

export function referralCodeOf(visitorId: string): string {
  return createHash("sha256").update(`ref:${visitorId}`).digest("base64url").slice(0, 8);
}

/** 같은 방문자를 여러 번 넣어도 한 번만 센다. 자기 자신은 세지 않는다. */
export function recordReferral(code: string, visitorId: string): void {
  if (referralCodeOf(visitorId) === code) return;
  const set = invited.get(code) ?? new Set<string>();
  set.add(visitorId);
  invited.set(code, set);
}

export function countReferrals(code: string): number {
  return invited.get(code)?.size ?? 0;
}
