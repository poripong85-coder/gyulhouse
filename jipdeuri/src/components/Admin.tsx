'use client';
import { useState } from 'react';
import { call, say } from './client';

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
export function OrderTools({ id, price }: { id: string; price: string }) {
  const [ask, setAsk] = useState(false), [reason, setReason] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  if (!ask) return <button className="link" onClick={() => setAsk(true)}>환불하기</button>;
  return <div className="note"><p>{price}을 모두 돌려주고 이 집을 닫아요. 되돌릴 수 없어요.</p><label className="f">환불하는 까닭<input value={reason} maxLength={100} onChange={e => setReason(e.target.value)} /></label>{err && <p className="err" role="alert">{err}</p>}
    <div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy || !reason.trim()} onClick={async () => { setBusy(true); setErr(''); try { await send({ do: 'refund', order: id, reason }); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } }}>전액 환불하기</button><button className="btn ghost small" onClick={() => setAsk(false)}>닫기</button></div></div>;
}
