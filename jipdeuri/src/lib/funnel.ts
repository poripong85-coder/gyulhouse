import { createHash, randomBytes } from 'node:crypto';
import { all, one, run } from './db';

/* 손님이 어디까지 왔는지 세요. 화면 이름과 온 곳, 날짜별 숫자만 저장하고 누가 왔는지는 적지 않아요.
   같은 사람이 하루에 여러 번 봐도 한 번으로 치려고, 알아볼 수 없게 섞은 값을 그날 동안만 기억(메모리)에 둬요. */
export const STEPS = ['home', 'cyan', 'join-taste', 'join-buy', 'join', 'house', 'gift', 'gift-open'] as const;
export const FROM = { insta: '인스타그램', threads: '스레드', kakao: '카카오톡', search: '검색', other: '다른 곳', direct: '바로 들어옴' } as const;
export type From = keyof typeof FROM;
const g = globalThis as { __hit?: { day: string; salt: string; seen: Set<string> } };
const dayOf = (t: number) => new Date(t + 9 * 36e5).toISOString().slice(0, 10);

export function source(ref: string, ua: string): From {
  if (/barcelona/i.test(ua) || /(^|\.)threads\.(com|net)$/.test(ref)) return 'threads';
  if (/instagram/i.test(ua) || /(^|\.)instagram\.com$/.test(ref)) return 'insta';
  if (/kakaotalk/i.test(ua) || /(^|\.)kakao\.com$/.test(ref)) return 'kakao';
  if (/(^|\.)(google|naver|daum|bing)\.[a-z.]+$/.test(ref)) return 'search';
  return ref ? 'other' : 'direct';
}
export function hit(step: string, from: string, who: string) {
  if (!(STEPS as readonly string[]).includes(step) || !(from in FROM)) return;
  const day = dayOf(Date.now()); if (g.__hit?.day !== day) g.__hit = { day, salt: randomBytes(16).toString('hex'), seen: new Set() };
  const h = g.__hit, k = createHash('sha256').update(h.salt + step + who).digest('base64'); if (h.seen.has(k) || h.seen.size > 200_000) return;
  h.seen.add(k); run('INSERT INTO hits(day,step,src,n) VALUES(?,?,?,1) ON CONFLICT(day,step,src) DO UPDATE SET n=n+1', day, step, from);
}

/* 최근 며칠 동안 가입한 사람이 지금 어디까지 왔는지. 심사용 계정과 시험 결제는 빼요. */
export function funnel(days: number) {
  const since = Date.parse(dayOf(Date.now() - (days - 1) * 864e5) + 'T00:00:00+09:00'), day = dayOf(since), tester = (process.env.KAKAOPAY_TESTER || '').trim().toLowerCase();
  const seen = (...s: string[]) => one<{ n: number }>(`SELECT coalesce(sum(n),0) n FROM hits WHERE day>=? AND step IN (${s.map(() => '?').join(',')})`, day, ...s)!.n;
  const u = one<Record<'joined' | 'started' | 'photo' | 'drawn' | 'opened' | 'asked' | 'paid', number>>(`SELECT count(*) joined, coalesce(sum(started),0) started, coalesce(sum(photo),0) photo, coalesce(sum(drawn),0) drawn, coalesce(sum(opened),0) opened, coalesce(sum(asked),0) asked, coalesce(sum(paid),0) paid FROM (SELECT
    EXISTS(SELECT 1 FROM houses h WHERE h.user_id=u.id) started,
    EXISTS(SELECT 1 FROM rooms r JOIN houses h ON h.id=r.house_id WHERE h.user_id=u.id AND r.kind='room') photo,
    EXISTS(SELECT 1 FROM rooms r JOIN houses h ON h.id=r.house_id WHERE h.user_id=u.id AND r.kind='room' AND r.art IS NOT NULL) drawn,
    EXISTS(SELECT 1 FROM houses h WHERE h.user_id=u.id AND h.status='open') opened,
    EXISTS(SELECT 1 FROM orders o WHERE o.user_id=u.id AND o.plan IN ('home','wide','small','big') AND (o.status='pending' AND o.method='bank' OR o.status='paid' AND o.method NOT IN ('test','kakao-test'))) asked,
    EXISTS(SELECT 1 FROM orders o WHERE o.user_id=u.id AND o.plan IN ('home','wide','small','big') AND o.status='paid' AND o.method NOT IN ('test','kakao-test')) paid
    FROM users u WHERE u.created>=? AND u.email<>?)`, since, tester)!;
  const from = all<{ src: From; n: number }>("SELECT src,sum(n) n FROM hits WHERE day>=? AND step IN ('home','cyan') GROUP BY src ORDER BY n DESC", day);
  const first = one<{ d: string | null }>('SELECT min(day) d FROM hits')!.d;
  return { home: seen('home'), cyan: seen('cyan'), form: seen('join-taste', 'join-buy', 'join'), formTaste: seen('join-taste'), formBuy: seen('join-buy'), guests: seen('house'), gift: seen('gift'), giftOpen: seen('gift-open'), from, first, ...u };
}
