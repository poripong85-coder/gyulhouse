import { randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { secureCookies } from "@/lib/auth";
import { kakaoAuthorizeUrl, kakaoEnabled } from "@/lib/kakao";
import { safeNext } from "@/lib/next-path";
import { getSiteUrl } from "@/lib/site";

/** 카카오 로그인 화면으로 보낸다. state는 돌아왔을 때 같은 브라우저인지 확인하는 값이다. */
export async function GET(request: Request) {
  const site = await getSiteUrl();
  if (!kakaoEnabled()) return NextResponse.redirect(`${site}/login`);

  const state = randomBytes(16).toString("base64url");
  const next = safeNext(new URL(request.url).searchParams.get("next"));
  (await cookies()).set("qs_oauth", JSON.stringify({ state, next }), {
    httpOnly: true,
    sameSite: "lax",
    secure: secureCookies,
    path: "/api/auth/kakao",
    maxAge: 600,
  });
  return NextResponse.redirect(kakaoAuthorizeUrl(`${site}/api/auth/kakao/callback`, state));
}
