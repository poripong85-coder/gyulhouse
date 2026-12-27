import { NextResponse } from 'next/server';
import { isAdmin, me, type User } from './auth';

export class Oops extends Error { constructor(public status: number, message: string) { super(message); } }
type Ctx<P> = { params: Promise<P> };

/* 모든 쓰기 요청이 지나가는 문: 다른 사이트에서 몰래 보낸 요청을 막고, 오류를 사람 말로 돌려줘요. */
export function api<P = object>(fn: (req: Request, p: P) => Promise<unknown>) {
  return async (req: Request, ctx: Ctx<P>) => {
    try {
      const origin = req.headers.get('origin');
      if (req.method !== 'GET' && origin && new URL(origin).host !== (req.headers.get('x-forwarded-host') || req.headers.get('host'))) throw new Oops(403, '잘못된 요청이에요.');
      const r = await fn(req, await ctx.params);
      return r instanceof Response ? r : NextResponse.json(r ?? { ok: true });
    } catch (e) {
      if (e instanceof Oops) return NextResponse.json({ error: e.message }, { status: e.status });
      console.error(e);
      return NextResponse.json({ error: '잠시 문제가 생겼어요. 조금 뒤에 다시 해 주세요.' }, { status: 500 });
    }
  };
}
export async function needUser(): Promise<User> { const u = await me(); if (!u) throw new Oops(401, '로그인이 필요해요.'); return u; }
export async function needAdmin() { if (!(await isAdmin())) throw new Oops(401, '관리자 로그인이 필요해요.'); }
export async function body(req: Request): Promise<Record<string, unknown>> { const b = await req.json().catch(() => null); if (!b || typeof b !== 'object' || Array.isArray(b)) throw new Oops(400, '내용을 읽지 못했어요.'); return b; }
export const text = (v: unknown, max: number) => (typeof v === 'string' ? v : '').replace(/[\u0000-\u0009\u000b-\u001f]/g, '').trim().slice(0, max);

const hits = new Map<string, number[]>();
export function limit(key: string, n: number, ms: number) {
  const now = Date.now(), a = (hits.get(key) || []).filter(t => t > now - ms);
  if (a.length >= n) throw new Oops(429, '너무 자주 시도했어요. 잠시 뒤에 다시 해 주세요.');
  a.push(now); hits.set(key, a); if (hits.size > 5000) for (const [k, v] of hits) if (v[v.length - 1] < now - 36e5) hits.delete(k);
}
export const onPhone = (req: Request) => /iPhone|iPad|Android|Mobile/i.test(req.headers.get('user-agent') || '');
export const ip = (req: Request) => req.headers.get('x-forwarded-for')?.split(',')[0].trim() || 'local';
