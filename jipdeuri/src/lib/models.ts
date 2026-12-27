import { one, run } from './db';

/* 그림을 그리는 AI. 값은 100만 토큰에 몇 달러인지예요. (https://platform.claude.com/docs/en/about-claude/pricing) */
export const MODELS = {
  best: { name: '가장 꼼꼼한 AI', model: 'claude-opus-5-6', in: 4, out: 20, read: .2, fallback: true },
  mid: { name: '중간 AI', model: 'claude-sonnet-5-6', in: 2, out: 10, read: .1, fallback: true },
  light: { name: '가벼운 AI', model: 'claude-haiku-5-5', in: .1, out: .5, read: .01, fallback: false }
} as const;
export type ModelId = keyof typeof MODELS;
export const WON = 1450;   // 1달러를 몇 원으로 볼지
export const isModel = (v: unknown): v is ModelId => typeof v === 'string' && Object.hasOwn(MODELS, v);
export const modelNow = (): ModelId => { const v = one<{ v: string }>("SELECT v FROM settings WHERE k='draw_model'")?.v; return isModel(v) ? v : 'best'; };
export const setModel = (v: ModelId) => run("INSERT INTO settings(k,v) VALUES('draw_model',?) ON CONFLICT(k) DO UPDATE SET v=excluded.v", v);
export const spent = (since: number) => one<{ n: number; won: number }>('SELECT count(*) n, coalesce(sum(won),0) won FROM ai WHERE created>=?', since)!;
