import type { Metadata } from 'next';
import { AddRefund, AdminLogin, AdminOut, BankTools, GiftRefund, GoodsRefund, TasteTools, OrderTools, Remind, ResetByEmail, WalletRefund } from '@/components/Admin';
import { Funnel } from '@/components/Funnel';
import { AnswerBox } from '@/components/Ask';
import { addName, type Add } from '@/lib/adds';
import { GIFT_STATE } from '@/lib/gift';
import { giftsFor, giftState } from '@/lib/gifts';
import { asksFor } from '@/lib/asks';
import { MODELS, modelNow, spent } from '@/lib/models';
import { Models } from '@/components/Models';
import { mailReady } from '@/lib/mail';
import { tasteInfo } from '@/lib/taste';
import { isAdmin } from '@/lib/auth';
import { all, one } from '@/lib/db';
import { itemName as itemLabel, itemNames } from '@/lib/goodspay';
import { aiReady, bankAccount, BUSINESS, dayText, itemName, siteUrl, testPay, won, tossReady, type Item, talkKey } from '@/lib/site';

export const metadata: Metadata = { title: '관리 · 온라인 집들이', robots: { index: false, follow: false } };
type Row = { id: string; plan: Item; amount: number; status: string; method: string | null; paid_at: number; email: string; user: string; open: string | null; rooms: number; draws: number; failed: number };
const LABEL: Record<string, string> = { paid: '결제됨', canceling: '취소 처리 중', canceled: '취소됨' }, PER = 50;
const day = (t: number) => new Date(t).toLocaleString('ko-KR', { timeZone: 'Asia/Seoul', dateStyle: 'medium', timeStyle: 'short' });

export default async function Page({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  if (!(await isAdmin())) return <main className="narrow"><h1>관리</h1><AdminLogin /></main>;
  const s = await searchParams, q = String(s.q ?? '').trim().slice(0, 100), page = Math.max(0, Math.floor(Number(s.p)) || 0), key = process.env.TOSS_CLIENT_KEY || '';
  const start = new Date(Date.now() + 9 * 36e5); start.setUTCDate(1); start.setUTCHours(0, 0, 0, 0); const since = +start - 9 * 36e5;
  const sum = one<{ n: number; won: number; mn: number; mwon: number }>("SELECT count(*) n, coalesce(sum(amount),0) won, coalesce(sum(paid_at>=?),0) mn, coalesce(sum(CASE WHEN paid_at>=? THEN amount END),0) mwon FROM orders WHERE status='paid' AND plan<>'taste' AND method NOT IN ('test','kakao-test')", since, since)!;
  const rows = all<Row>(`SELECT o.id,o.plan,o.amount,o.status,o.method,o.paid_at,u.email,u.name AS user,h.status AS open,
    (SELECT count(*) FROM rooms r WHERE r.house_id=h.id) rooms,(SELECT coalesce(sum(attempts),0) FROM rooms r WHERE r.house_id=h.id) draws,(SELECT count(*) FROM rooms r WHERE r.house_id=h.id AND r.status='failed') failed
    FROM orders o JOIN users u ON u.id=o.user_id LEFT JOIN houses h ON h.id=o.house_id WHERE o.status<>'pending' AND o.plan<>'taste' AND (?='' OR instr(u.email,lower(?))>0 OR o.id=?) ORDER BY o.paid_at DESC LIMIT ? OFFSET ?`, q, q, q, PER + 1, page * PER);
  const soon = all<{ id: string; name: string; email: string; expires: number }>("SELECT h.id,h.name,u.email,h.expires FROM houses h JOIN orders o ON o.id=h.order_id JOIN users u ON u.id=h.user_id WHERE o.status='paid' AND o.plan<>'taste' AND h.expires BETWEEN ? AND ? ORDER BY h.expires LIMIT 100", Date.now() - 30 * 864e5, Date.now() + 30 * 864e5);
  const waits = all<{ id: string; plan: Item; amount: number; payer: string; email: string; user: string; created: number }>("SELECT o.id,o.plan,o.amount,o.payment_key AS payer,o.created,u.email,u.name AS user FROM orders o JOIN users u ON u.id=o.user_id WHERE o.status='pending' AND o.method='bank' ORDER BY o.created DESC LIMIT 100");
  const charges = all<{ id: string; amount: number; payer: string; email: string; user: string; created: number }>("SELECT c.id,c.amount,c.payer,c.created,u.email,u.name AS user FROM charges c JOIN users u ON u.id=c.user_id WHERE c.status='pending' ORDER BY c.created DESC LIMIT 100");
  const purse = one<{ won: number; mwon: number }>("SELECT coalesce(sum(amount),0) won, coalesce(sum(CASE WHEN paid_at>=? THEN amount END),0) mwon FROM charges WHERE status='paid' AND method='bank'", since)!;
  /* 시험 충전만 한 사람은 돌려줄 돈이 없어서 빼요. */
  const wallets = all<{ id: string; name: string; email: string; n: number }>("SELECT u.id,u.name,u.email,sum(w.delta) n FROM wallet w JOIN users u ON u.id=w.user_id WHERE EXISTS(SELECT 1 FROM charges c WHERE c.user_id=u.id AND c.status='paid' AND c.method='bank') GROUP BY u.id HAVING n>0 ORDER BY u.email LIMIT 200");
  const buys = all<{ id: string; items: string; amount: number; back: number; method: string; paid_at: number; email: string; user: string }>("SELECT b.id,b.items,b.amount,b.back,b.method,b.paid_at,u.email,u.name AS user FROM buys b JOIN users u ON u.id=b.user_id WHERE b.status='paid' AND (?='' OR instr(u.email,lower(?))>0 OR b.id=?) ORDER BY b.paid_at DESC LIMIT 50", q, q, q);
  const owned = all<{ user_id: string; item: string; price: number; used: number; created: number; buy: string | null; email: string; user: string }>("SELECT g.*,u.email,u.name AS user FROM goods g JOIN users u ON u.id=g.user_id WHERE ?='' OR instr(u.email,lower(?))>0 ORDER BY g.used<2, g.created DESC LIMIT 50", q, q);
  const decor = one<{ won: number; mwon: number }>("SELECT coalesce(sum(amount-back),0) won, coalesce(sum(CASE WHEN paid_at>=? THEN amount-back END),0) mwon FROM buys WHERE status='paid' AND method='kakao'", since)!;
  const adds = all<Add & { email: string; user: string; house: string | null }>("SELECT a.*,u.email,u.name AS user,h.name AS house FROM adds a JOIN users u ON u.id=a.user_id LEFT JOIN houses h ON h.id=a.house_id WHERE (a.status<>'pending' OR a.method='bank') AND (a.status IN ('pending','canceling') OR ?='' OR instr(u.email,lower(?))>0 OR a.id=?) ORDER BY a.status IN ('pending','canceling') DESC, a.created DESC LIMIT 100", q, q, q), addWait = adds.filter(a => a.status === 'pending'), addDone = adds.filter(a => a.status !== 'pending');
  const plus = one<{ won: number; mwon: number }>("SELECT coalesce(sum(amount),0) won, coalesce(sum(CASE WHEN paid_at>=? THEN amount END),0) mwon FROM adds WHERE status='paid' AND method<>'kakao-test'", since)!;
  const gifts = giftsFor(q), giftWait = gifts.filter(g => g.status === 'pending'), giftBack = gifts.filter(g => g.status === 'canceling'), giftDone = gifts.filter(g => g.status === 'paid' || g.status === 'canceled');
  const box = one<{ n: number; won: number; used: number }>("SELECT count(CASE WHEN c.order_id IS NULL THEN 1 END) n, coalesce(sum(CASE WHEN c.order_id IS NULL THEN g.amount END),0) won, count(c.order_id) used FROM gifts g JOIN codes c ON c.code=g.code WHERE g.status='paid' AND c.void_at IS NULL")!;
  const taste = tasteInfo(), tried = one<{ drew: number; bought: number }>("SELECT count(CASE WHEN EXISTS(SELECT 1 FROM rooms r WHERE r.house_id=t.house_id AND r.art IS NOT NULL) THEN 1 END) drew, count(CASE WHEN EXISTS(SELECT 1 FROM orders o WHERE o.house_id=t.house_id AND o.plan NOT IN ('taste','renew') AND o.status='paid') THEN 1 END) bought FROM orders t WHERE t.plan='taste'")!;
  const asks = asksFor(false), told = asksFor(true);
  const checks: [boolean, string, string][] = [
    [siteUrl().startsWith('https'), '서비스 주소', 'SITE_URL에 https로 시작하는 주소를 넣어요'],
    [key ? key.startsWith('live_') && (process.env.TOSS_SECRET_KEY || '').startsWith('live_') : !testPay(), key ? '진짜 결제' : '이용권으로 팔기', key ? '지금은 시험 키라서 돈이 들어오지 않아요. live_ 키로 바꿔요' : '지금은 누구나 돈을 내지 않고 집을 지을 수 있어요. ALLOW_TEST_PAY를 빼요'],
    [!!bankAccount() || !!key, '입금받을 계좌', 'BANK_ACCOUNT에 은행, 계좌번호, 예금주를 적으면 신청을 받을 수 있어요'],
    [aiReady(), 'AI 그림', 'ANTHROPIC_API_KEY가 없어서 사진을 도트로 바꾸기만 해요'],
    [Object.values(BUSINESS).every(Boolean), '사업자 정보', 'BIZ_로 시작하는 여섯 칸을 모두 채워요'],
    [!!process.env.CONTACT_EMAIL, '문의 이메일', 'CONTACT_EMAIL을 채워요'],
    [mailReady(), '비밀번호 메일', 'RESEND_API_KEY와 MAIL_FROM을 채우면 고객에게 링크가 저절로 가요. 그 전에는 아래에서 직접 만들어 보내요'],
    [!!talkKey(), '채팅 문의', 'CHANNEL_PLUGIN_KEY에 채널톡 플러그인 키를 넣으면 문의하기 단추가 나와요']
  ];
  const ai = spent(since), avgAi = all<{ model: keyof typeof MODELS; n: number; w: number }>('SELECT model,count(*) n,avg(won) w FROM ai WHERE ok=1 GROUP BY model'), aiText = `이번 달 ${ai.n}번 · ${won(Math.round(ai.won))}` + avgAi.map(m => ` · ${MODELS[m.model]?.name ?? m.model} 한 장 평균 ${won(Math.round(m.w))}`).join('');
  const link = (p: number) => `/admin?p=${p}&q=${encodeURIComponent(q)}`;
  return <main className="narrow">
    <div className="row between"><h1>관리</h1><AdminOut /></div>
    <section className="card"><h2>매출</h2><p>이번 달 <b>{won(sum.mwon)}</b> · {sum.mn}건</p><p>모두 <b>{won(sum.won)}</b> · {sum.n}건</p><p className="soft">환불한 주문과 앱의 시험 결제는 뺐어요. 토스 시험 키로 낸 주문은 들어 있어요. 이용권은 고객이 쓴 날 매출에 들어가요. 수수료와 부가세를 빼기 전 금액이에요.</p><p>공간 추가와 입구: 이번 달 <b>{won(plus.mwon)}</b> · 모두 <b>{won(plus.won)}</b></p><p>꾸미기 카카오페이: 이번 달 <b>{won(decor.mwon)}</b> · 모두 <b>{won(decor.won)}</b></p><p>꾸미기 상점 충전: 이번 달 <b>{won(purse.mwon)}</b> · 모두 <b>{won(purse.won)}</b></p><p>선물하기: 아직 안 연 선물 <b>{box.n}개, {won(box.won)}</b> · 연 선물 {box.used}개</p><p className="soft">선물값은 받은 날이 아니라 친구가 연 날 위 매출에 들어가요. </p><p className="soft">추가와 꾸미기로 받은 돈은 위 매출에 더하지 않았어요. 카카오페이는 환불을 뺀 금액이고, 충전은 나중에 돌려준 돈을 빼지 않은 금액이에요.</p></section>
    {checks.some(c => !c[0]) && <section className="card"><h2>문 열기 전에 채울 것</h2><ul className="plain">{checks.map(([ok, n, how]) => <li key={n}><b>{ok ? '됐어요' : '아직'}</b> {n}{!ok && <span className="soft">: {how}</span>}</li>)}</ul></section>}
    {waits.length > 0 && <section className="card peel"><h2>입금을 기다리는 신청 {waits.length}건</h2><p>통장에 들어온 이름과 금액이 맞으면 눌러 주세요. 고객 화면에서 바로 집 짓기가 열려요.</p>{waits.map(w => <div key={w.id} className="card"><h3>{w.payer} · {won(w.amount)}</h3><p style={{ overflowWrap: 'anywhere' }}>{itemName(w.plan)} · {day(w.created)} 신청{w.created < Date.now() - 3 * 864e5 && ' (3일 지남)'}<br />{w.user} · {w.email}</p><BankTools id={w.id} payer={w.payer} price={won(w.amount)} /></div>)}</section>}
    {addWait.length > 0 && <section className="card peel"><h2>추가 결제 입금을 기다리는 신청 {addWait.length}건</h2>{addWait.map(a => <div key={a.id} className="card"><h3>{a.payment_key} · {won(a.amount)}</h3><p style={{ overflowWrap: 'anywhere' }}>{addName(a)} · {a.house} · {day(a.created)} 신청<br />{a.user} · {a.email}</p><BankTools add id={a.id} payer={a.payment_key || ''} price={won(a.amount)} /></div>)}</section>}
    {giftWait.length > 0 && <section className="card peel"><h2>선물하기 입금을 기다리는 신청 {giftWait.length}건</h2>{giftWait.map(g => <div key={g.id} className="card"><h3>{g.payer} · {won(g.amount)}</h3><p style={{ overflowWrap: 'anywhere' }}>{itemName(g.plan)} 선물 · {day(g.created)} 신청{g.created < Date.now() - 3 * 864e5 && ' (3일 지남)'}<br />{g.user} · {g.email}</p><BankTools gift id={g.id} payer={g.payer} price={won(g.amount)} /></div>)}</section>}
    {giftBack.length > 0 && <section className="card peel"><h2>돌려줄 선물값 {giftBack.length}건</h2><p>고객이 선물을 취소했어요. 돌려받을 계좌를 문의 메일로 받으면 3영업일 안에 보내 주세요.</p>{giftBack.map(g => <div key={g.id} className="card"><h3>{g.payer} · {won(g.amount)}</h3><p style={{ overflowWrap: 'anywhere' }}>{itemName(g.plan)} 선물 · {day(g.paid_at!)} 입금 확인<br />{g.user} · {g.email}</p><GiftRefund waiting id={g.id} price={won(g.amount)} /></div>)}</section>}
    {charges.length > 0 && <section className="card peel"><h2>충전을 기다리는 신청 {charges.length}건</h2>{charges.map(w => <div key={w.id} className="card"><h3>{w.payer} · {won(w.amount)}</h3><p style={{ overflowWrap: 'anywhere' }}>상점 충전 · {day(w.created)} 신청{w.created < Date.now() - 3 * 864e5 && ' (3일 지남)'}<br />{w.user} · {w.email}</p><BankTools charge id={w.id} payer={w.payer} price={won(w.amount)} /></div>)}</section>}
    {asks.length > 0 && <section className="card peel"><h2>답변을 기다리는 글 {asks.length}개</h2>{asks.map(a => <AnswerBox key={a.id} a={a} />)}</section>}
    {told.length > 0 && <details><summary>답변한 글 {told.length}개</summary>{told.map(a => <AnswerBox key={a.id} a={a} />)}</details>}
    <Funnel days={[30, 90].includes(Number(s.d)) ? Number(s.d) : 7} />
    <section className="card"><div className="row between"><h2>무료 맛보기</h2><span className="badge">{taste.open ? '받는 중' : taste.on ? '자리가 다 찼어요' : '닫혀 있어요'}</span></div><p>시작 <b>{taste.n}명</b> · 그림 완성 <b>{tried.drew}명</b> · 이용권으로 이어 지음 <b>{tried.bought}명</b></p><TasteTools on={taste.on} max={taste.max} n={taste.n} /></section>
    {aiReady() && <Models now={modelNow()} list={Object.entries(MODELS).map(([id, m]) => ({ id, name: m.name }))} avg={aiText} />}
    <a className="btn" href="/admin/codes">이용권 만들기</a>
    {!tossReady() && <a className="btn ghost" href="/buy">시험으로 집 지어 보기</a>}
    {!tossReady() && <a className="btn ghost" href="/shop">시험으로 상점 써 보기</a>}
    {soon.length > 0 && <section className="card"><h2>연장을 안내할 집 {soon.length}채</h2><p className="soft">곧 끝나거나 끝난 지 30일이 안 된 집이에요. 안내를 복사해 이메일로 보내 주세요.</p>{soon.map(h => <div className="row between" key={h.id}><span style={{ overflowWrap: 'anywhere' }}><b>{h.name}</b> · {dayText(h.expires)}{h.expires < Date.now() && ' (끝남)'}<br />{h.email}</span><Remind name={h.name} expires={h.expires} base={siteUrl()} /></div>)}</section>}
    <h2>주문</h2>
    <form className="row"><input name="q" defaultValue={q} aria-label="이메일이나 주문 번호로 찾기" placeholder="이메일이나 주문 번호" /><button className="btn small">찾기</button></form>
    {rows.length === 0 && <p className="soft">{q ? '찾는 주문이 없어요.' : '아직 주문이 없어요.'}</p>}
    {rows.slice(0, PER).map(r => { const n = won(r.amount); return <article className="card" key={r.id}>
      <div className="row between"><h3>{r.user}</h3><span className="badge">{LABEL[r.status]}</span></div>
      <p style={{ overflowWrap: 'anywhere' }}>{r.email}<br />{itemName(r.plan)} · {n} · {r.method === 'test' ? '시험 결제' : r.method === 'code' ? '이용권' : r.method === 'bank' ? '계좌이체' : r.method === 'kakao' ? '카카오페이' : r.method === 'kakao-test' ? '카카오페이 시험' : r.method}<br />{day(r.paid_at)}<br /><span className="soft">{r.id}</span></p>
      <p className="soft">{r.open === null ? '집을 지웠어요' : `${r.open === 'open' ? '집들이 중' : '짓는 중'} · 공간과 문 ${r.rooms}장 · AI 그림 ${r.draws}번`}{r.failed > 0 && ` · 실패한 그림 ${r.failed}장`}</p>
      {r.status !== 'canceled' && <OrderTools id={r.id} price={n} code={r.method === 'code'} renew={r.plan === 'renew'} bank={r.method === 'bank'} />}</article>; })}
    {(page > 0 || rows.length > PER) && <div className="row between">{page > 0 ? <a href={link(page - 1)}>최근 주문</a> : <span />}{rows.length > PER && <a href={link(page + 1)}>지난 주문</a>}</div>}
    {addDone.length > 0 && <details open={addDone.some(a => a.status === 'canceling')}><summary>추가 결제 (최근 {addDone.length}건)</summary>{addDone.map(a => <div className="card" key={a.id} style={{ marginTop: 10 }}><p style={{ overflowWrap: 'anywhere' }}><b>{addName(a)}</b> · {won(a.amount)} · {a.method === 'bank' ? '계좌이체' : a.method === 'kakao-test' ? '카카오페이 시험' : '카카오페이'} · {LABEL[a.status]}<br />{a.house ?? '지운 집'} · {a.user} · {a.email}<br />{day(a.paid_at!)}</p>{a.status !== 'canceled' && <AddRefund id={a.id} name={addName(a)} price={won(a.amount)} bank={a.method === 'bank'} />}</div>)}</details>}
    {giftDone.length > 0 && <details><summary>선물하기 (최근 {giftDone.length}건)</summary>{giftDone.map(g => { const st = giftState(g); return <div className="card" key={g.id} style={{ marginTop: 10 }}><p style={{ overflowWrap: 'anywhere' }}><b>{itemName(g.plan)}</b> · {won(g.amount)} · {GIFT_STATE[st]}<br />{g.user} · {g.email}<br />{day(g.paid_at!)} 입금 확인 · {g.code}</p>{(st === 'ready' || st === 'void') && <GiftRefund waiting={false} id={g.id} price={won(g.amount)} />}</div>; })}</details>}
    {owned.length > 0 && <details><summary>꾸미기 물건 환불 (최근 {owned.length}개)</summary><p className="soft">산 지 7일 안이고 집에 단 적이 없으면 고객이 상점에서 직접 환불해요. 물건에 문제가 있어 돌려줄 때만 여기서 눌러 주세요. 위의 주문 찾기에 이메일을 적으면 그 고객 것만 보여요.</p>{owned.map(g => <div className="card" key={g.user_id + g.item} style={{ marginTop: 10 }}><p style={{ overflowWrap: 'anywhere' }}><b>{itemLabel(g.item)}</b> · {won(g.price)} · {g.buy ? '카카오페이' : '충전금'}<br />{g.user} · {g.email}<br />{day(g.created)} · {g.used >= 2 ? '환불을 확인하는 중' : g.used ? '집에 달았어요' : '아직 안 달았어요'}</p><GoodsRefund user={g.user_id} item={g.item} name={itemLabel(g.item)} price={won(g.price)} kakao={!!g.buy} /></div>)}</details>}
    {buys.length > 0 && <details><summary>꾸미기 카카오페이 주문 (최근 {buys.length}건)</summary>{buys.map(b => <div className="card" key={b.id} style={{ marginTop: 10 }}><p style={{ overflowWrap: 'anywhere' }}><b>{b.user}</b> · {itemNames(b)} · {won(b.amount)}{b.method === 'kakao-test' && ' (시험)'}<br />{b.email} · {day(b.paid_at)}{b.back > 0 && <><br />돌려준 돈 {won(b.back)}</>}<br /><span className="soft">{b.id}</span></p></div>)}</details>}
    {wallets.length > 0 && <details><summary>충전금이 남은 고객 {wallets.length}명</summary>{wallets.map(w => <div className="card" key={w.id} style={{ marginTop: 10 }}><p style={{ overflowWrap: 'anywhere' }}><b>{w.name}</b> · {won(w.n)}<br />{w.email}</p><WalletRefund user={w.id} amount={w.n} price={won(w.n)} /></div>)}</details>}
    <ResetByEmail />
    <section className="card"><h3>데이터 백업</h3><p>서버가 날마다 복사해 7일치를 갖고 있어요. 서버가 고장 날 때를 대비해 가끔 받아 두세요. 고객 정보가 들어 있으니 안전한 곳에 두세요.</p><a className="btn ghost small" href="/api/admin/backup" download>지금 백업 받기</a></section>
  </main>;
}
