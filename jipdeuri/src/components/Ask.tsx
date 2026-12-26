'use client';
import { useState } from 'react';
import { call, say } from './client';
import type { AdminAsk, Ask } from '@/lib/asks';

const KIND = { q: '궁금해요', idea: '제안해요' }, day = (t: number) => new Date(t).toLocaleDateString('ko-KR', { timeZone: 'Asia/Seoul', month: 'long', day: 'numeric' });
export function AskBox({ first }: { first: Ask[] }) {
  const [list, setList] = useState(first), [kind, setKind] = useState<'q' | 'idea'>('q'), [body, setBody] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [sent, setSent] = useState(false);
  return <><form className="card" onSubmit={async e => { e.preventDefault(); setBusy(true); setErr(''); setSent(false); try { setList(await call<Ask[]>('/api/asks', 'POST', { kind, body })); setBody(''); setSent(true); } catch (x) { setErr(say(x)); } setBusy(false); }}>
    <p>나와 운영자만 볼 수 있어요. 답변은 이 화면에서 확인해 주세요.</p>
    <div className="pick" role="radiogroup" aria-label="종류">{(['q', 'idea'] as const).map(k => <label key={k}><input type="radio" name="kind" checked={kind === k} onChange={() => setKind(k)} />{KIND[k]}</label>)}</div>
    <label className="f">내용<textarea rows={5} maxLength={1000} required value={body} onChange={e => { setBody(e.target.value); setSent(false); }} placeholder={kind === 'q' ? '어떤 점이 궁금하세요?' : '이런 게 있으면 좋겠어요'} /></label>
    {err && <p className="err" role="alert">{err}</p>}{sent && <p role="status"><b>잘 받았어요!</b></p>}<button className="btn" disabled={busy || body.trim().length < 2}>보내기</button></form>
    {list.length > 0 && <h2>내가 보낸 글</h2>}
    {list.map(a => <article className="card" key={a.id}><div className="row between"><span className="soft">{KIND[a.kind]} · {day(a.created)}</span><span className="badge">{a.answer ? (a.seen ? '답변 완료' : '새 답변') : '답변 기다리는 중'}</span></div><p className="said">{a.body}</p>{a.answer && <div className="note"><b>답변</b><p className="said">{a.answer}</p></div>}</article>)}</>;
}
export function AnswerBox({ a }: { a: AdminAsk }) {
  const [v, setV] = useState(a.answer || ''), [open, setOpen] = useState(!a.answer), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return <article className="card"><div className="row between"><b>{KIND[a.kind]}</b><span className="soft">{day(a.created)}</span></div><p className="said">{a.body}</p><p className="soft" style={{ overflowWrap: 'anywhere' }}>{a.user}{!a.email.startsWith('left-') && ` · ${a.email}`}</p>
    {!open ? <div className="note"><b>답변</b><p className="said">{a.answer}</p><button className="link" onClick={() => setOpen(true)}>답변 고치기</button></div> : <><label className="f">답변<textarea rows={4} maxLength={2000} value={v} onChange={e => setV(e.target.value)} /></label>{err && <p className="err" role="alert">{err}</p>}
      <button className="btn small" disabled={busy || !v.trim()} onClick={async () => { setBusy(true); setErr(''); try { await call('/api/admin', 'POST', { do: 'answer', id: a.id, text: v }); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } }}>답변 보내기</button></>}</article>;
}
