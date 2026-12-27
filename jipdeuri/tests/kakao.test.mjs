/* 카카오페이: 가짜 카카오페이 서버를 세워 결제, 거절, 끊김, 환불을 돌려 봐요. 시험용 코드는 관리자만 쓸 수 있어요. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

const KP = 4331, calls = [], pays = new Map(); let mode = '', n = 0;
async function open(port, cid, fn, coins = '') {
  const B = 'http://localhost:' + port, dir = mkdtempSync(path.join(tmpdir(), 'jip-'));
  const srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], { stdio: 'ignore', env: { ...process.env, NODE_ENV: 'production', DATA_DIR: dir, SITE_URL: B, TOSS_CLIENT_KEY: '', TOSS_SECRET_KEY: '', ALLOW_TEST_PAY: '', ANTHROPIC_API_KEY: '', BANK_ACCOUNT: '시험은행 123-456 홍길동', ADMIN_PASSWORD: 'admin-pass-123', KAKAOPAY_SECRET_KEY: 'DEVkey', KAKAOPAY_CID: cid, KAKAOPAY_COINS: coins, KAKAOPAY_TESTER: 'K5@example.com', KAKAOPAY_API_BASE: 'http://localhost:' + KP } });
  const person = () => { const jar = {}; return async (u, d, h = {}) => { const r = await fetch(B + u, { method: d ? 'POST' : 'GET', redirect: 'manual', headers: { 'Content-Type': 'application/json', cookie: Object.entries(jar).map(x => x.join('=')).join('; '), ...h }, body: d && JSON.stringify(d) }); for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split(/=(.*)/s); jar[k] = v; } const t = await r.text(); return { s: r.status, t, j: t.startsWith('{') ? JSON.parse(t) : null, loc: decodeURIComponent(r.headers.get('location') || '') }; }; };
  const join = async () => { const go = person(); assert.equal((await go('/api/auth/join', { email: `k${++n}@example.com`, name: '모카', password: 'pass-word-1', agree: true }, { 'x-forwarded-for': '10.1.0.' + n })).s, 200); return go; };
  try { for (let i = 0; i < 80; i++) { try { if ((await fetch(B + '/api/health')).ok) break; } catch { /* 아직 */ } await new Promise(r => setTimeout(r, 200)); } await fn(join); } finally { srv.kill(); rmSync(dir, { recursive: true, force: true }); }
}
const buy = { pay: 'kakao', plan: 'small', agree: true };

test('카카오페이', async t => {
  const pay = createServer(async (q, s) => {
    let x = ''; for await (const c of q) x += c; const b = JSON.parse(x), what = q.url.split('/').pop(), send = (c, o) => { s.writeHead(c, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
    calls.push({ url: q.url, auth: q.headers.authorization, b });
    if (what === 'ready') { if (mode === 'noready') return send(400, { error_code: -1, error_message: 'x' }); const tid = 'T' + calls.length; pays.set(tid, { ...b, status: 'AUTH' }); return send(200, { tid, next_redirect_pc_url: 'https://kakao.example/pc', next_redirect_mobile_url: 'https://kakao.example/m' }); }
    const p = pays.get(b.tid); if (!p || p.cid !== b.cid) return send(400, { error_code: -2 });
    const out = () => ({ tid: b.tid, partner_order_id: p.partner_order_id, status: p.status, cancel_available_amount: { total: p.total_amount - (p.back || 0) }, amount: { total: mode === 'less' ? 100 : p.total_amount } });
    if (what === 'approve') { if (b.pg_token !== 'good' || p.status !== 'AUTH' || b.partner_user_id !== p.partner_user_id) return send(400, { error_code: -3 }); p.status = 'SUCCESS_PAYMENT'; return mode === 'cut' ? s.destroy() : send(200, out()); }
    if (what === 'order' && mode === 'dead') return s.destroy(); if (what === 'cancel' && mode === 'dead') { p.back = (p.back || 0) + b.cancel_amount; return s.destroy(); }
    if (what === 'order') return send(200, out());
    if (mode === 'nocancel' || b.cancel_amount > p.total_amount - (p.back || 0)) return send(500, {}); p.back = (p.back || 0) + b.cancel_amount; p.status = p.back === p.total_amount ? 'CANCEL_PAYMENT' : 'PART_CANCEL_PAYMENT'; return mode === 'cutcancel' ? s.destroy() : send(200, out());
  }).listen(KP);
  try {
    await t.test('실제 코드: 결제하고 환불한다', () => open(4330, 'C123456789', async join => {
      const a = await join(), page = (await a('/buy')).t; assert.match(page, /카카오페이로 결제하기/); assert.match(page, /신청하고 계좌 보기/); assert.doesNotMatch(page, /시험/); assert.ok(page.indexOf('카카오페이로 결제하기') < page.indexOf('신청하고 계좌 보기'));
      assert.equal((await a('/api/orders', { ...buy, agree: false })).s, 400);
      assert.equal((await a('/api/orders', buy)).j.url, 'https://kakao.example/pc'); assert.equal((await a('/api/orders', buy, { 'user-agent': 'iPhone Mobile' })).j.url, 'https://kakao.example/m');
      const c = calls.at(-1), id = c.b.partner_order_id, back = new URL(c.b.approval_url).pathname; assert.equal(c.url, '/online/v1/payment/ready'); assert.equal(c.auth, 'SECRET_KEY DEVkey'); assert.equal(c.b.total_amount, 19900); assert.ok(back.endsWith(id));
      assert.match((await a(back + '?pg_token=bad')).loc, /fail/); assert.match((await a('/api/pay/kakao/none?pg_token=good')).loc, /fail/); assert.match((await a(back)).loc, /fail/);
      const ok = await Promise.all([a(back + '?pg_token=good'), a(back + '?pg_token=good')]); for (const r of ok) assert.match(r.loc, /\/make\//); assert.equal(ok[0].loc, ok[1].loc, '두 번 돌아와도 한 채');
      const b = await join(); assert.equal((await b(`/api/orders/${id}/cancel`, {})).s, 404); mode = 'nocancel'; assert.equal((await a(`/api/orders/${id}/cancel`, {})).s, 502); mode = '';
      assert.equal((await a(`/api/orders/${id}/cancel`, {})).s, 200); assert.equal(calls.at(-1).b.cancel_amount, 19900); assert.equal([...pays.values()].find(p => p.partner_order_id === id).status, 'CANCEL_PAYMENT');
      const start = async () => { await b('/api/orders', buy); return new URL(calls.at(-1).b.approval_url).pathname + '?pg_token=good'; };
      mode = 'less'; const less = await start(); assert.match((await b(less)).loc, /fail/, '금액이 다르면 집이 생기지 않는다'); mode = '';
      const cut = await start(); mode = 'cut'; assert.match((await b(cut)).loc, /make/, '응답이 끊겨도 확인한다'); mode = 'noready'; assert.equal((await b('/api/orders', buy)).s, 502); mode = '';
      assert.equal((await b('/api/admin', { do: 'login', password: 'admin-pass-123' })).s, 200); const adm = (await b('/admin')).t; assert.match(adm, /카카오페이/); assert.match(adm, /19,900원/);
      assert.match((await a('/privacy')).t, /간편결제: 카카오페이/); assert.doesNotMatch((await a('/shop')).t, /카카오페이로/, '허락 전에는 코인에 쓰지 않는다'); assert.equal((await a('/api/shop', { do: 'charge', pay: 'kakao', amount: 1000, agree: true })).s, 503);
    }));
    await t.test('코인: 충전하고 쓰고 남은 만큼 돌려받는다', () => open(4334, 'C123456789', async join => {
      const a = await join(), shop = d => a('/api/shop', d), bal = async () => (await a('/api/shop')).j.balance, add = async amount => { const r = await shop({ do: 'charge', pay: 'kakao', amount, agree: true }); assert.equal(r.s, 200); const b = calls.at(-1).b; return [new URL(b.approval_url).pathname + '?pg_token=good', pays.get('T' + calls.length)]; };
      const page = (await a('/shop')).t; assert.match(page, /10코인/); assert.match(page, /카카오페이로/); assert.equal((await shop({ do: 'charge', pay: 'kakao', amount: 1000 })).s, 400); assert.equal((await shop({ do: 'charge', pay: 'kakao', amount: 100, agree: true })).s, 400);
      const [u1, p1] = await add(1000); assert.equal(p1.item_name, '온라인 집들이 10코인'); assert.equal(await bal(), 0, '승인 전에는 0'); assert.match((await a(u1.replace('good', 'bad'))).loc, /to=shop/);
      for (const r of await Promise.all([a(u1), a(u1)])) assert.match(r.loc, /shop\?done=1/); assert.equal(await bal(), 1000, '두 번 돌아와도 한 번만 충전된다');
      const [u2, p2] = await add(3000); await a(u2); assert.equal(await bal(), 4000); await shop({ do: 'buy', item: 'crown' }); assert.equal(await bal(), 3700);
      mode = 'nocancel'; assert.equal((await shop({ do: 'refund' })).s, 502); assert.equal(await bal(), 3700, '실패하면 코인이 그대로'); mode = '';
      const two = await Promise.all([shop({ do: 'refund' }), shop({ do: 'refund' })]); assert.equal(two.filter(r => r.s === 200).length, 1); assert.equal(two.find(r => r.s === 200).j.sent, 3700); assert.equal(await bal(), 0); assert.equal((p1.back || 0) + p2.back, 3700, '쓴 만큼은 빼고 돌려준다'); assert.equal((await shop({ do: 'refund' })).s, 409);
      /* 무르면 코인으로 돌아오고, 그 코인도 돌려받는다 */
      assert.equal((await shop({ do: 'return', item: 'crown' })).j.balance, 300); assert.equal((await shop({ do: 'refund' })).j.sent, 300); assert.equal(p1.back + p2.back, 4000);
      /* 응답이 끊겨도 두 번 돌려주지 않는다 */
      const [u3, p3] = await add(1000); await a(u3); mode = 'cutcancel'; assert.equal((await shop({ do: 'refund' })).j.sent, 1000); mode = '';
      const [u4, p4] = await add(5000); await a(u4); mode = 'dead'; assert.equal((await shop({ do: 'refund' })).s, 502); assert.equal(await bal(), 0, '확인 중에는 쓸 수 없다'); mode = '';
      assert.match((await a('/shop')).t, /확인하고 있어요/); assert.equal((await a('/api/auth/leave', { password: 'pass-word-1' })).s, 409); assert.equal((await shop({ do: 'refund' })).j.sent, 5000); assert.equal(p3.back, 1000); assert.equal(p4.back, 5000);
      /* 계좌이체로 충전한 만큼은 카카오페이로 나가지 않는다 */
      const id = (await shop({ do: 'charge', amount: 1000, payer: '모카', agree: true })).j.id, [u5, p5] = await add(1000); await a(u5); assert.match((await a('/shop')).t, /123-456/, '카카오페이를 써도 계좌 신청은 남는다');
      assert.equal((await a('/api/admin', { do: 'login', password: 'admin-pass-123' })).s, 200); await a('/api/admin', { do: 'charge-paid', order: id }); assert.equal(await bal(), 2000); assert.equal((await shop({ do: 'refund' })).j.sent, 1000); assert.equal(p5.back, 1000); assert.equal(await bal(), 1000); assert.match((await a('/admin')).t, /코인 충전/);
      const b = await join(); assert.equal((await b('/api/shop', { do: 'refund' })).s, 409);
    }, '1'));
    await t.test('시험 코드: 관리자와 심사용 계정에만 열린다', () => open(4332, 'TC0ONETIME', async join => {
      const k3 = await join(); assert.equal(n, 5); assert.match((await k3('/buy')).t, /카카오페이 시험하기/); assert.match((await k3('/shop')).t, /카카오페이 시험 충전/); assert.ok((await k3('/api/orders', buy)).j.url);
      const a = await join(); assert.doesNotMatch((await a('/buy')).t, /카카오페이 시험하기|카카오페이로 결제/); assert.equal((await a('/api/orders', buy)).s, 503); assert.equal((await a('/api/shop', { do: 'charge', pay: 'kakao', amount: 1000, agree: true })).s, 503); assert.doesNotMatch((await a('/shop')).t, /카카오페이/);
      await a('/api/admin', { do: 'login', password: 'admin-pass-123' }); assert.match((await a('/buy')).t, /카카오페이 시험하기/); assert.ok((await a('/api/orders', buy)).j.url);
      assert.match((await a(new URL(calls.at(-1).b.approval_url).pathname + '?pg_token=good')).loc, /make/); const adm = (await a('/admin')).t; assert.match(adm, /카카오페이 시험/); assert.match(adm, /모두 <b>0원/, '시험 결제는 매출에 넣지 않는다');
      assert.equal((await a(`/api/orders/${calls.at(-1).b.partner_order_id}/cancel`, {})).s, 200);
    }));
  } finally { pay.close(); pay.closeAllConnections(); }
});
