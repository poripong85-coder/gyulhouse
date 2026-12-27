import { newId } from '@/lib/auth';
import { byAI } from '@/lib/draw';
import { api, limit, needAdmin, Oops } from '@/lib/http';
import { MODELS, type ModelId } from '@/lib/models';
import { cleanPhoto } from '@/lib/photo';
import { aiReady } from '@/lib/site';
import type { Scene } from '@/lib/types';

/* 같은 사진을 AI 셋에게 그리게 해서 그림과 값을 견줘요. 사진은 저장하지 않고, 결과는 한 시간 동안 메모리에만 둬요. */
type Try = { state: 'wait' | 'done' | 'fail'; won: number; sec: number; scene?: Scene };
const g = globalThis as { __tries?: Map<string, { at: number; r: Record<ModelId, Try> }> }, tries = g.__tries ??= new Map();
export const GET = api(async req => { await needAdmin(); const t = tries.get(new URL(req.url).searchParams.get('id') || ''); if (!t) throw new Oops(404, '서버가 다시 켜져서 결과가 사라졌어요. 다시 해 주세요.'); return t.r; });
export const POST = api(async req => {
  await needAdmin(); if (!aiReady()) throw new Oops(503, 'ANTHROPIC_API_KEY가 없어서 그릴 수 없어요.'); limit('try', 10, 36e5);
  const { jpg } = await cleanPhoto(req), id = newId(), r = Object.fromEntries(Object.keys(MODELS).map(k => [k, { state: 'wait', won: 0, sec: 0 }])) as Record<ModelId, Try>, at = Date.now();
  for (const [k, t] of tries) if (t.at < at - 36e5) tries.delete(k);
  tries.set(id, { at, r });
  for (const k of Object.keys(MODELS) as ModelId[]) void byAI({ id: 'try-' + k, kind: 'room', name: '우리 공간', memo: '' }, jpg, k, won => { r[k].won = won; }).then(a => { r[k].scene = a.scene; r[k].state = 'done'; }, e => { console.error('try', k, e); r[k].state = 'fail'; }).finally(() => { r[k].sec = Math.round((Date.now() - at) / 1000); });
  return { id };
});
