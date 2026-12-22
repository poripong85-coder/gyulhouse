import { createHash } from "node:crypto";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { referrals } from "@/db/schema";

/**
 * 초대 코드는 방문자 id에서 해시로 만든다. 따로 저장하지 않아도 늘 같은 코드가 나오고,
 * 코드만 보고 방문자 id(궁금해요 중복 방지에 쓰는 값)를 알아낼 수는 없다.
 */
export function referralCodeOf(visitorId: string): string {
  return createHash("sha256").update(`ref:${visitorId}`).digest("base64url").slice(0, 8);
}

/** 같은 방문자를 여러 번 넣어도 한 번만 센다. 자기 자신은 세지 않는다. */
export async function recordReferral(code: string, visitorId: string): Promise<void> {
  if (referralCodeOf(visitorId) === code) return;
  const db = await getDb();
  await db.insert(referrals).values({ visitorId, code }).onConflictDoNothing();
}

export async function countReferrals(code: string): Promise<number> {
  const db = await getDb();
  return db.$count(referrals, eq(referrals.code, code));
}
