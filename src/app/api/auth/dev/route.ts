import { NextResponse } from "next/server";
import { devLoginEnabled, login } from "@/lib/auth";
import { text } from "@/lib/input";
import { safeNext } from "@/lib/next-path";
import { getSiteUrl } from "@/lib/site";

/** 카카오 키 없이 개발할 때 쓰는 로그인. 운영에서는 없는 주소로 응답한다. */
export async function POST(request: Request) {
  if (!devLoginEnabled) return new NextResponse(null, { status: 404 });

  const form = await request.formData();
  await login("dev", text(form.get("name")).slice(0, 30) || "개발자");
  return NextResponse.redirect(new URL(safeNext(form.get("next")), await getSiteUrl()), 303);
}
