import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { login } from "@/lib/auth";
import { fetchKakaoId } from "@/lib/kakao";
import { safeNext } from "@/lib/next-path";
import { getSiteUrl } from "@/lib/site";

function readSaved(value: string | undefined): { state?: unknown; next?: unknown } {
  try {
    return JSON.parse(value ?? "{}") ?? {};
  } catch {
    return {};
  }
}

export async function GET(request: Request) {
  const site = await getSiteUrl();
  const params = new URL(request.url).searchParams;
  const jar = await cookies();
  const saved = readSaved(jar.get("qs_oauth")?.value);
  jar.delete({ name: "qs_oauth", path: "/api/auth/kakao" });

  const next = safeNext(saved.next);
  const retry = new URL("/login", site);
  retry.searchParams.set("next", next);

  // 카카오 화면에서 취소하고 돌아온 경우. 오류로 다루지 않는다.
  if (params.get("error") === "access_denied") return NextResponse.redirect(retry);

  retry.searchParams.set("error", "1");
  const code = params.get("code");
  if (!code || typeof saved.state !== "string" || params.get("state") !== saved.state) {
    return NextResponse.redirect(retry);
  }

  try {
    await login("kakao", await fetchKakaoId(code, `${site}/api/auth/kakao/callback`));
  } catch (error) {
    console.error("카카오 로그인 실패:", error);
    return NextResponse.redirect(retry);
  }
  return NextResponse.redirect(new URL(next, site));
}
