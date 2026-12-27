'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { inSeason, ITEMS, SLOTS } from '@/engine/decor.js';
import { DOORS, GUIDES, painter } from '@/engine/house.js';
import { bankWhen, CHARGES, coins, won } from '@/lib/site';
import type { Door, Guide, Wear } from '@/lib/types';
import { call, say } from './client';
import { Friend, ItemPic, type ItemId } from './ItemPic';

const send = <T,>(d: object) => call<T>('/api/shop', 'POST', d);
export type Mine = { item: string; back: boolean };
type Props = { login: boolean; balance: number; mine: Mine[]; month: number; look: Guide; door: Door | null };

/* 산 물건이든 아니든 우리 집 문과 친구에게 먼저 달아 봐요. 저장은 되지 않아요. */
function TryOn({ wear, look, door }: { wear: Wear; look: Guide; door: Door | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const p = painter(ref.current!.getContext('2d')!, true), l = { ...look, wear }, d = door || DOORS.wood.door as Door; p.door(1, { open: 0, sil: 0, shake: 0 }, { ...d, wear }, l, null); p.guide({ x: Math.max(20, Math.min(118, d.leaf[0] + 14)), y: 115 }, 0, l); });
  /* 옷이 잘 보이게 친구만 크게 한 번 더 그려요. */
  const big = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const p = painter(big.current!.getContext('2d')!, true); p.R(0, 0, 32, 24, '#FFF3DF'); p.guide({ x: 16, y: 23, scale: 1 }, 0, { ...look, wear }); });
  return <div className="pair"><canvas ref={big} width={32} height={24} className="paint" aria-hidden="true" /><canvas ref={ref} width={160} height={120} className="paint" role="img" aria-label={'미리보기: ' + (Object.values(wear).map(k => ITEMS[k as ItemId].name).join(', ') || '장식 없음')} /></div>;
}

export function Shop({ login, balance, mine, month, look: first, door }: Props) {
  const [look, setLook] = useState(first), G = GUIDES as Record<string, { name: string; colors: string[] }>;
  const [wear, setWear] = useState<Wear>({}), [ask, setAsk] = useState<ItemId | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const have = new Map(mine.map(m => [m.item, m])), ids = Object.keys(ITEMS) as ItemId[], now = ids.filter(k => inSeason(ITEMS[k], month)), later = ids.filter(k => !inSeason(ITEMS[k], month));
  const go = async (d: object) => { setBusy(true); setErr(''); try { await send(d); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } };
  const card = (k: ItemId, sell: boolean) => { const it = ITEMS[k], slot = it.slot as keyof Wear, on = wear[slot] === k, m = have.get(k), flip = () => { const w = { ...wear }; if (on) delete w[slot]; else w[slot] = k; setWear(w); if (ask && ask !== k) setAsk(null); }; return <article className="good" key={k}>
    <button type="button" className="try" aria-pressed={on} aria-label={it.name + (on ? ' 벗기' : ' 달아 보기')} onClick={flip}><ItemPic id={k} /></button>
    <h3>{it.name}</h3><p className="soft">{(SLOTS as Record<string, string>)[slot]}</p>
    <button type="button" className="btn ghost small" aria-hidden="true" tabIndex={-1} onClick={flip}>{slot === 'hat' || slot === 'neck' ? (on ? '벗기' : '입혀 보기') : on ? '떼기' : '달아 보기'}</button>
    {m ? <><p><b>가지고 있어요</b></p>{m.back && <button className="link" disabled={busy} onClick={() => go({ do: 'return', item: k })}>무르기</button>}</>
      : !sell ? <p className="soft">{it.months[0]}월에 나와요</p>
      : <button className="btn small" disabled={busy} aria-label={it.name + ' ' + coins(it.price) + '으로 사기'} onClick={() => { setErr(''); setAsk(k); setWear({ ...wear, [slot]: k }); }}>{coins(it.price)}</button>}
  </article>; };
  const groups = [...new Set(now.map(k => ITEMS[k].season))], cur = ask && ITEMS[ask];
  return <div className="narrow">
    <fieldset className="f"><legend>누구에게 입혀 볼까요?</legend><div className="pick friends">{Object.entries(G).map(([k, g]) => { const color = first.kind === k ? first.color : g.colors[0]; return <label key={k}><input type="radio" className="sr" name="who" checked={look.kind === k} onChange={() => setLook({ kind: k, name: g.name, color })} /><Friend kind={k} color={color} />{g.name}</label>; })}</div></fieldset>
    <div className="stick"><TryOn wear={wear} look={look} door={door} />
      {cur ? <div className="note" role="status">{!login ? <><p>{cur.name}, {coins(cur.price)}. 사려면 먼저 로그인해 주세요.</p><div className="row" style={{ marginTop: 8 }}><Link className="btn small" href="/login?next=/shop">로그인</Link><button className="btn ghost small" onClick={() => setAsk(null)}>닫기</button></div></>
          : balance < cur.price ? <><p>{cur.name}: {coins(cur.price)}. 지금 {coins(balance)}이 있어요. 충전하고 다시 골라 주세요.</p><div className="row" style={{ marginTop: 8 }}><a className="btn small" href="#charge">충전하러 가기</a><button className="btn ghost small" onClick={() => setAsk(null)}>닫기</button></div></>
          : <><p>{cur.name}: {coins(cur.price)}을 쓰고 {coins(balance - cur.price)}이 남아요. 살까요? 7일 안에, 집에 달기 전이면 무를 수 있어요.</p><div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy} onClick={() => go({ do: 'buy', item: ask })}>사기</button><button className="btn ghost small" onClick={() => setAsk(null)}>닫기</button></div></>}</div>
        : Object.keys(wear).length ? <button className="link" style={{ alignSelf: 'flex-start' }} onClick={() => setWear({})}>모두 벗기</button> : <p className="soft">사기 전에 마음껏 입혀 보세요. 돈이 들지 않아요.</p>}
      {err && <p className="err" role="alert">{err}</p>}</div>
    {groups.map(g => <section key={g} className="page" style={{ gap: 14, margin: 0 }}><h2>{g === '언제나' ? '언제나 살 수 있어요' : g}</h2><div className="goods">{now.filter(k => ITEMS[k].season === g).map(k => card(k, true))}</div></section>)}
    {later.length > 0 && <section className="page" style={{ gap: 14, margin: 0 }}><h2>다음 계절에 만나요</h2><div className="goods">{later.map(k => card(k, false))}</div></section>}
  </div>;
}

export function ChargeForm({ name, bank, test, kakao }: { name: string; bank: boolean; test: boolean; kakao: '' | 'test' | 'live' }) {
  const [amount, setAmount] = useState(CHARGES[0]), [payer, setPayer] = useState(name), [agree, setAgree] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const go = async (d: object) => { setBusy(true); setErr(''); try { await send(d); location.href = '/shop'; } catch (x) { setErr(say(x)); setBusy(false); } };
  const pay = async () => { setBusy(true); setErr(''); try { location.href = (await send<{ url: string }>({ do: 'charge', pay: 'kakao', amount, agree })).url; } catch (x) { setErr(say(x)); setBusy(false); } };
  /* 카카오페이 창에서 뒤로 돌아오면 버튼을 다시 켜요. */
  useEffect(() => { const f = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false); }; addEventListener('pageshow', f); return () => removeEventListener('pageshow', f); }, []);
  const byBank = bank && <><label className="f">입금하는 분 이름<input value={payer} required maxLength={20} autoComplete="name" onChange={e => setPayer(e.target.value)} /></label><p className="soft">{bankWhen('충전돼요')} 남은 코인은 계좌로 돌려 드려요.</p><button className={'btn' + (kakao ? ' ghost' : '')} disabled={busy || !agree || !payer.trim()}>신청하고 계좌 보기</button></>;
  return <form className="card" id="charge" onSubmit={e => { e.preventDefault(); if (bank) void go({ do: 'charge', amount, payer, agree }); }}>
    <h2>코인 충전하기</h2>
    {!bank && !test && !kakao && <p>아직 충전을 준비하고 있어요. 달아 보기는 지금도 할 수 있어요.</p>}
    {(bank || test || kakao) && <fieldset className="f"><legend>충전할 코인</legend><div className="pick">{CHARGES.map(n => <label key={n}><input type="radio" name="amount" checked={amount === n} onChange={() => setAmount(n)} />{coins(n)} · {won(n)}</label>)}</div></fieldset>}
    {(bank || kakao) && <><p className="note">코인은 꾸미기 상점에서만 쓰고, 기한은 없어요. {kakao ? '카카오페이로 충전하고 남은 코인은 이 화면에서 바로 전액 돌려받을 수 있어요.' : '쓰지 않고 남은 코인은 언제든 돌려 드려요.'} 저절로 충전되거나 결제되지 않아요.</p>
      <label className="check"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} /><span>충전과 환불 안내를 확인했어요</span></label></>}
    {err && <p className="err" role="alert">{err}</p>}
    {kakao && <><button type="button" className="btn kakao" disabled={busy || !agree} onClick={pay}>{kakao === 'test' ? '카카오페이 시험 충전' : `카카오페이로 ${won(amount)} 충전하기`}</button>{kakao === 'test' && <p className="soft">시험용 결제예요. 돈은 나가지 않아요.</p>}</>}
    {byBank && (kakao ? <details><summary>계좌이체로 충전하기</summary><div className="page" style={{ gap: 14, marginTop: 10 }}>{byBank}</div></details> : byBank)}
    {test && <button type="button" className="btn ghost" disabled={busy} onClick={() => go({ do: 'test', amount })}>시험으로 충전하기 (돈 안 나감)</button>}
  </form>;
}
/* 남은 코인을 결제한 카카오페이로 바로 돌려받아요. 계좌이체로 충전한 만큼은 계좌를 물어봐야 해서 문의로 안내해요. */
export function RefundCoins({ left, now, stuck, contact }: { left: number; now: number; stuck: number; contact: string }) {
  const [ask, setAsk] = useState(false), [sent, setSent] = useState(0), [err, setErr] = useState(''), [busy, setBusy] = useState(false), rest = left - now;
  if (sent) return <section className="card peel" id="refund" role="status"><h2>{won(sent)}을 돌려드렸어요</h2><p>결제한 카카오페이로 돌아가요. 카드로 결제했다면 카드사에 따라 며칠 걸릴 수 있어요.</p><button className="btn ghost small" onClick={() => location.assign('/shop')}>확인</button></section>;
  const go = async () => { setBusy(true); setErr(''); try { setSent((await send<{ sent: number }>({ do: 'refund' })).sent); } catch (x) { setErr(say(x)); } setBusy(false); };
  return <section className="card" id="refund"><h2>남은 코인 환불</h2>
    {stuck > 0 && <p>{coins(stuck)}의 환불을 확인하고 있어요. 아래 버튼을 눌러 끝내 주세요.</p>}
    {now + stuck > 0 && (ask ? <div className="note"><p>{coins(now + stuck)}을 {won(now + stuck)}으로 돌려받을까요? 수수료는 없고, 결제한 카카오페이로 돌아가요. 산 물건은 그대로 쓸 수 있어요.</p><div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy} onClick={go}>{busy ? '돌려드리는 중' : '환불받기'}</button><button className="btn ghost small" disabled={busy} onClick={() => setAsk(false)}>그대로 둘게요</button></div></div> : <button className="btn ghost" onClick={() => setAsk(true)}>{coins(now + stuck)} 바로 환불받기</button>)}
    {rest > 0 && <p className="soft">{now > 0 && '나머지 '}{coins(rest)}은 {contact}로 계좌를 알려 주시면 3영업일 안에 보내 드려요.</p>}
    {err && <p className="err" role="alert">{err}</p>}</section>;
}
export function ChargeWait({ id, amount, payer, account, contact }: { id: string; amount: number; payer: string; account: string; contact: string }) {
  const [copied, setCopied] = useState(false), [ask, setAsk] = useState(false), [err, setErr] = useState('');
  useEffect(() => { const t = setInterval(async () => { if (document.hidden) return; try { if ((await call<{ status: string | null }>('/api/shop?id=' + id)).status !== 'pending') location.reload(); } catch { /* 다음에 다시 물어봐요 */ } }, 10_000); return () => clearInterval(t); }, [id]);
  return <section className="card peel" id="charge"><h2>충전 입금을 기다리고 있어요</h2><p className="price">{won(amount)}</p>
    <div className="note"><p style={{ overflowWrap: 'anywhere' }}><b>{account}</b><br />입금하는 분: <b>{payer}</b></p><button type="button" className="btn small" onClick={async () => { try { await navigator.clipboard.writeText(account); setCopied(true); } catch { setErr('계좌를 길게 눌러 복사해 주세요.'); } }}>{copied ? '복사했어요' : '계좌 복사'}</button></div>
    <p>위 금액 그대로 3일 안에 보내 주세요. {bankWhen('충전돼요')}</p><p className="soft">다른 이름이나 금액으로 보냈다면 {contact}로 알려 주세요.</p>
    {err && <p className="err" role="alert">{err}</p>}
    {ask ? <div className="note"><p>신청을 지울까요? 이미 입금했다면 지우지 말고 기다려 주세요.</p><div className="row" style={{ marginTop: 8 }}><button className="btn small" onClick={async () => { try { await send({ do: 'drop', id }); location.reload(); } catch (x) { setErr(say(x)); } }}>신청 지우기</button><button className="btn ghost small" onClick={() => setAsk(false)}>그대로 둘게요</button></div></div> : <button className="link" onClick={() => setAsk(true)}>신청 지우고 다시 하기</button>}
  </section>;
}
