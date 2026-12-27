import { isAdmin, me } from '@/lib/auth';
import { hit, source } from '@/lib/funnel';
import { api, body, ip, text } from '@/lib/http';

/* 방문 세기. 관리자와 심사용 계정, 자동으로 도는 프로그램은 세지 않아요. */
export const POST = api(async req => {
  const b = await body(req), ua = req.headers.get('user-agent') || '', tester = (process.env.KAKAOPAY_TESTER || '').trim().toLowerCase();
  if (/bot|crawl|spider|preview|headless/i.test(ua) || await isAdmin() || tester && (await me())?.email === tester) return;
  hit(text(b.at, 20), source(text(b.ref, 100).toLowerCase(), ua), ip(req) + ua);
});
