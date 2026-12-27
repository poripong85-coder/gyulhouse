/* 카카오페이: 가짜 카카오페이 서버를 세워 결제, 거절, 끊김, 환불을 돌려 봐요. 시험용 코드는 관리자만 쓸 수 있어요. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { inSeason, ITEMS, monthNow } from '../src/engine/decor.js';

const KP = 4331, calls = [], pays = new Map(); let mode = '', n = 0;
async function open(port, cid, fn) {
  const B = 'http://localhost:' + port, dir = mkdtempSync(path.join(tmpdir(), 'jip-'));
  const srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(port)], { stdio: 'ignore', env: { ...process.env, NODE_ENV: 'production', DATA_DIR: dir, SITE_URL: B, TOSS_CLIENT_KEY: '', TOSS_SECRET_KEY: '', ALLOW_TEST_PAY: '', ANTHROPIC_API_KEY: '', BANK_ACCOUNT: '시험은행 123-456 홍길동', ADMIN_PASSWORD: 'admin-pass-123', KAKAOPAY_SECRET_KEY: ' DEVkey\n', KAKAOPAY_CID: cid, KAKAOPAY_TESTER: 'K5@example.com', KAKAOPAY_API_BASE: 'http://localhost:' + KP } });
  const person = () => { const jar = {}; return async (u, d, h = {}, method = d ? 'POST' : 'GET') => { const r = await fetch(B + u, { method, redirect: 'manual', headers: { 'Content-Type': 'application/json', cookie: Object.entries(jar).map(x => x.join('=')).join('; '), ...h }, body: d && JSON.stringify(d) }); for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split(/=(.*)/s); jar[k] = v; } const t = await r.text(); return { s: r.status, t, j: t.startsWith('{') ? JSON.parse(t) : null, loc: decodeURIComponent(r.headers.get('location') || '') }; }; };
  const join = async () => { const go = person(); assert.equal((await go('/api/auth/join', { email: `k${++n}@example.com`, name: '모카', password: 'pass-word-1', agree: true }, { 'x-forwarded-for': '10.1.0.' + n })).s, 200); return go; };
  try { for (let i = 0; i < 80; i++) { try { if ((await fetch(B + '/api/health')).ok) break; } catch { /* 아직 */ } await new Promise(r => setTimeout(r, 200)); } await fn(join); } finally { srv.kill(); rmSync(dir, { recursive: true, force: true }); }
}
const OFF = Object.keys(ITEMS).find(k => !inSeason(ITEMS[k], monthNow())), fetchPatch = (go, h, wear) => go('/api/houses/' + h, { name: '모카네', guide: { kind: 'gyul' }, door: 'wood', wear }, {}, 'PATCH');
const buy = { pay: 'kakao', plan: 'small', agree: true };

test('카카오페이', async t => {
  const pay = createServer(async (q, s) => {
    let x = ''; for await (const c of q) x += c; const b = JSON.parse(x), what = q.url.split('/').pop(), send = (c, o) => { s.writeHead(c, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
    calls.push({ url: q.url, auth: q.headers.authorization, b });
    if (mode === 'devonly' && !q.headers.authorization.startsWith('DEV_SECRET_KEY ') || mode === 'nokey') return send(401, { error_code: -401, error_message: '권한 없음' });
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
      const cut = await start(); mode = 'cut'; assert.match((await b(cut)).loc, /make/, '응답이 끊겨도 확인한다'); mode = 'noready'; const no = await b('/api/orders', buy); assert.equal(no.s, 502); assert.doesNotMatch(no.j.error, /까닭/, '손님에게는 속사정을 보이지 않는다'); mode = ''; assert.match((await b('/pay/fail?to=shop&why=stop')).t, /결제를 멈췄어요/);
      assert.equal((await b('/api/admin', { do: 'login', password: 'admin-pass-123' })).s, 200); const adm = (await b('/admin')).t; assert.match(adm, /카카오페이/); assert.match(adm, /19,900원/);
      assert.match((await a('/privacy')).t, /간편결제: 카카오페이/);
    }));
    await t.test('꾸미기: 한 번에 사고, 하나씩 환불한다', () => open(4334, 'C123456789', async join => {
      const a = await join(), shop = d => a('/api/shop', d), start = async items => { const r = await shop({ do: 'kakao', items }); assert.equal(r.s, 200, r.t); const b = calls.at(-1).b; return [new URL(b.approval_url).pathname + '?pg_token=good', pays.get('T' + calls.length)]; }, mine = async () => (await a('/shop')).t.split('가지고 있어요').length - 1;
      assert.doesNotMatch((await a('/shop')).t, /충전/, '충전은 보이지 않는다'); assert.equal((await shop({ do: 'charge', amount: 1000, payer: '모카', agree: true })).s, 409);
      for (const [items, s] of [[[], 400], ['crown', 400], [['constructor'], 404], [[{}], 404], [[OFF], 409]]) assert.equal((await shop({ do: 'kakao', items })).s, s);
      const [u1, p1] = await start(['crown', 'flags', 'cone', 'crown']); assert.equal(p1.item_name, '꾸미기 왕관 외 2개'); assert.equal(p1.total_amount, 700); const base = await mine();
      assert.match((await a(u1.replace('good', 'bad'))).loc, /to=shop/); assert.equal(await mine(), base, '승인 전에는 없다');
      for (const r of await Promise.all([a(u1), a(u1)])) assert.match(r.loc, /shop\?done=1/); assert.ok(await mine() > base);
      assert.equal((await shop({ do: 'kakao', items: ['crown'] })).s, 409, '가진 물건은 다시 안 판다');
      /* 다른 창에서 이미 샀으면 승인하지 않는다 */
      const [u2] = await start(['bowtie']), [u3, p3] = await start(['bowtie']); await a(u2); assert.match((await a(u3)).loc, /빠져나가지 않았어요/); assert.equal(p3.status, 'AUTH');
      const user = p1.partner_user_id, back = item => shop({ do: 'return', item }), boss = item => a('/api/admin', { do: 'goods-refund', user, item }); assert.equal((await boss('crown')).s, 401);
      mode = 'nocancel'; assert.equal((await back('crown')).s, 502); mode = ''; const two = await Promise.all([back('crown'), back('crown')]); assert.equal(two.filter(r => r.s === 200).length, 1); assert.equal(p1.back, 300, '그 물건 값만 돌아간다');
      mode = 'cutcancel'; assert.equal((await back('cone')).s, 200); assert.equal(p1.back, 400, '응답이 끊겨도 두 번 돌려주지 않는다'); mode = 'dead'; assert.equal((await back('flags')).s, 502); mode = '';
      assert.equal((await a('/api/auth/leave', { password: 'pass-word-1' })).s, 409); assert.equal((await back('flags')).s, 200); assert.equal(p1.back, 700); assert.equal((await back('flags')).s, 404);
      /* 관리자가 환불하면 집에서도 떨어지고, 같이 산 다른 물건은 그대로다 */
      const [u4, p4] = await start(['crown', 'flags']); await a(u4); assert.equal((await a('/api/admin', { do: 'login', password: 'admin-pass-123' })).s, 200);
      const code = (await a('/api/admin', { do: 'codes', plan: 'small', count: 1, amount: 0, memo: '' })).j.codes[0], h = (await a('/api/codes', { code, agree: true })).j.house, put = wear => fetchPatch(a, h, wear);
      assert.equal((await put({ hat: 'crown' })).s, 200); assert.match((await a('/admin')).t, /왕관, 축하 깃발/); assert.match((await a('/my')).t, /산 물건<\/b>[^/]*왕관/, '내 집에서도 산 물건이 보인다');
      assert.equal((await put({ hat: 'crown', top: 'flags' })).s, 200); assert.equal((await back('crown')).s, 409, '단 물건은 고객이 환불하지 못한다'); assert.equal((await a('/api/admin', { do: 'login', password: 'admin-pass-123' })).s, 200); assert.equal((await boss('crown')).s, 200); assert.equal(p4.back, 300); assert.deepEqual((await a('/api/houses/' + h)).j.config.wear, { top: 'flags' }); assert.equal((await back('crown')).s, 404);
      const b = await join(); assert.equal((await b('/api/admin', { do: 'goods-refund', user, item: 'flags' })).s, 401);
    }));
    await t.test('시험 코드: 관리자와 심사용 계정에만 열린다', () => open(4332, 'TC0ONETIME', async join => {
      const k3 = await join(); assert.equal(n, 5); assert.match((await k3('/buy')).t, /카카오페이 시험하기/); assert.doesNotMatch((await k3('/shop')).t, /충전하기/); assert.ok((await k3('/api/shop', { do: 'kakao', items: ['crown'] })).j.url); mode = 'noready'; assert.match((await k3('/api/shop', { do: 'kakao', items: ['crown'] })).j.error, /까닭: 400 -1 x/); mode = 'devonly'; assert.ok((await k3('/api/shop', { do: 'kakao', items: ['crown'] })).j.url); mode = 'nokey'; const bad = (await k3('/api/shop', { do: 'kakao', items: ['crown'] })).j.error; assert.match(bad, /DEV로 시작하는 6글자.*401 -401 권한 없음/); assert.doesNotMatch(bad, /DEVkey/); mode = ''; assert.ok((await k3('/api/orders', buy)).j.url);
      const a = await join(); assert.doesNotMatch((await a('/buy')).t, /카카오페이 시험하기|카카오페이로 결제/); assert.equal((await a('/api/orders', buy)).s, 503); assert.equal((await a('/api/shop', { do: 'kakao', items: ['crown'] })).s, 503); assert.match((await a('/shop')).t, /충전하기/, '카카오페이가 열리기 전에는 충전으로 산다');
      await a('/api/admin', { do: 'login', password: 'admin-pass-123' }); assert.match((await a('/buy')).t, /카카오페이 시험하기/); assert.ok((await a('/api/orders', buy)).j.url);
      assert.match((await a(new URL(calls.at(-1).b.approval_url).pathname + '?pg_token=good')).loc, /make/); const adm = (await a('/admin')).t; assert.match(adm, /카카오페이 시험/); assert.match(adm, /모두 <b>0원/, '시험 결제는 매출에 넣지 않는다');
      assert.equal((await a(`/api/orders/${calls.at(-1).b.partner_order_id}/cancel`, {})).s, 200);
    }));
  } finally { pay.close(); pay.closeAllConnections(); }
});
