import { createHash, createHmac, randomBytes, scrypt as _scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { cookies } from 'next/headers';
import { one, run, tx } from './db';
import { kakaoReady, kakaoTest, siteUrl, testPay, tossReady } from './site';

const scrypt = promisify(_scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>;
const sha = (s: string) => createHash('sha256').update(s).digest('hex');
export type User = { id: string; email: string; name: string };
const DAYS = 30;

export const newId = (n = 12) => { const A = '23456789abcdefghijkmnpqrstuvwxyz'; return [...randomBytes(n)].map(b => A[b % 32]).join(''); };
export async function hashPw(pw: string) { const s = randomBytes(16); return s.toString('hex') + ':' + (await scrypt(pw, s, 64)).toString('hex'); }
export async function checkPw(pw: string, stored: string) { const [s, h] = stored.split(':'); return timingSafeEqual(await scrypt(pw, Buffer.from(s, 'hex'), 64), Buffer.from(h, 'hex')); }

export async function startSession(userId: string) {
  const token = randomBytes(32).toString('base64url'), ms = DAYS * 864e5;
  run('DELETE FROM sessions WHERE expires<?', Date.now());
  run('INSERT INTO sessions VALUES(?,?,?)', sha(token), userId, Date.now() + ms);
  (await cookies()).set('sid', token, { httpOnly: true, sameSite: 'lax', secure: siteUrl().startsWith('https'), path: '/', maxAge: ms / 1000 });
}
export async function endSession() { const c = await cookies(), t = c.get('sid')?.value; if (t) run('DELETE FROM sessions WHERE token=?', sha(t)); c.delete('sid'); }
export async function me(): Promise<User | null> {
  const t = (await cookies()).get('sid')?.value; if (!t) return null;
  return one<User>('SELECT u.id,u.email,u.name FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?', sha(t), Date.now()) ?? null;
}

/* 비밀번호 새로 정하기: 정한 시간 동안 한 번만 쓸 수 있는 링크. 링크 원문은 저장하지 않아요. */
export function makeReset(userId: string, hours = 24) {
  const token = randomBytes(24).toString('base64url');
  run('DELETE FROM resets WHERE user_id=? OR expires<?', userId, Date.now()); run('INSERT INTO resets VALUES(?,?,?)', sha(token), userId, Date.now() + hours * 36e5); return token;
}
export async function spendReset(token: string, pw: string) {
  const hash = await hashPw(pw);
  return tx(() => {
    const r = one<{ user_id: string }>('SELECT user_id FROM resets WHERE token=? AND expires>?', sha(token), Date.now()); if (!r) return null;
    run('DELETE FROM resets WHERE user_id=?', r.user_id); run('DELETE FROM sessions WHERE user_id=?', r.user_id); run('UPDATE users SET pw=? WHERE id=?', hash, r.user_id); return r.user_id;
  });
}

/* 관리자: 회원과 따로, ADMIN_PASSWORD 하나로 들어가요. 비밀번호를 바꾸면 예전 로그인은 바로 끊겨요. */
const adminPw = () => { const p = process.env.ADMIN_PASSWORD || ''; return p.length >= 12 ? p : ''; };
export const adminReady = () => !!adminPw();
const sign = (exp: string) => createHmac('sha256', adminPw()).update('admin:' + exp).digest('base64url');
const same = (a: string, b: string) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
export async function adminLogin(pw: string) {
  if (!adminPw() || !same(pw, adminPw())) return false;
  const exp = String(Date.now() + 12 * 36e5); (await cookies()).set('adm', exp + '.' + sign(exp), { httpOnly: true, sameSite: 'strict', secure: siteUrl().startsWith('https'), path: '/', maxAge: 12 * 3600 }); return true;
}
export async function adminLogout() { (await cookies()).delete('adm'); }
export async function isAdmin() { if (!adminPw()) return false; const [exp, sig] = ((await cookies()).get('adm')?.value || '').split('.'); return !!sig && Number(exp) > Date.now() && same(sig, sign(exp)); }
/* 토스 키를 넣기 전에는 관리자만 돈 없이 끝까지 지어 볼 수 있어요. */
/* 시험용 카카오페이는 관리자와, 가맹 심사에 알려 준 계정 하나(KAKAOPAY_TESTER)만 눌러 볼 수 있어요. */
const isTester = async () => { const t = (process.env.KAKAOPAY_TESTER || '').trim().toLowerCase(); return !!t && (await me())?.email === t; };
export const mayKakao = async () => kakaoReady() && (!kakaoTest() || await isAdmin() || await isTester());
export const mayTest = async () => testPay() || (!tossReady() && await isAdmin());
