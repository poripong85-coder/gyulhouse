'use client';
import { useEffect, useRef, useState } from 'react';
import { painter } from '@/engine/house.js';
import { INVITES, inviteText, isOver, LOOKS, today, whenText, type Invite, type Look } from '@/lib/invite';
import type { House } from '@/lib/types';
import { call, say } from './client';

/* 초대장 한 장. 우리 집 바깥 모습과 안내 친구를 함께 그려요. */
function Card({ v, house }: { v: Omit<Invite, 'id' | 'shown'>; house: House }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const p = painter(ref.current!.getContext('2d')!, true), look = { ...house.guide, wear: house.wear }; p.sky('day'); p.outside(1, house.home, look, house.door, true, true); p.guide({ x: 118, y: 112, scale: 3, wave: true }, .1, look); }, [house]);
  return <div className={'invite ' + v.look}><canvas ref={ref} width={160} height={120} aria-hidden="true" /><div className="in"><p className="soft">{house.name} 초대장</p><h2>{v.title || '우리 집으로 놀러 와'}</h2>
    {(v.day || v.place) && <dl>{v.day && <div><dt>언제</dt><dd>{whenText(v)}</dd></div>}{v.place && <div><dt>어디서</dt><dd>{v.place}</dd></div>}</dl>}{v.note && <p className="msg">{v.note}</p>}</div></div>;
}
/* 손님이 집에 오면 첫 화면에 떠요. 닫아도 다시 볼 수 있어요. */
export function InvitePop({ v, house }: { v: Invite; house: House }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current!; if (!d.open) d.showModal(); }, []);
  return <><button type="button" className="btn small" style={{ alignSelf: 'flex-start' }} onClick={() => ref.current!.showModal()}>초대장 보기</button>
    <dialog ref={ref} className="pop-invite" aria-label={v.title}><Card v={v} house={house} /><button type="button" className="btn" autoFocus onClick={() => ref.current!.close()}>놀러 가기</button></dialog></>;
}

const BLANK = { title: '', day: '', time: '', place: '', note: '', look: 'peel' as Look };
/* 집주인이 초대장을 만들고, 하나를 골라 띄워요. */
export function Invites({ first, house, id, link, open }: { first: Invite[]; house: House; id: string; link: string; open: boolean }) {
  const [list, setList] = useState(first), [f, setF] = useState<typeof BLANK & { id?: string } | null>(first.length ? null : BLANK), [busy, setBusy] = useState(false), [err, setErr] = useState(''), [ask, setAsk] = useState(''), [copied, setCopied] = useState('');
  const send = async (method: string, d: object, done?: () => void) => { setBusy(true); setErr(''); try { setList(await call<Invite[]>('/api/invites', method, d)); done?.(); } catch (x) { setErr(say(x)); } setBusy(false); };
  const set = (p: Partial<typeof BLANK>) => setF(o => ({ ...o!, ...p })), save = (show: boolean) => send('POST', { ...f, house: id, show }, () => setF(null)), now = list.find(v => v.shown && !isOver(v));
  return <>
    {err && <p className="err" role="alert">{err}</p>}
    <p className="note">초대장을 띄우면 친구가 집 링크를 열었을 때 첫 화면에 나와요. 한 번에 하나만 뜨고, 날짜가 지나면 저절로 내려가요. {!open && <b>지금은 집이 닫혀 있어요. 집들이를 열어야 친구가 볼 수 있어요.</b>}</p>
    {f ? <form className="card" onSubmit={e => { e.preventDefault(); void save(true); }}><h2>{f.id ? '초대장 고치기' : '새 초대장'}</h2>
      <label className="f">제목<input value={f.title} required maxLength={30} placeholder="예: 우리 집 첫 집들이에 초대해" onChange={e => set({ title: e.target.value })} /></label>
      <div className="pair"><label className="f">날짜<input type="date" value={f.day} min={today()} onChange={e => set({ day: e.target.value })} /></label><label className="f">시간<input type="time" value={f.time} disabled={!f.day} onChange={e => set({ time: e.target.value })} /></label></div>
      <label className="f">장소<input value={f.place} maxLength={60} placeholder="예: 우리 집, 합정역 근처" onChange={e => set({ place: e.target.value })} /></label><p className="soft">링크를 아는 사람은 모두 볼 수 있어요. 자세한 주소와 비밀번호는 따로 알려 주세요.</p>
      <label className="f">한마디<textarea value={f.note} maxLength={200} placeholder="예: 선물은 괜찮아. 편한 옷 입고 와!" onChange={e => set({ note: e.target.value })} /></label>
      <fieldset className="f"><legend>색</legend><div className="pick">{(Object.keys(LOOKS) as Look[]).map(k => <label key={k}><input type="radio" name="look" checked={f.look === k} onChange={() => set({ look: k })} />{LOOKS[k]}</label>)}</div></fieldset>
      <h3>미리보기</h3><Card v={f} house={house} />
      <button className="btn" disabled={busy || !f.title.trim()}>초대장 띄우기</button><div className="row"><button type="button" className="btn ghost small" disabled={busy || !f.title.trim()} onClick={() => void save(false)}>저장만 하기</button>{list.length > 0 && <button type="button" className="link" onClick={() => { setErr(''); setF(null); }}>그만두기</button>}</div></form>
      : list.length < INVITES && <button type="button" className="btn" onClick={() => setF(BLANK)}>새 초대장 만들기</button>}
    {!f && now && open && <a className="btn ghost" href={link} target="_blank">띄운 모습 보기</a>}
    {!f && list.map(v => { const over = isOver(v), up = v.shown && !over; return <div className={up ? 'card peel' : 'card'} key={v.id}><div className="row between"><h3>{v.title}</h3><span className="badge">{up ? '띄우는 중' : over ? '지난 초대장' : '보관 중'}</span></div>{(v.day || v.place) && <p>{[whenText(v), v.place].filter(Boolean).join(' · ')}</p>}
      {ask === v.id ? <div className="row"><span>이 초대장을 지울까요?</span><button type="button" className="btn small" disabled={busy} onClick={() => void send('DELETE', { id: v.id }, () => setAsk(''))}>지우기</button><button type="button" className="link" onClick={() => setAsk('')}>그대로 두기</button></div>
        : <div className="row">{!over && <button type="button" className="btn small" disabled={busy} onClick={() => void send('PATCH', { id: v.id, shown: !up })}>{up ? '초대장 내리기' : '초대장 띄우기'}</button>}{!over && <button type="button" className="btn ghost small" onClick={async () => { try { await navigator.clipboard.writeText(inviteText(v, link)); setCopied(v.id); setTimeout(() => setCopied(''), 1600); } catch { setErr('글을 복사하지 못했어요. 집 링크를 복사해 보내 주세요.'); } }}>{copied === v.id ? '복사했어요' : '초대 글 복사'}</button>}<button type="button" className="link" onClick={() => { const { shown: _, ...x } = v; setErr(''); setF(over ? { ...x, day: '', time: '' } : x); }}>고치기</button><button type="button" className="link" onClick={() => setAsk(v.id)}>지우기</button></div>}</div>; })}
  </>;
}
