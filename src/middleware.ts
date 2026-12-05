import { NextResponse, type NextRequest } from "next/server";
import { isReferralCode, REFERRER_COOKIE, VISITOR_COOKIE } from "@/lib/visitor-cookie";

const YEAR = 60 * 60 * 24 * 365;

/**
 * 첫 방문에 익명 방문자 id를 발급한다. 초대 링크(?ref=코드)로 들어왔다면 초대한 사람의 코드도 남긴다.
 * 같은 요청 안의 서버 컴포넌트도 읽을 수 있도록 요청 쿠키에도 넣어준다.
 *
 * 이미 방문한 적 있는 사람(방문자 쿠키가 있는 사람)은 초대로 세지 않는다.
 */
export function middleware(request: NextRequest) {
  if (request.cookies.has(VISITOR_COOKIE)) return NextResponse.next();

  const visitorId = crypto.randomUUID();
  const ref = request.nextUrl.searchParams.get("ref");
  const referred = isReferralCode(ref);

  request.cookies.set(VISITOR_COOKIE, visitorId);
  if (referred) request.cookies.set(REFERRER_COOKIE, ref);

  const response = NextResponse.next({ request: { headers: request.headers } });
  const options = { httpOnly: true, sameSite: "lax", path: "/", maxAge: YEAR } as const;
  response.cookies.set(VISITOR_COOKIE, visitorId, options);
  if (referred) response.cookies.set(REFERRER_COOKIE, ref, options);
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
