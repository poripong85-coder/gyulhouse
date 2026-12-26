import { all, one, run } from './db';

/* 문의와 제안: 쓴 사람과 관리자만 봐요. */
export type Ask = { id: string; kind: 'q' | 'idea'; body: string; created: number; answer: string | null; answered_at: number | null; seen: number };
export const asksOf = (userId: string) => all<Ask>('SELECT id,kind,body,created,answer,answered_at,seen FROM asks WHERE user_id=? ORDER BY created DESC LIMIT 100', userId).map(a => ({ ...a }));
export const newAnswers = (userId: string) => one<{ n: number }>('SELECT count(*) n FROM asks WHERE user_id=? AND answer IS NOT NULL AND seen=0', userId)!.n;
export const seenAnswers = (userId: string) => run('UPDATE asks SET seen=1 WHERE user_id=? AND answer IS NOT NULL AND seen=0', userId);
/* 화면으로 넘기려면 평범한 객체여야 해서 한 번 펼쳐요. 탈퇴한 회원은 답변을 볼 수 없어서 기다리는 목록에서 빼요. */
export type AdminAsk = Ask & { user: string; email: string };
export const asksFor = (done: boolean) => all<AdminAsk>(`SELECT a.id,a.kind,a.body,a.created,a.answer,a.answered_at,a.seen,u.name AS user,u.email FROM asks a JOIN users u ON u.id=a.user_id WHERE ${done ? 'a.answer IS NOT NULL ORDER BY a.answered_at DESC' : "a.answer IS NULL AND u.email NOT LIKE 'left-%' ORDER BY a.created"} LIMIT 100`).map(a => ({ ...a }));
