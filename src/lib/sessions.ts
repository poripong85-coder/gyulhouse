import { createHash, randomBytes } from "node:crypto";
import { and, eq, gt, lt } from "drizzle-orm";
import { getDb } from "@/db";
import { sessions, users } from "@/db/schema";
import { newId } from "./input";

export const SESSION_DAYS = 30;

function hash(token: string): string {
  return createHash("sha256").update(token).digest("base64url");
}

/** 처음 온 사람이면 회원을 만들고, 아니면 기존 회원을 찾는다 */
export async function findOrCreateUser(provider: "kakao" | "dev", providerId: string): Promise<string> {
  const db = await getDb();
  await db.insert(users).values({ id: newId("u"), provider, providerId }).onConflictDoNothing();
  const [user] = await db
    .select({ id: users.id })
    .from(users)
    .where(and(eq(users.provider, provider), eq(users.providerId, providerId)));
  return user.id;
}

/** 세션을 만들고 쿠키에 넣을 토큰을 돌려준다. 만료된 세션도 이때 치운다. */
export async function createSession(userId: string): Promise<string> {
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000);
  const db = await getDb();
  await db.delete(sessions).where(lt(sessions.expiresAt, new Date()));
  await db.insert(sessions).values({ tokenHash: hash(token), userId, expiresAt });
  return token;
}

export async function findSessionUser(token: string): Promise<string | undefined> {
  const db = await getDb();
  const [session] = await db
    .select({ userId: sessions.userId })
    .from(sessions)
    .where(and(eq(sessions.tokenHash, hash(token)), gt(sessions.expiresAt, new Date())));
  return session?.userId;
}

export async function deleteSession(token: string): Promise<void> {
  const db = await getDb();
  await db.delete(sessions).where(eq(sessions.tokenHash, hash(token)));
}
