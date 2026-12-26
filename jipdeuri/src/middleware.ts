import { NextResponse, type NextRequest } from 'next/server';

/* 내 주소(SITE_URL)를 붙인 뒤에는 처음 받은 onrender.com 주소로 온 손님을 새 주소로 보내요. SITE_URL이 없으면 아무 일도 안 해요. */
export function middleware(req: NextRequest) {
  const host = (req.headers.get('x-forwarded-host') || req.headers.get('host') || '').toLowerCase(), site = process.env.SITE_URL;
  if (!host.endsWith('.onrender.com') || !site || !URL.canParse(site) || new URL(site).host === host) return;
  return NextResponse.redirect(new URL(req.nextUrl.pathname + req.nextUrl.search, site), 307);
}
/* 서버 점검과 파일은 그대로 둬요. */
export const config = { runtime: 'nodejs', matcher: ['/((?!api/|_next/|.*\\.).*)'] };
