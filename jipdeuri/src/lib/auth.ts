import { createHash, randomBytes, scrypt as _scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { cookies } from 'next/headers';
import { one, run } from './db';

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
  (await cookies()).set('sid', token, { httpOnly: true, sameSite: 'lax', secure: (process.env.SITE_URL || '').startsWith('https'), path: '/', maxAge: ms / 1000 });
}
export async function endSession() { const c = await cookies(), t = c.get('sid')?.value; if (t) run('DELETE FROM sessions WHERE token=?', sha(t)); c.delete('sid'); }
export async function me(): Promise<User | null> {
  const t = (await cookies()).get('sid')?.value; if (!t) return null;
  return one<User>('SELECT u.id,u.email,u.name FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token=? AND s.expires>?', sha(t), Date.now()) ?? null;
}
