'use client';
import { useEffect, useRef, useState } from 'react';
import { painter } from '@/engine/house.js';
import { giftText, type GiftCard } from '@/lib/gift';
import { LOOKS, type Look } from '@/lib/invite';
import { bankWhen, PLANS, SELL, won, type PlanId } from '@/lib/site';
import { call, say } from './client';

/* 선물 카드 한 장. 귤 하우스 말고 누구의 집도 아닌 작은 집과 선물 상자를 그려요. */
export function Card({ v, plan }: { v: GiftCard; plan: PlanId }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const p = painter(ref.current!.getContext('2d')!, true), look = { kind: 'cat', color: '#F2A65A' }, k = '#3B2416';
    p.sky('day'); p.outside(1, 'house', look, null, true, true); p.guide({ x: 134, y: 114, scale: 2, wave: true }, .1, look);
    /* 리본을 묶은 선물 상자 */
    p.alpha(.16, () => p.ell(100, 115, 22, 2, '#000')); p.R(81, 83, 38, 32, k); p.R(82, 84, 36, 30, '#F98A1C'); p.R(112, 84, 6, 30, '#DE7412'); p.R(78, 77, 44, 10, k); p.R(79, 78, 42, 8, '#FFB45E'); p.R(115, 78, 6, 8, '#F0993A'); p.R(82, 87, 36, 1, '#C9600A');
    p.R(96, 78, 8, 8, '#FFF7E6'); p.R(96, 87, 8, 27, '#FFF7E6'); p.R(103, 78, 1, 36, '#E6D8BC');
    for (const s of [-1, 1]) { const x = (a: number, w: number) => (s < 0 ? 100 - a - w : 100 + a); p.R(x(1, 15), 66, 15, 11, k); p.R(x(2, 13), 67, 13, 9, '#FFF7E6'); p.R(x(6, 6), 70, 6, 3, '#E6D8BC'); }
    p.R(95, 68, 10, 10, k); p.R(96, 69, 8, 8, '#FFF7E6');
  }, []);
  return <div className={'invite ' + v.look}><canvas ref={ref} width={160} height={120} aria-hidden="true" /><div className="in"><p className="soft">집들이 선물이 도착했어요</p><h2>{v.to ? `${v.to}님에게` : '새집을 축하해요'}</h2>
    {v.note && <p className="msg">{v.note}</p>}<dl><div><dt>선물</dt><dd>온라인 집들이 {PLANS[plan].name} 이용권</dd></div>{v.from && <div><dt>보낸 분</dt><dd>{v.from}</dd></div>}</dl></div></div>;
}

function Fields({ v, set }: { v: GiftCard; set: (p: Partial<GiftCard>) => void }) {
  return <><label className="f">받는 분<input value={v.to} required maxLength={20} placeholder="예: 모카" autoComplete="off" onChange={e => set({ to: e.target.value })} /></label>
    <label className="f">보내는 분<input value={v.from} required maxLength={20} autoComplete="nickname" onChange={e => set({ from: e.target.value })} /></label>
    <label className="f">한마디<textarea value={v.note} maxLength={200} placeholder="예: 이사 축하해! 네 집 꼭 구경시켜 줘." onChange={e => set({ note: e.target.value })} /></label>
    <fieldset className="f"><legend>카드 색</legend><div className="pick">{(Object.keys(LOOKS) as Look[]).map(k => <label key={k}><input type="radio" name="look" checked={v.look === k} onChange={() => set({ look: k })} />{LOOKS[k]}</label>)}</div></fieldset></>;
}
const WHEN = bankWhen('선물 카드가 열려요');
export function GiftForm({ name, want }: { name: string; want: PlanId }) {
  const [plan, setPlan] = useState<PlanId>(want), [v, setV] = useState<GiftCard>({ to: '', from: name, note: '', look: 'peel' }), [payer, setPayer] = useState(name), [agree, setAgree] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return <form className="card" onSubmit={async e => { e.preventDefault(); setBusy(true); setErr(''); try { location.href = '/gift/' + (await call<{ token: string }>('/api/gifts', 'POST', { ...v, plan, payer, agree })).token; } catch (x) { setErr(say(x)); setBusy(false); } }}>
    <h2>선물 고르기</h2>
    <fieldset className="f"><legend>집 크기</legend><div className="pick">{SELL.map(k => <label key={k}><input type="radio" name="size" checked={plan === k} onChange={() => setPlan(k)} />방 {PLANS[k].rooms}개 · {won(PLANS[k].price)}</label>)}</div></fieldset>
    <h2>카드 쓰기</h2><Fields v={v} set={p => setV(o => ({ ...o, ...p }))} />
    <h3>미리보기</h3><Card v={v} plan={plan} />
    <h2>계좌이체로 신청하기</h2><p className="price">{won(PLANS[plan].price)}</p>
    <label className="f">입금하는 분 이름<input value={payer} required maxLength={20} autoComplete="name" onChange={e => setPayer(e.target.value)} /></label><p className="soft">통장에 찍히는 이름과 똑같이 적어 주세요. 카드에는 나오지 않아요.</p>
    <p>{WHEN}</p>
    <p className="note">친구가 선물을 열기 전에는 언제든 취소할 수 있고 전액 돌려 드려요. 친구가 연 뒤에는 친구의 집이 되어 취소할 수 없어요. 선물에는 기한이 없고, 1년 이용 기간은 친구가 여는 날부터 시작돼요.</p>
    <label className="check"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} /><span>신청 내용과 취소, 환불 안내를 확인했어요</span></label>
    {err && <p className="err" role="alert">{err}</p>}
    <button className="btn" disabled={busy || !agree || !v.to.trim() || !v.from.trim() || !payer.trim()}>{busy ? '신청하는 중' : '신청하고 계좌 보기'}</button></form>;
}

/* 입금을 기다리는 화면. 확인되면 저절로 카드 보내기로 바뀌어요. */
export function GiftWait({ id, token, amount, payer, account, contact }: { id: string; token: string; amount: number; payer: string; account: string; contact: string }) {
  const [copied, setCopied] = useState(false), [ask, setAsk] = useState(false), [err, setErr] = useState('');
  useEffect(() => { const t = setInterval(async () => { if (document.hidden) return; try { if ((await call<{ state: string | null }>('/api/gifts?token=' + token)).state !== 'pending') location.reload(); } catch { /* 다음에 다시 물어봐요 */ } }, 10_000); return () => clearInterval(t); }, [token]);
  return <section className="card peel"><h2>입금을 기다리고 있어요</h2><p className="price">{won(amount)}</p>
    <div className="note"><p style={{ overflowWrap: 'anywhere' }}><b>{account}</b><br />입금하는 분: <b>{payer}</b></p><button type="button" className="btn small" onClick={async () => { try { await navigator.clipboard.writeText(account); setCopied(true); } catch { setErr('계좌를 길게 눌러 복사해 주세요.'); } }}>{copied ? '복사했어요' : '계좌 복사'}</button></div>
    <p>위 금액 그대로 3일 안에 보내 주세요. {WHEN}</p><p>이 화면을 닫아도 괜찮아요. 나중에 로그인해서 &lsquo;내 집&rsquo;을 누르면 선물이 있어요.</p>
    <p className="soft">다른 이름이나 금액으로 보냈거나 현금영수증이 필요하면 {contact}로 알려 주세요.</p>
    {err && <p className="err" role="alert">{err}</p>}
    {ask ? <div className="note"><p>신청을 지울까요? 이미 입금했다면 지우지 말고 기다려 주세요.</p><div className="row" style={{ marginTop: 8 }}><button className="btn small" onClick={async () => { try { await call('/api/gifts', 'DELETE', { id }); location.href = '/my'; } catch (x) { setErr(say(x)); } }}>신청 지우기</button><button className="btn ghost small" onClick={() => setAsk(false)}>그대로 둘게요</button></div></div> : <button className="link" onClick={() => setAsk(true)}>신청 지우기</button>}</section>;
}
export function GiftSend({ v, link, code }: { v: GiftCard; link: string; code: string }) {
  const [state, setState] = useState(''), text = giftText(v, link);
  const copy = async (what: string, s: string) => { try { await navigator.clipboard.writeText(s); setState(what); } catch { setState('no'); } };
  return <section className="card peel"><h2>선물이 준비됐어요</h2><p>아래 카드를 친구에게 보내 주세요. 친구가 링크를 누르면 카드가 열리고, 바로 집을 지을 수 있어요.</p>
    <button type="button" className="btn" onClick={async () => { if (!navigator.share) return copy('text', text); try { await navigator.share({ text }); } catch (e) { if ((e as Error).name !== 'AbortError') await copy('text', text); } }}>카카오톡이나 문자로 보내기</button>
    <div className="row"><button type="button" className="btn ghost small" onClick={() => copy('text', text)}>보낼 글 복사</button><button type="button" className="btn ghost small" onClick={() => copy('link', link)}>링크만 복사</button></div>
    {state === 'no' ? <label className="f">길게 눌러 복사해 주세요<textarea readOnly value={text} /></label> : state && <p role="status">{state === 'text' ? '글과 링크를 복사했어요. 친구와의 대화창에 붙여 넣어 주세요.' : '링크를 복사했어요.'}</p>}
    <p className="soft">링크나 이용권 번호({code})를 아는 사람은 누구나 한 번 열 수 있어요. 받을 친구에게만 보내 주세요.</p></section>;
}
export function GiftEdit({ id, first, plan }: { id: string; first: GiftCard; plan: PlanId }) {
  const [on, setOn] = useState(false), [v, setV] = useState(first), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  if (!on) return <><Card v={first} plan={plan} /><button className="link" onClick={() => setOn(true)}>카드 고치기</button></>;
  return <form className="card" onSubmit={async e => { e.preventDefault(); setBusy(true); setErr(''); try { await call('/api/gifts', 'PATCH', { ...v, id }); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } }}><h2>카드 고치기</h2><Fields v={v} set={p => setV(o => ({ ...o, ...p }))} /><Card v={v} plan={plan} />{err && <p className="err" role="alert">{err}</p>}<div className="row"><button className="btn small" disabled={busy || !v.to.trim() || !v.from.trim()}>저장하기</button><button type="button" className="btn ghost small" onClick={() => { setV(first); setOn(false); }}>그만두기</button></div></form>;
}
export function GiftCancel({ id, contact }: { id: string; contact: string }) {
  const [ask, setAsk] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  if (!ask) return <button className="link" onClick={() => setAsk(true)}>선물 취소하고 환불받기</button>;
  return <div className="note"><p>선물 링크가 바로 닫혀서 친구가 열 수 없게 돼요. 취소한 뒤 {contact}로 돌려받을 계좌를 알려 주시면 3영업일 안에 전액 보내 드려요. 취소할까요?</p>{err && <p className="err" role="alert">{err}</p>}<div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy} onClick={async () => { setBusy(true); try { await call('/api/gifts', 'DELETE', { id, refund: true }); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } }}>선물 취소하기</button><button className="btn ghost small" onClick={() => setAsk(false)}>그대로 둘게요</button></div></div>;
}
