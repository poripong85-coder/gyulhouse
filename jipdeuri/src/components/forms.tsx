'use client';
import Link from 'next/link';
import { useEffect, useState } from 'react';
import { call, say } from './client';
import { ADD, BANK_WHEN, PLANS, RENEW, SELL, won, type PlanId } from '@/lib/site';

export function Logout() { return <button className="link" onClick={async () => { await call('/api/auth/logout', 'POST').catch(() => {}); location.href = '/'; }}>로그아웃</button>; }

export function AuthForm({ join, next }: { join: boolean; next: string }) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault(); setBusy(true); setErr('');
    const f = new FormData(e.currentTarget);
    try { await call(join ? '/api/auth/join' : '/api/auth/login', 'POST', { email: f.get('email'), password: f.get('password'), name: f.get('name'), agree: f.get('agree') === 'on' }); location.href = next; }
    catch (x) { setErr(say(x)); setBusy(false); }
  }
  const other = (join ? '/login' : '/join') + '?next=' + encodeURIComponent(next);
  return (
    <form className="card" onSubmit={submit}>
      {join && <label className="f">이름 또는 별명<input name="name" required maxLength={20} autoComplete="nickname" /></label>}
      <label className="f">이메일<input name="email" type="email" required autoComplete="email" /></label>
      <label className="f">비밀번호<input name="password" type="password" required minLength={join ? 8 : 1} autoComplete={join ? 'new-password' : 'current-password'} placeholder={join ? '8자 이상' : ''} /></label>
      {join && <label className="check"><input type="checkbox" name="agree" required /><span><Link href="/terms" target="_blank">이용약관</Link>과 <Link href="/privacy" target="_blank">개인정보 안내</Link>에 동의해요</span></label>}
      {err && <p className="err" role="alert">{err}</p>}
      <button className="btn" disabled={busy}>{join ? '가입하고 계속하기' : '로그인'}</button>
      <p className="soft">{join ? '이미 가입하셨나요?' : '처음이신가요?'} <Link href={other}>{join ? '로그인' : '가입하기'}</Link></p>
    </form>
  );
}

type Order = { orderId: string; amount: number; orderName: string; customerKey: string; customerEmail: string; customerName: string; clientKey: string | null; base: string };
export function BuyForm({ want, test, card, kakao, trial }: { want: PlanId; test: boolean; card: boolean; kakao: boolean; trial: boolean }) {
  const [plan, setPlan] = useState<PlanId>(want), [agree, setAgree] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  async function payKakao() {
    setBusy(true); setErr('');
    try { location.href = (await call<{ url: string }>('/api/orders', 'POST', { pay: 'kakao', plan, agree })).url; } catch (x) { setErr(say(x)); setBusy(false); }
  }
  async function pay() {
    setBusy(true); setErr('');
    try {
      const o = await call<Order>('/api/orders', 'POST', { plan, agree });
      if (!o.clientKey) { const r = await call<{ house: string }>('/api/pay/test', 'POST', { orderId: o.orderId }); location.href = '/make/' + r.house; return; }
      const { loadTossPayments } = await import('@tosspayments/tosspayments-sdk');
      const toss = await loadTossPayments(o.clientKey);
      await toss.payment({ customerKey: o.customerKey }).requestPayment({
        method: 'CARD', amount: { currency: 'KRW', value: o.amount }, orderId: o.orderId, orderName: o.orderName, customerEmail: o.customerEmail, customerName: o.customerName,
        successUrl: o.base + '/api/pay/confirm', failUrl: o.base + '/pay/fail'
      });
    } catch (x) { setErr((x as { code?: string }).code === 'USER_CANCEL' ? '결제를 멈췄어요. 준비되면 다시 눌러 주세요.' : say(x)); }
    setBusy(false);
  }
  return (
    <div className="card">
      {test && <p className="note">지금은 시험 중이에요. 버튼을 눌러도 돈이 나가지 않고 바로 다음 단계로 넘어가요.</p>}
      <Inside plan={plan} pick={setPlan} />
      <p className="soft">저절로 결제되는 돈은 없어요. 부가세가 포함된 금액이고, 1년 동안 집을 열어 둘 수 있어요. 그 뒤에는 원할 때만 {won(RENEW.price)}에 1년씩 연장해요.</p>
      <p className="note">공간을 그리기 전에는 &lsquo;내 집&rsquo;에서 바로 전액 취소할 수 있어요. 첫 공간을 그리기 시작하면 맞춤 제작이 시작되어 단순 변심으로는 환불되지 않아요. 결과물이 안내와 다르면 언제든 문의해 주세요.</p>
      <label className="check"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} /><span>주문 내용과 취소, 환불 안내를 확인했어요</span></label>
      {err && <p className="err" role="alert">{err}</p>}
      {kakao && <><button className="btn kakao" disabled={busy || !agree} onClick={payKakao}>{busy ? '결제창을 여는 중' : trial ? '카카오페이 시험하기' : '카카오페이로 결제하기'}</button>
        <p className="soft">{trial ? '시험용 결제예요. 돈은 나가지 않아요.' : '카카오페이에 등록한 카드나 카카오페이머니로 결제해요.'}</p></>}
      {(card || test) && <button className="btn" disabled={busy || !agree} onClick={pay}>{busy ? '결제창을 여는 중' : test ? '시험 결제하기' : '카드로 결제하기'}</button>}
      {card && <p className="soft">신용카드, 체크카드, 여러 간편결제를 쓸 수 있어요.</p>}
    </div>
  );
}

/* 이용권에 들어 있는 것 */
function Inside({ plan, pick }: { plan: PlanId; pick: (k: PlanId) => void }) { const p = PLANS[plan]; return <div>
  <fieldset className="f"><legend>집 크기</legend><div className="pick">{SELL.map(k => <label key={k}><input type="radio" name="size" checked={plan === k} onChange={() => pick(k)} />방 {PLANS[k].rooms}개 · {won(PLANS[k].price)}</label>)}</div></fieldset>
  <p className="price" style={{ marginTop: 14 }}>{won(p.price)}</p><p>방 {p.rooms}개와 아파트나 주택 입구, 1년 이용. 방마다 한 번씩 다시 그릴 수 있고, 집들이 초대장도 만들 수 있어요.</p><p className="soft">방은 거실, 부엌, 마당처럼 보여 주고 싶은 공간이에요. 더 담고 싶으면 지은 뒤에 하나 {won(ADD.room)}, 입구 바꾸기는 {won(ADD.door)}으로 더할 수 있어요. 기본 입구는 집들이를 열기 전까지 고를 수 있어요.</p></div>; }

/* 계좌이체 신청 */
export function BankForm({ want, name }: { want: PlanId; name: string }) {
  const [plan, setPlan] = useState<PlanId>(want), [payer, setPayer] = useState(name), [agree, setAgree] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return <form className="card" onSubmit={async e => { e.preventDefault(); setBusy(true); setErr(''); try { await call('/api/orders', 'POST', { bank: true, plan, payer, agree }); location.href = '/buy'; } catch (x) { setErr(say(x)); setBusy(false); } }}>
    <h2>계좌이체로 신청하기</h2>
    <Inside plan={plan} pick={setPlan} />
    <label className="f">입금하는 분 이름<input value={payer} required maxLength={20} autoComplete="name" onChange={e => setPayer(e.target.value)} /></label>
    <p>{BANK_WHEN}</p>
    <p className="soft">통장에 찍히는 이름과 똑같이 적어 주세요. 부가세가 포함된 금액이고, 저절로 결제되는 돈은 없어요. 입금이 확인된 날부터 1년 동안 집을 열어 둘 수 있고, 그 뒤에는 원할 때만 {won(RENEW.price)}에 1년씩 연장해요.</p>
    <p className="note">공간을 그리기 전에는 &lsquo;내 집&rsquo;에서 취소할 수 있고 전액 돌려 드려요. 첫 공간을 그리기 시작하면 맞춤 제작이 시작되어 단순 변심으로는 환불되지 않아요. 결과물이 안내와 다르면 언제든 문의해 주세요.</p>
    <label className="check"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} /><span>신청 내용과 취소, 환불 안내를 확인했어요</span></label>
    {err && <p className="err" role="alert">{err}</p>}
    <button className="btn" disabled={busy || !agree || !payer.trim()}>{busy ? '신청하는 중' : '신청하고 계좌 보기'}</button></form>;
}
export function BankWait({ id, plan, amount, payer, account, contact }: { id: string; plan: PlanId; amount: number; payer: string; account: string; contact: string }) {
  const [copied, setCopied] = useState(false), [ask, setAsk] = useState(false), [err, setErr] = useState('');
  /* 입금이 확인되면 새로 고치지 않아도 집 짓는 화면으로 넘어가요. */
  useEffect(() => { const t = setInterval(async () => { if (document.hidden) return; try { const r = await call<{ house: string | null; waiting: boolean }>('/api/orders?id=' + id); if (r.house) location.href = '/make/' + r.house; else if (!r.waiting) location.reload(); } catch { /* 다음에 다시 물어봐요 */ } }, 10_000); return () => clearInterval(t); }, [id]);
  return <section className="card"><h2>입금을 기다리고 있어요</h2>
    <p>{PLANS[plan].name}</p><p className="price">{won(amount)}</p>
    <div className="note"><p style={{ overflowWrap: 'anywhere' }}><b>{account}</b><br />입금하는 분: <b>{payer}</b></p><button type="button" className="btn small" onClick={async () => { try { await navigator.clipboard.writeText(account); setCopied(true); } catch { setErr('계좌를 길게 눌러 복사해 주세요.'); } }}>{copied ? '복사했어요' : '계좌 복사'}</button></div>
    <p>위 금액 그대로 3일 안에 보내 주세요. {BANK_WHEN}</p>
    <p>이 화면을 닫아도 괜찮아요. 나중에 로그인해서 &lsquo;내 집&rsquo;을 눌러 보세요.</p>
    <p className="soft">다른 이름이나 금액으로 보냈거나 현금영수증이 필요하면 {contact}로 알려 주세요.</p>
    {err && <p className="err" role="alert">{err}</p>}
    {ask ? <div className="note"><p>신청을 지울까요? 이미 입금했다면 지우지 말고 기다려 주세요.</p><div className="row" style={{ marginTop: 8 }}><button className="btn small" onClick={async () => { try { await call('/api/orders', 'POST', { do: 'drop', id }); location.reload(); } catch (x) { setErr(say(x)); } }}>신청 지우기</button><button className="btn ghost small" onClick={() => setAsk(false)}>그대로 둘게요</button></div></div> : <button className="link" onClick={() => setAsk(true)}>신청 지우기</button>}
  </section>;
}

export function UseCode({ first, shop, contact, bank }: { first: string; shop: string; contact: string; bank: boolean }) {
  const [code, setCode] = useState(first), [agree, setAgree] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return <form className="card" onSubmit={async e => { e.preventDefault(); setBusy(true); setErr(''); try { location.href = '/make/' + (await call<{ house: string }>('/api/codes', 'POST', { code, agree })).house; } catch (x) { setErr(say(x)); setBusy(false); } }}>
    <h2>이용권으로 짓기</h2>
    <label className="f">이용권 번호<input value={code} required maxLength={40} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCD-EFGH-JKMN" onChange={e => setCode(e.target.value)} /></label>
    <p className="note">번호를 쓰는 날부터 1년 동안 집을 열어 둘 수 있어요. 그 뒤에는 원할 때만 {won(RENEW.price)}에 1년씩 연장해요. 공간을 그리기 전에 취소하면 이용권을 다시 쓸 수 있어요. 첫 공간을 그리기 시작하면 맞춤 제작이 시작되어 단순 변심으로는 환불되지 않아요. 결과물이 안내와 다르면 언제든 문의해 주세요.</p>
    <label className="check"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} /><span>취소와 환불 안내를 확인했어요</span></label>
    {err && <p className="err" role="alert">{err}</p>}
    <button className="btn" disabled={busy || !agree || !code.trim()}>{busy ? '집터를 고르는 중' : '집 짓기 시작'}</button>
    {!bank && <div><p><b>이용권이 없나요?</b></p><p className="soft">{SELL.map(k => `${PLANS[k].name} ${won(PLANS[k].price)}`).join(', ')}</p>{shop ? <a className="btn ghost small" href={shop} target="_blank" rel="noopener noreferrer">이용권 사러 가기</a> : <p className="soft">{contact}로 알려 주시면 사는 방법을 안내해 드려요.</p>}</div>}
  </form>;
}

export function Renew({ house, soon, shop, contact }: { house: string; soon: boolean; shop: string; contact: string }) {
  const [ask, setAsk] = useState(soon), [code, setCode] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  if (!ask) return <button className="link" onClick={() => setAsk(true)}>기간 연장하기</button>;
  return <form className="note" onSubmit={async e => { e.preventDefault(); setBusy(true); setErr(''); try { await call('/api/codes', 'POST', { code, house }); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } }}>
    <p>{won(RENEW.price)}에 1년 더 열어 둘 수 있어요. 남은 기간 뒤에 붙으니 미리 연장해도 손해가 없어요. {shop ? <a href={shop} target="_blank" rel="noopener noreferrer">연장 이용권 사기</a> : `연장 이용권은 ${contact}로 문의해 주세요.`}</p>
    <label className="f">연장 이용권 번호<input value={code} required maxLength={40} autoComplete="off" autoCapitalize="characters" spellCheck={false} placeholder="ABCD-EFGH-JKMN" onChange={e => setCode(e.target.value)} /></label>
    {err && <p className="err" role="alert">{err}</p>}
    <div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy || !code.trim()}>1년 연장하기</button>{!soon && <button type="button" className="btn ghost small" onClick={() => setAsk(false)}>닫기</button>}</div></form>;
}

export function CancelOrder({ id, code, bank, contact }: { id: string; code: boolean; bank: boolean; contact: string }) {
  const [ask, setAsk] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  if (!ask) return <button className="link" onClick={() => setAsk(true)}>{code ? '집 짓기 취소' : '결제 취소'}</button>;
  return <div className="note"><p>{code ? '집과 올린 사진이 사라지고, 이용권은 다시 쓸 수 있게 돼요. 취소할까요?' : bank ? `집과 올린 사진이 사라져요. 취소한 뒤 ${contact}로 돌려받을 계좌를 알려 주시면 3영업일 안에 전액 보내 드려요. 취소할까요?` : '집과 올린 사진이 사라지고 전액 취소돼요. 취소할까요?'}</p>{err && <p className="err" role="alert">{err}</p>}<div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy} onClick={async () => { setBusy(true); try { await call(`/api/orders/${id}/cancel`, 'POST'); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } }}>{code ? '취소하기' : '결제 취소하기'}</button><button className="btn ghost small" onClick={() => setAsk(false)}>그대로 둘게요</button></div></div>;
}

export function ResetForm({ token }: { token: string }) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return <form className="card" onSubmit={async e => { e.preventDefault(); setBusy(true); setErr(''); try { await call('/api/auth/reset', 'POST', { token, password: new FormData(e.currentTarget).get('password') }); location.href = '/my'; } catch (x) { setErr(say(x)); setBusy(false); } }}>
    <label className="f">새 비밀번호<input name="password" type="password" required minLength={8} autoComplete="new-password" placeholder="8자 이상" /></label>{err && <p className="err" role="alert">{err}</p>}<button className="btn" disabled={busy}>이 비밀번호로 바꾸기</button></form>;
}

export function Leave({ left, contact }: { left: number; contact: string }) {
  const [ask, setAsk] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  if (!ask) return <button className="link" onClick={() => setAsk(true)}>탈퇴하기</button>;
  return <form className="note" onSubmit={async e => { e.preventDefault(); setBusy(true); setErr(''); try { await call('/api/auth/leave', 'POST', { password: new FormData(e.currentTarget).get('password'), giveUp: new FormData(e.currentTarget).get('giveUp') === 'on' }); location.href = '/'; } catch (x) { setErr(say(x)); setBusy(false); } }}>
    {left > 0 && <><p><b>충전금 {won(left)}이 남아 있어요.</b> 돌려받으려면 탈퇴하기 전에 {contact}로 계좌를 알려 주세요.</p><label className="check"><input type="checkbox" name="giveUp" required /><span>남은 충전금은 돌려받지 않을게요</span></label></>}
    <p>지은 집과 방명록, 상점에서 산 물건, 사진이 모두 사라지고 되돌릴 수 없어요. 탈퇴해도 환불되지 않으니, 취소할 주문이나 아직 열지 않은 선물이 있으면 먼저 취소해 주세요. 보낸 선물은 카드에 적은 말만 사라지고 친구가 그대로 열 수 있어요. 결제 기록은 법에 따라 5년 보관해요.</p>
    <label className="f">비밀번호<input name="password" type="password" required autoComplete="current-password" /></label>{err && <p className="err" role="alert">{err}</p>}
    <div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy}>탈퇴하기</button><button type="button" className="btn ghost small" onClick={() => setAsk(false)}>그만두기</button></div></form>;
}

export function TasteForm() {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return <>{err && <p className="err" role="alert">{err}</p>}<button className="btn" disabled={busy} onClick={async () => { setBusy(true); setErr(''); try { location.href = '/make/' + (await call<{ house: string }>('/api/taste', 'POST', {})).house; } catch (x) { setErr(say(x)); setBusy(false); } }}>맛보기 시작</button></>;
}

/* 비밀번호를 새로 정하는 링크를 메일로 받아요. 가입한 이메일인지 알려 주지 않아요. */
export function ForgotForm({ contact }: { contact: string }) {
  const [sent, setSent] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  if (sent) return <div className="card" role="status"><h2>메일함을 확인해 주세요</h2><p style={{ overflowWrap: 'anywhere' }}><b>{sent}</b>로 가입했다면 비밀번호를 새로 정하는 링크가 곧 도착해요. 1시간 동안 한 번 쓸 수 있어요.</p><p className="soft">몇 분이 지나도 없으면 스팸함을 보거나, 가입한 이메일이 맞는지 확인해 주세요. 그래도 안 되면 {contact}로 알려 주세요.</p><button className="link" onClick={() => setSent('')}>이메일 다시 적기</button></div>;
  return <form className="card" onSubmit={async e => { e.preventDefault(); const email = String(new FormData(e.currentTarget).get('email')).trim(); setBusy(true); setErr(''); try { await call('/api/auth/forgot', 'POST', { email }); setSent(email); } catch (x) { setErr(say(x)); } setBusy(false); }}>
    <p>가입한 이메일을 적어 주세요. 비밀번호를 새로 정하는 링크를 보내 드려요.</p>
    <label className="f">이메일<input name="email" type="email" required autoComplete="email" /></label>{err && <p className="err" role="alert">{err}</p>}
    <button className="btn" disabled={busy}>{busy ? '보내는 중' : '링크 받기'}</button><p className="soft"><Link href="/login">로그인으로 돌아가기</Link></p></form>;
}
