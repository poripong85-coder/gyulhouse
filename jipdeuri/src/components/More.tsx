'use client';
import { useEffect, useState } from 'react';
import { ADD, bankWhen, won } from '@/lib/site';
import { call, say } from './client';

/* 지은 집에 공간을 더하거나 입구를 바꿔요 */
type Line = { id: string; name: string; amount: number; payer: string; status: string; bank: boolean };
export type MoreInfo = { payer: string; account: string; kakao: boolean; trial: boolean; contact: string; lines: Line[] };
export function More({ info, house, max, entry, want, before }: { info: MoreInfo; house: string; max: number; entry: boolean; want?: 'door'; before?: () => Promise<boolean> }) {
  const free = ADD.max - max, [rooms, setRooms] = useState(0), [door, setDoor] = useState(want === 'door' && !entry), [payer, setPayer] = useState(info.payer), [agree, setAgree] = useState(false), [ask, setAsk] = useState(''), [copied, setCopied] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const wait = info.lines.find(l => l.status === 'pending'), sum = rooms * ADD.room + (door ? ADD.door : 0), here = `/make/${house}${want ? '?tab=1' : ''}`;
  useEffect(() => { if (!wait) return; const t = setInterval(async () => { if (document.hidden) return; try { if (!(await call<{ waiting: boolean }>('/api/adds?id=' + wait.id)).waiting) location.href = here; } catch { /* 다음에 다시 물어봐요 */ } }, 10_000); return () => clearInterval(t); }, [wait, here]);
  const go = async (fn: () => Promise<string>) => { setBusy(true); setErr(''); try { if (before && !(await before())) { setBusy(false); return; } location.href = await fn(); } catch (x) { setErr(say(x)); setBusy(false); } };
  const send = (d: object) => call<{ url: string }>('/api/adds', 'POST', d);
  if (!wait && !free && entry && !info.lines.length) return null;
  return <section className="note" id="more">
    {wait ? <><h3>입금을 기다리고 있어요</h3><p>{wait.name} · <b>{won(wait.amount)}</b></p><p style={{ overflowWrap: 'anywhere' }}><b>{info.account}</b><br />입금하는 분: <b>{wait.payer}</b></p>
      <div className="row"><button type="button" className="btn small" onClick={async () => { try { await navigator.clipboard.writeText(info.account); setCopied(true); } catch { setErr('계좌를 길게 눌러 복사해 주세요.'); } }}>{copied ? '복사했어요' : '계좌 복사'}</button>{ask === wait.id ? <><span>이미 입금했다면 지우지 마세요.</span><button type="button" className="btn ghost small" disabled={busy} onClick={() => go(async () => { await send({ do: 'drop', id: wait.id }); return here; })}>신청 지우기</button></> : <button type="button" className="link" onClick={() => setAsk(wait.id)}>신청 지우기</button>}</div>
      <p className="soft">3일 안에 보내 주세요. {bankWhen('쓸 수 있어요')}</p></>
    : (free > 0 || !entry) && <><h3>{want ? '입구 바꾸기' : '더 담고 싶나요?'}</h3>
      {free > 0 && <label className="f">공간 추가 (하나에 {won(ADD.room)})<select value={rooms} onChange={e => setRooms(Number(e.target.value))}>{Array.from({ length: free + 1 }, (_, i) => <option key={i} value={i}>{i ? `${i}개 · ${won(i * ADD.room)}` : '추가 안 함'}</option>)}</select></label>}
      {!entry && <label className="check"><input type="checkbox" checked={door} onChange={e => setDoor(e.target.checked)} /><span>입구 바꾸기 {won(ADD.door)}: 모든 문과 우리 집 문 사진을 쓸 수 있고, 바깥 모습도 함께 바뀌어요</span></label>}
      {sum > 0 && <><p className="price">{won(sum)}</p>
        <p className="soft">한 번만 내요. 집이 열려 있는 동안 쓸 수 있고, 더한 공간과 문 사진은 다시 그리기 한 번까지 들어 있어요. 더한 것을 그리기 전에는 여기서 전액 취소할 수 있고, 그리기 시작하면 단순 변심으로는 환불되지 않아요.</p>
        <label className="check"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} /><span>신청 내용과 취소, 환불 안내를 확인했어요</span></label>
        {info.kakao && <button type="button" className="btn kakao" disabled={busy || !agree} onClick={() => go(async () => (await send({ pay: 'kakao', house, rooms, door, agree })).url)}>{busy ? '여는 중' : info.trial ? '카카오페이 시험하기' : '카카오페이로 결제하기'}</button>}
        {info.account ? <><label className="f">입금하는 분 이름<input value={payer} maxLength={20} autoComplete="name" onChange={e => setPayer(e.target.value)} /></label><button type="button" className={'btn' + (info.kakao ? ' ghost' : '')} disabled={busy || !agree || !payer.trim()} onClick={() => go(async () => { await send({ house, rooms, door, payer, agree }); return here; })}>계좌이체로 신청하기</button></> : !info.kakao && <p>{info.contact}로 알려 주시면 더하는 방법을 안내해 드려요.</p>}</>}</>}
    {info.lines.filter(l => l.status !== 'pending').map(l => <div key={l.id}><p><b>{l.name}</b> · {won(l.amount)}{l.status === 'canceling' && ' · 취소 처리 중'}</p>
      {l.status === 'canceling' && l.bank ? <p className="soft">{info.contact}로 돌려받을 계좌를 알려 주세요. 3영업일 안에 전액 보내 드려요.</p> : ask === l.id ? <div className="row"><span>{l.name} 결제를 취소할까요?</span><button type="button" className="btn small" disabled={busy} onClick={() => go(async () => { await send({ do: 'cancel', id: l.id }); return here; })}>취소하기</button><button type="button" className="btn ghost small" onClick={() => setAsk('')}>그대로 둘게요</button></div> : <button type="button" className="link" onClick={() => setAsk(l.id)}>{l.status === 'canceling' ? '취소 다시 확인하기' : '결제 취소'}</button>}</div>)}
    {err && <p className="err" role="alert">{err}</p>}
  </section>;
}
