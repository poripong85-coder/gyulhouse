import { cookies } from "next/headers";
import { cache } from "react";
import { createSession, deleteSession, findOrCreateUser, findSessionUser, SESSION_DAYS } from "./sessions";

const SESSION_COOKIE = "qs_sid";

export const secureCookies = process.env.NODE_ENV === "production";

/** 로그인한 회원 id. 한 요청 안에서는 한 번만 조회한다. */
export const getUserId = cache(async (): Promise<string | undefined> => {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  return token ? findSessionUser(token) : undefined;
});

export async function login(provider: "kakao" | "dev", providerId: string): Promise<void> {
  const token = await createSession(await findOrCreateUser(provider, providerId));
  (await cookies()).set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookies,
    path: "/",
    maxAge: SESSION_DAYS * 24 * 60 * 60,
  });
}

export async function logout(): Promise<void> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) await deleteSession(token);
  jar.delete(SESSION_COOKIE);
}

/** 운영자 회원번호는 ADMIN_USER_IDS에 쉼표로 적는다 */
export function isAdmin(userId: string | undefined): boolean {
  if (!userId) return false;
  return (process.env.ADMIN_USER_IDS ?? "")
    .split(",")
    .map((id) => id.trim())
    .includes(userId);
}

/** 이름만 적으면 들어가는 개발용 로그인. 운영에서는 항상 꺼져 있다. */
export const devLoginEnabled = process.env.NODE_ENV !== "production";
