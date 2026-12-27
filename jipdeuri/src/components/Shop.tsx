'use client';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { inSeason, ITEMS, SLOTS } from '@/engine/decor.js';
import { DOORS, GUIDES, painter } from '@/engine/house.js';
import { bankWhen, CHARGES, won } from '@/lib/site';
import type { Door, Guide, Wear } from '@/lib/types';
import { call, say } from './client';
import { Friend, ItemPic, type ItemId } from './ItemPic';

const send = <T,>(d: object) => call<T>('/api/shop', 'POST', d);
type Props = { kakao: '' | 'test' | 'live'; login: boolean; balance: number; mine: string[]; month: number; look: Guide; door: Door | null };

/* 산 물건이든 아니든 우리 집 문과 친구에게 먼저 달아 봐요. 저장은 되지 않아요. */
function TryOn({ wear, look, door }: { wear: Wear; look: Guide; door: Door | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const p = painter(ref.current!.getContext('2d')!, true), l = { ...look, wear }, d = door || DOORS.wood.door as Door; p.door(1, { open: 0, sil: 0, shake: 0 }, { ...d, wear }, l, null); p.guide({ x: Math.max(20, Math.min(118, d.leaf[0] + 14)), y: 115 }, 0, l); });
  /* 옷이 잘 보이게 친구만 크게 한 번 더 그려요. */
  const big = useRef<HTMLCanvasElement>(null);
  useEffect(() => { const p = painter(big.current!.getContext('2d')!, true); p.R(0, 0, 32, 24, '#FFF3DF'); p.guide({ x: 16, y: 23, scale: 1 }, 0, { ...look, wear }); });
  return <div className="pair"><canvas ref={big} width={32} height={24} className="paint" aria-hidden="true" /><canvas ref={ref} width={160} height={120} className="paint" role="img" aria-label={'미리보기: ' + (Object.values(wear).map(k => ITEMS[k as ItemId].name).join(', ') || '장식 없음')} /></div>;
}

/* 산 물건과 환불. 집에 단 적이 없고 7일 안이면 바로 돌려받아요. */
export type Have = { item: string; price: number; used: number; back: boolean; kakao: boolean };
export function Bought({ list, open }: { list: Have[]; open: boolean }) {
  const [ask, setAsk] = useState(''), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const go = async (item: string) => { setBusy(true); setErr(''); try { await send({ do: 'return', item }); location.href = '/shop'; } catch (x) { setErr(say(x)); setBusy(false); } };
  return <details className="card" open={open}><summary>산 물건 {list.length}개</summary><div className="page" style={{ gap: 14, marginTop: 12 }}>
    <p className="soft">산 지 7일 안이고 집에 단 적이 없으면 환불할 수 있어요.</p>
    {list.map(g => { const name = ITEMS[g.item as ItemId].name; return <div key={g.item}><div className="row between"><span><b>{name}</b> · {won(g.price)}<br /><span className="soft">{g.used >= 2 ? '환불을 확인하는 중' : g.used ? '집에 달았어요' : '아직 안 달았어요'}</span></span>{g.back && ask !== g.item && <button className="btn ghost small" disabled={busy} aria-label={name + ' 환불하기'} onClick={() => { setErr(''); setAsk(g.item); }}>환불하기</button>}</div>
      {ask === g.item && <div className="note" style={{ marginTop: 8 }}><p>{name} 값 {won(g.price)}을 {g.kakao ? '결제한 카카오페이로' : '충전금으로'} 돌려받을까요? 물건은 사라져요.</p>{err && <p className="err" role="alert">{err}</p>}<div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy} onClick={() => go(g.item)}>{busy ? '환불하는 중' : won(g.price) + ' 환불받기'}</button><button className="btn ghost small" disabled={busy} onClick={() => setAsk('')}>그대로 둘게요</button></div></div>}</div>; })}
  </div></details>;
}

export function Shop({ kakao, login, balance, mine, month, look: first, door }: Props) {
  const [look, setLook] = useState(first), G = GUIDES as Record<string, { name: string; colors: string[] }>;
  const [wear, setWear] = useState<Wear>({}), [ask, setAsk] = useState<ItemId | null>(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const have = new Set(mine), ids = Object.keys(ITEMS) as ItemId[], now = ids.filter(k => inSeason(ITEMS[k], month)), later = ids.filter(k => !inSeason(ITEMS[k], month));
  const go = async (d: object) => { setBusy(true); setErr(''); try { await send(d); location.reload(); } catch (x) { setErr(say(x)); setBusy(false); } };
  /* 카카오페이로는 지금 입혀 본 것 가운데 아직 없는 물건을 한꺼번에 사요. */
  const cart = kakao && login ? (Object.values(wear) as ItemId[]).filter(k => !have.has(k) && inSeason(ITEMS[k], month)) : [], total = cart.reduce((n, k) => n + ITEMS[k].price, 0);
  const pay = async () => { setBusy(true); setErr(''); try { location.href = (await send<{ url: string }>({ do: 'kakao', items: cart })).url; } catch (x) { setErr(say(x)); setBusy(false); } };
  /* 카카오페이 창에서 뒤로 돌아오면 버튼을 다시 켜요. */
  useEffect(() => { const f = (e: PageTransitionEvent) => { if (e.persisted) setBusy(false); }; addEventListener('pageshow', f); return () => removeEventListener('pageshow', f); }, []);
  const card = (k: ItemId, sell: boolean) => { const it = ITEMS[k], slot = it.slot as keyof Wear, on = wear[slot] === k, m = have.has(k), flip = () => { const w = { ...wear }; if (on) delete w[slot]; else w[slot] = k; setWear(w); if (ask && ask !== k) setAsk(null); }; return <article className="good" key={k}>
    <button type="button" className="try" aria-pressed={on} aria-label={it.name + (on ? ' 벗기' : ' 달아 보기')} onClick={flip}><ItemPic id={k} /></button>
    <h3>{it.name}</h3><p className="soft">{(SLOTS as Record<string, string>)[slot]}</p>
    <button type="button" className="btn ghost small" aria-hidden="true" tabIndex={-1} onClick={flip}>{slot === 'hat' || slot === 'neck' ? (on ? '벗기' : '입혀 보기') : on ? '떼기' : '달아 보기'}</button>
    {m ? <p><b>가지고 있어요</b></p>
      : !sell ? <p className="soft">{it.months[0]}월에 나와요</p>
      : <button className="btn small" disabled={busy} aria-label={it.name + ' ' + won(it.price) + '에 사기'} onClick={() => { setErr(''); setAsk(k); setWear({ ...wear, [slot]: k }); }}>{won(it.price)} 사기</button>}
  </article>; };
  const groups = [...new Set(now.map(k => ITEMS[k].season))], cur = ask && ITEMS[ask];
  return <div className="narrow">
    <fieldset className="f"><legend>누구에게 입혀 볼까요?</legend><div className="pick friends">{Object.entries(G).map(([k, g]) => { const color = first.kind === k ? first.color : g.colors[0]; return <label key={k}><input type="radio" className="sr" name="who" checked={look.kind === k} onChange={() => setLook({ kind: k, name: g.name, color })} /><Friend kind={k} color={color} />{g.name}</label>; })}</div></fieldset>
    <div className="stick"><TryOn wear={wear} look={look} door={door} />
      {cart.length > 0 ? <div className="note" role="status"><p><b>{cart.map(k => ITEMS[k].name).join(', ')}</b></p><p className="soft">집에 달기 전이면 7일 안에 환불할 수 있어요.{kakao === 'test' && ' 시험용이라 돈은 나가지 않아요.'}</p>
          <div className="row" style={{ marginTop: 8 }}><button className="btn kakao small" disabled={busy} onClick={pay}>{kakao === 'test' ? `카카오페이 시험하기 ${won(total)}` : `카카오페이로 ${won(total)} 결제`}</button><button className="btn ghost small" disabled={busy} onClick={() => { setWear({}); setAsk(null); }}>초기화하기</button>
            {cur && ask && cart.includes(ask) && balance >= cur.price && <button className="link" disabled={busy} onClick={() => go({ do: 'buy', item: ask })}>{cur.name}만 충전금으로 사기</button>}</div></div>
        : cur && !(kakao && login) ? <div className="note" role="status">{!login ? <><p>{cur.name}, {won(cur.price)}. 사려면 먼저 로그인해 주세요.</p><div className="row" style={{ marginTop: 8 }}><Link className="btn small" href="/login?next=/shop">로그인</Link><button className="btn ghost small" onClick={() => setAsk(null)}>닫기</button></div></>
          : balance < cur.price ? <><p>{cur.name}은 {won(cur.price)}인데 충전금이 {won(balance)} 있어요.</p><div className="row" style={{ marginTop: 8 }}><a className="btn small" href="#charge">충전하러 가기</a><button className="btn ghost small" onClick={() => setAsk(null)}>닫기</button></div></>
          : <><p>{cur.name}을 살까요? 충전금 {won(cur.price)}을 쓰고 {won(balance - cur.price)}이 남아요. 집에 달기 전이면 7일 안에 환불할 수 있어요.</p><div className="row" style={{ marginTop: 8 }}><button className="btn small" disabled={busy} onClick={() => go({ do: 'buy', item: ask })}>사기</button><button className="btn ghost small" onClick={() => setAsk(null)}>닫기</button></div></>}</div>
        : Object.keys(wear).length ? <button className="link" style={{ alignSelf: 'flex-start' }} onClick={() => setWear({})}>초기화하기</button> : <p className="soft">사기 전에 마음껏 입혀 보세요. 돈이 들지 않아요.</p>}
      {err && <p className="err" role="alert">{err}</p>}</div>
    {groups.map(g => <section key={g} className="page" style={{ gap: 14, margin: 0 }}><h2>{g === '언제나' ? '언제나 살 수 있어요' : g}</h2><div className="goods">{now.filter(k => ITEMS[k].season === g).map(k => card(k, true))}</div></section>)}
    {later.length > 0 && <section className="page" style={{ gap: 14, margin: 0 }}><h2>다음 계절에 만나요</h2><div className="goods">{later.map(k => card(k, false))}</div></section>}
  </div>;
}

export function ChargeForm({ name, bank, test }: { name: string; bank: boolean; test: boolean }) {
  const [amount, setAmount] = useState(CHARGES[0]), [payer, setPayer] = useState(name), [agree, setAgree] = useState(false), [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  const go = async (d: object) => { setBusy(true); setErr(''); try { await send(d); location.href = '/shop'; } catch (x) { setErr(say(x)); setBusy(false); } };
  return <form className="card" id="charge" onSubmit={e => { e.preventDefault(); if (bank) void go({ do: 'charge', amount, payer, agree }); }}>
    <h2>충전하기</h2>
    {!bank && !test && <p>아직 충전을 준비하고 있어요. 달아 보기는 지금도 할 수 있어요.</p>}
    {(bank || test) && <fieldset className="f"><legend>충전할 금액</legend><div className="pick">{CHARGES.map(n => <label key={n}><input type="radio" name="amount" checked={amount === n} onChange={() => setAmount(n)} />{won(n)}</label>)}</div></fieldset>}
    {bank && <><label className="f">입금하는 분 이름<input value={payer} required maxLength={20} autoComplete="name" onChange={e => setPayer(e.target.value)} /></label>
      <p className="note">{bankWhen('충전돼요')} 충전금은 꾸미기 상점에서만 쓰고, 기한은 없어요. 쓰지 않고 남은 돈은 언제든 돌려 드려요. 저절로 충전되거나 결제되지 않아요.</p>
      <label className="check"><input type="checkbox" checked={agree} onChange={e => setAgree(e.target.checked)} /><span>충전과 환불 안내를 확인했어요</span></label></>}
    {err && <p className="err" role="alert">{err}</p>}
    {bank && <button className="btn" disabled={busy || !agree || !payer.trim()}>신청하고 계좌 보기</button>}
    {test && <button type="button" className="btn ghost" disabled={busy} onClick={() => go({ do: 'test', amount })}>시험으로 충전하기 (돈 안 나감)</button>}
  </form>;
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
