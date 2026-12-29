'use client';
import { useState } from 'react';
import { call, say } from './client';
import { dayText, itemName, PLANS, RENEW, SELL, type Item } from '@/lib/site';

const send = <T,>(d: object) => call<T>('/api/admin', 'POST', d);
export function AdminLogin() {
  const [err, setErr] = useState('');
  return <form className="card" onSubmit={async e => { e.preventDefault(); setErr(''); try { await send({ do: 'login', password: new FormData(e.currentTarget).get('password') }); location.reload(); } catch (x) { setErr(say(x)); } }}>
    <label className="f">관리자 비밀번호<input name="password" type="password" required autoComplete="current-password" /></label>{err && <p className="err" role="alert">{err}</p>}<button className="btn">들어가기</button></form>;
}
export function AdminOut() { return <button className="link" onClick={async () => { await send({ do: 'logout' }).catch(() => {}); location.reload(); }}>나가기</button>; }

function Reset({ by }: { by: object }) {
  const [link, setLink] = useState(''), [err, setErr] = useState('');
  return <div>{link ? <label className="f">가입한 이메일로만 보내 주세요. 하루 동안 한 번 쓸 수 있어요.<input readOnly value={link} onFocus={e => e.target.select()} /></label> : <button className="link" onClick={async () => { setErr(''); try { setLink((await send<{ link: string }>({ do: 'reset', ...by })).link); } catch (x) { setErr(say(x)); } }}>비밀번호 새로 정하는 링크 만들기</button>}{err && <p className="err" role="alert">{err}</p>}</div>;
}
export function ResetByEmail() { const [email, setEmail] = useState(''); return <div className="card"><h3>비밀번호를 잊은 고객</h3><label className="f">가입한 이메일<input type="email" value={email} onChange={e => setEmail(e.target.value)} /></label><Reset key={email} by={{ email }} /></div>; }
/* 통장에 돈이 들어온 걸 눈으로 보고 누르는 버튼 */
export function BankTools({ id, payer, price, charge, add, gift }: { id: string; payer: string; price: string; charge?: boolean; add?: boolean; gift?: boolean }) {
  const what = charge ? 'charge' : add ? 'add' : gift ? 'gift' : 'bank';
  const [ask, setAsk] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const go = async (d: string) => { setBusy(true); setErr(''); try { await send({ do: d, order: id }); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } };
  return <>{ask ? <div className="note"><p>{ask === what + '-paid' ? `통장에 '${payer}' 이름으로 ${price}이 들어왔나요? 누르면 바로 ${charge ? '충전돼요' : add ? '더한 것을 쓸 수 있어요' : gift ? '고객이 친구에게 보낼 수 있는 선물이 생겨요' : '집 짓기가 열려요'}.` : '이 신청을 지울까요? 입금한 분이 아닌지 통장을 먼저 봐 주세요.'}</p><div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy} onClick={() => go(ask)}>{ask === what + '-paid' ? '네, 들어왔어요' : '신청 지우기'}</button><button className="btn ghost small" onClick={() => setAsk('')}>닫기</button></div></div> : <div className="row"><button className="btn small" onClick={() => setAsk(what + '-paid')}>입금 확인</button><button className="link" onClick={() => setAsk(what + '-drop')}>신청 지우기</button></div>}{err && <p className="err" role="alert">{err}</p>}</>;
}
export function WalletRefund({ user, amount, price }: { user: string; amount: number; price: string }) {
  const [ask, setAsk] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  if (!ask) return <button className="link" onClick={() => setAsk(true)}>충전금 돌려주기</button>;
  return <div className="note"><p>먼저 고객 계좌로 {price}을 직접 보낸 다음 눌러 주세요. 남은 충전금이 0원이 돼요. 되돌릴 수 없어요.</p>{err && <p className="err" role="alert">{err}</p>}<div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy} onClick={async () => { setBusy(true); setErr(''); try { await send({ do: 'wallet-refund', user, amount }); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } }}>돌려줬어요</button><button className="btn ghost small" onClick={() => setAsk(false)}>닫기</button></div></div>;
}
export function GoodsRefund({ user, item, name, price, kakao }: { user: string; item: string; name: string; price: string; kakao: boolean }) {
  const [ask, setAsk] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  if (!ask) return <button className="link" onClick={() => setAsk(true)}>환불하기</button>;
  return <div className="note"><p>{name} 값 {price}을 {kakao ? '카카오페이로' : '충전금으로'} 돌려주고, 물건을 거둬요. 집에 달았으면 떼요. 되돌릴 수 없어요.</p>{err && <p className="err" role="alert">{err}</p>}<div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy} onClick={async () => { setBusy(true); setErr(''); try { await send({ do: 'goods-refund', user, item }); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } }}>{price} 돌려주기</button><button className="btn ghost small" onClick={() => setAsk(false)}>닫기</button></div></div>;
}
export function AddRefund({ id, name, price, bank }: { id: string; name: string; price: string; bank: boolean }) {
  const [ask, setAsk] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  if (!ask) return <button className="link" onClick={() => setAsk(true)}>환불하기</button>;
  return <div className="note"><p>{bank ? `먼저 고객 계좌로 ${price}을 직접 보낸 다음 눌러 주세요.` : `카카오페이로 ${price}을 돌려줘요.`} {name}을 거둬요. 이미 그린 공간은 남고, 문 사진은 지워져요. 되돌릴 수 없어요.</p>{err && <p className="err" role="alert">{err}</p>}<div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy} onClick={async () => { setBusy(true); setErr(''); try { await send({ do: 'add-refund', order: id }); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } }}>{bank ? '돌려줬어요' : `${price} 돌려주기`}</button><button className="btn ghost small" onClick={() => setAsk(false)}>닫기</button></div></div>;
}
export function GiftRefund({ id, price, waiting }: { id: string; price: string; waiting: boolean }) {
  const [ask, setAsk] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  if (!ask) return <button className={waiting ? 'btn small' : 'link'} onClick={() => setAsk(true)}>{waiting ? '환불 끝내기' : '환불하기'}</button>;
  return <div className="note"><p>먼저 선물을 산 분의 계좌로 {price}을 직접 보낸 다음 눌러 주세요. {waiting ? '번호는 이미 막았어요.' : '선물 번호를 막아서 더는 열 수 없어요.'} 되돌릴 수 없어요.</p>{err && <p className="err" role="alert">{err}</p>}<div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy} onClick={async () => { setBusy(true); setErr(''); try { await send({ do: 'gift-refund', order: id }); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } }}>돌려줬어요</button><button className="btn ghost small" onClick={() => setAsk(false)}>닫기</button></div></div>;
}
export function OrderTools({ id, price, code, renew, bank }: { id: string; price: string; code: boolean; renew: boolean; bank: boolean }) {
  const [ask, setAsk] = useState(false), [reason, setReason] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  if (!ask) return <button className="link" onClick={() => setAsk(true)}>{code ? '이용권 환불하기' : '환불하기'}</button>;
  return <div className="note"><p>{renew ? '늘린 1년을 되돌리고 이용권도 막아요. 집은 그대로 있어요. 받은 돈은 직접 돌려주세요.' : code ? '이 집을 닫고 이용권도 다시 못 쓰게 막아요. 받은 돈은 저절로 돌아가지 않으니, 계좌이체나 스마트스토어에서 직접 돌려주세요. 되돌릴 수 없어요.' : bank ? `먼저 고객 계좌로 ${price}을 직접 돌려준 다음 눌러 주세요. 이 집을 닫고 환불을 마쳐요. 되돌릴 수 없어요.` : `${price}을 모두 돌려주고 이 집을 닫아요. 되돌릴 수 없어요.`}</p><label className="f">환불하는 까닭<input value={reason} maxLength={100} onChange={e => setReason(e.target.value)} /></label>{err && <p className="err" role="alert">{err}</p>}
    <div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy || !reason.trim()} onClick={async () => { setBusy(true); setErr(''); try { await send({ do: 'refund', order: id, reason }); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } }}>{renew ? '연장 되돌리기' : code ? '집 닫고 이용권 막기' : bank ? '돌려줬어요' : '전액 환불하기'}</button><button className="btn ghost small" onClick={() => setAsk(false)}>닫기</button></div></div>;
}

/* 고객에게 그대로 붙여 넣을 문구 */
const letter = (code: string, plan: Item, base: string) => plan === 'renew' ? `온라인 집들이 ${RENEW.name} 이용권이에요.\n이용권 번호: ${code}\n아래 주소에서 로그인하고 '기간 연장하기'에 넣어 주세요.\n${base}/my` : `온라인 집들이 ${PLANS[plan].name} 이용권이에요. (공간 ${PLANS[plan].rooms}개까지)\n이용권 번호: ${code}\n아래 주소에서 가입하고 집을 지어 보세요.\n${base}/buy?code=${code}`;
function Copy({ value, label }: { value: string; label: string }) {
  const [state, setState] = useState<'' | 'ok' | 'no'>('');
  return <><button type="button" className="btn small" onClick={async () => { try { await navigator.clipboard.writeText(value); setState('ok'); } catch { setState('no'); } }}>{state === 'ok' ? '복사했어요' : label}</button>{state === 'no' && <label className="f">길게 눌러 복사해 주세요<textarea readOnly rows={5} value={value} onFocus={e => e.target.select()} /></label>}</>;
}
export function Remind({ name, expires, base }: { name: string; expires: number; base: string }) { return <Copy label="연장 안내 복사" value={`온라인 집들이 '${name}' 기간이 ${dayText(expires)}에 끝나요.\n연장하지 않아도 집은 지워지지 않고, 연장하면 1년 더 열려 있어요. (${RENEW.price.toLocaleString('ko-KR')}원)\n${base}/my`} />; }
export function CodeTools({ code, plan, base }: { code: string; plan: Item; base: string }) {
  const [ask, setAsk] = useState(false), [err, setErr] = useState('');
  return <div className="row"><Copy value={letter(code, plan, base)} label="보낼 문구 복사" />{ask ? <><span>다시 못 쓰게 막을까요?</span><button className="btn small" onClick={async () => { try { await send({ do: 'void', code }); location.reload(); } catch (x) { setErr(say(x)); } }}>막기</button><button className="btn ghost small" onClick={() => setAsk(false)}>그대로 둘게요</button></> : <button className="link" onClick={() => setAsk(true)}>이용권 막기</button>}{err && <p className="err" role="alert">{err}</p>}</div>;
}
export function CodeMaker({ base }: { base: string }) {
  const [plan, setPlan] = useState<Item>('home'), [count, setCount] = useState('1'), [amount, setAmount] = useState(String(PLANS.home.price)), [memo, setMemo] = useState(''), [made, setMade] = useState<{ plan: Item; codes: string[] } | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const cost = (k: Item) => String(k === 'renew' ? RENEW.price : PLANS[k].price), pick = (k: Item) => { if (amount === cost(plan)) setAmount(cost(k)); setPlan(k); };
  if (made) return <section className="card peel"><h2>{made.codes.length}장 만들었어요</h2>{made.codes.length > 1 && <Copy value={made.codes.join('\n')} label="번호만 모두 복사" />}{made.codes.map(c => <div className="row between" key={c}><b>{c}</b><Copy value={letter(c, made.plan, base)} label="보낼 문구 복사" /></div>)}<p className="soft">돈을 받은 분께만 보내 주세요. 번호를 아는 사람은 누구나 한 번 쓸 수 있어요.</p><button className="btn ghost small" onClick={() => location.reload()}>다 했어요</button></section>;
  return <form className="card" onSubmit={async e => { e.preventDefault(); setBusy(true); setErr(''); try { setMade({ plan, codes: (await send<{ codes: string[] }>({ do: 'codes', plan, count: Number(count), amount, memo })).codes }); } catch (x) { setErr(say(x)); setBusy(false); } }}>
    <h2>새 이용권 만들기</h2>
    <fieldset className="f"><legend>종류</legend><div className="pick">{SELL.map(k => <label key={k}><input type="radio" name="plan" checked={plan === k} onChange={() => pick(k)} />{PLANS[k].name}</label>)}<label><input type="radio" name="plan" checked={plan === 'renew'} onChange={() => pick('renew')} />{RENEW.name} · 이미 지은 집</label></div></fieldset>
    <label className="f">몇 장<input inputMode="numeric" value={count} required onChange={e => setCount(e.target.value.replace(/\D/g, ''))} /></label>
    <label className="f">한 장 값(원). 선물이면 0<input inputMode="numeric" value={amount} required onChange={e => setAmount(e.target.value.replace(/\D/g, ''))} /></label>
    <label className="f">메모(나만 봐요)<input value={memo} maxLength={100} placeholder="예: 12월 북스테이 손님" onChange={e => setMemo(e.target.value)} /></label>
    {err && <p className="err" role="alert">{err}</p>}<button className="btn" disabled={busy}>이용권 만들기</button></form>;
}

/* 무료 맛보기 열고 닫기, 받을 인원 */
export function TasteTools({ on, max, n }: { on: boolean; max: number; n: number }) {
  const [v, setV] = useState(String(max)), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const go = async (o: boolean) => { setBusy(true); setErr(''); try { await send({ do: 'taste', on: o, max: v === '' ? '' : Number(v) }); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } };
  return <><label className="f">모두 몇 명까지 받을까요?<input value={v} inputMode="numeric" maxLength={5} onChange={e => setV(e.target.value.replace(/\D/g, ''))} /></label><p className="soft">지금까지 시작한 {n}명도 이 숫자에 들어가요. AI 그림은 한 장에 580원쯤 들어요. 다 차면 저절로 닫히고, 닫아도 이미 지은 집은 그대로예요.</p>{err && <p className="err" role="alert">{err}</p>}
    <div className="row"><button className="btn small" disabled={busy} onClick={() => go(!on)}>{on ? '맛보기 닫기' : '맛보기 열기'}</button>{Number(v) !== max && <button className="btn ghost small" disabled={busy} onClick={() => go(on)}>인원만 바꾸기</button>}</div></>;
}
