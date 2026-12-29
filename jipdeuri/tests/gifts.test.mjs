/* 집들이 선물하기: 계좌이체로 신청하고, 입금이 확인되면 링크가 열리고, 친구가 한 번 쓴다 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { giftText, giftTitle } from '../src/lib/gift.ts';

test('보낼 글을 만든다', () => {
  assert.equal(giftTitle({ to: '모카', from: '보리' }), '보리님이 모카님에게 집들이 선물을 보냈어요'); assert.equal(giftTitle({ to: '', from: '' }), '집들이 선물을 보냈어요');
  assert.match(giftText({ to: '모카', from: '보리', note: '축하해', look: 'peel' }, 'LINK'), /^보리님이 모카님에게 .*\n\n축하해\n\n.*\nLINK$/s);
});

test('선물을 사고 보내고 연다', async () => {
  const P = 4386, B = 'http://localhost:' + P, dir = mkdtempSync(path.join(tmpdir(), 'jip-'));
  const srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(P)], { stdio: 'ignore', env: { ...process.env, NODE_ENV: 'production', DATA_DIR: dir, SITE_URL: B, TOSS_CLIENT_KEY: '', TOSS_SECRET_KEY: '', KAKAOPAY_SECRET_KEY: '', ALLOW_TEST_PAY: '', ANTHROPIC_API_KEY: '', ADMIN_PASSWORD: 'admin-pass-123', BANK_ACCOUNT: '시험은행 000-111 시험' } });
  const person = () => { const jar = {}; return async (u, d, m = d ? 'POST' : 'GET') => { const r = await fetch(B + u, { method: m, redirect: 'manual', headers: { cookie: Object.entries(jar).map(x => x.join('=')).join('; '), ...(d ? { 'Content-Type': 'application/json' } : {}) }, body: d && JSON.stringify(d) }); for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split(/=(.*)/s); jar[k] = v; } const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* 화면 */ } return { s: r.status, t: t.replaceAll('<!-- -->', ''), j, to: r.headers.get('location') }; }; };
  let d; const has = (r, re) => assert.ok(re.test(r.t), String(re)), no = (r, re) => assert.ok(!re.test(r.t), '없어야 해요 ' + re);
  try {
    for (let i = 0; i < 80; i++) { try { if ((await fetch(B + '/api/health')).ok) break; } catch { /* 아직 */ } await new Promise(r => setTimeout(r, 200)); }
    const adm = person(), a = person(), b = person(), guest = person(), ad = (x, order) => adm('/api/admin', { do: x, order }); await adm('/api/admin', { do: 'login', password: 'admin-pass-123' });
    for (const [g, e] of [[a, 'a'], [b, 'b']]) await g('/api/auth/join', { email: e + '@example.com', name: e === 'a' ? '보리' : '모카', password: 'pass-word-1', agree: true });
    d = new DatabaseSync(path.join(dir, 'jipdeuri.db')); d.exec('PRAGMA busy_timeout=5000'); const row = t => d.prepare('SELECT * FROM gifts WHERE token=?').get(t);
    const v = { plan: 'wide', to: '모카', from: '보리', note: '축하해 <script>x</script>', look: 'sky', payer: '김보리', agree: true }, buy = async (x = {}, g = a) => g('/api/gifts', { ...v, ...x });
    has(await guest('/gift'), /가입하고 선물하기/); has(await guest('/'), /특별한 집들이 선물하기/); has(await a('/gift'), /신청하고 계좌 보기/);
    for (const x of [{ plan: 'big' }, { to: ' ' }, { from: '' }, { payer: '' }, { look: 'constructor' }, { agree: false }]) assert.equal((await buy(x)).s, 400, JSON.stringify(x));
    assert.equal((await buy({}, guest)).s, 401);

    /* 입금 전: 산 사람만 보고, 번호가 없다. 보낸 값은 서버가 정한다 */
    const t1 = (await buy({ amount: 1 })).j.token, g1 = row(t1); assert.equal(g1.amount, 13900); assert.equal(g1.code, null); assert.ok(t1.length >= 20);
    has(await a('/gift/' + t1), /시험은행 000-111/); assert.equal((await guest('/gift/' + t1)).s, 404); assert.equal((await b('/gift/' + t1)).s, 404); assert.equal((await b('/api/gifts?token=' + t1)).j.state, null); assert.equal((await a('/api/gifts?token=' + t1)).j.state, 'pending');
    assert.equal((await b('/api/gifts', { id: g1.id }, 'DELETE')).s, 409); assert.equal((await b('/api/gifts', { ...v, id: g1.id }, 'PATCH')).s, 404); assert.equal((await a('/api/gifts', { id: g1.id, refund: true }, 'DELETE')).s, 409);
    assert.equal((await b('/api/admin', { do: 'gift-paid', order: g1.id })).s, 401); has(await adm('/admin'), /선물하기 입금을 기다리는 신청 1건/);

    /* 확인은 두 번 눌러도 번호 하나 */
    assert.equal((await ad('gift-paid', g1.id)).s, 200); const code = row(t1).code; assert.equal((await ad('gift-paid', g1.id)).s, 200); assert.equal(row(t1).code, code); assert.equal(d.prepare('SELECT count(*) n FROM codes').get().n, 1); assert.equal((await ad('gift-drop', g1.id)).s, 404); assert.equal((await a('/api/gifts', { id: g1.id }, 'DELETE')).s, 409);
    has(await a('/gift/' + t1), /카카오톡이나 문자로 보내기/); has(await a('/my'), /카드 보내기/); has(await adm('/admin'), /아직 안 연 선물 <b>1개, 13,900원/);
    let p = await guest('/gift/' + t1); assert.equal(p.s, 200); has(p, /보리님이 보낸 선물/); has(p, /&lt;script&gt;x/); no(p, /<script>x<\/script>/); no(p, /김보리/); no(p, /a@example\.com/); has(p, new RegExp('/buy\\?code=' + code)); has(p, /noindex/); has(p, /<title>보리님이 모카님에게/);
    assert.equal((await a('/api/gifts', { ...v, id: g1.id, note: '새 한마디' }, 'PATCH')).s, 200); has(await guest('/gift/' + t1), /새 한마디/);
    assert.match((await guest('/buy?code=' + code)).to, /\/join\?next=/);

    /* 친구가 연다 → 방 5개 집, 매출은 이때 한 번. 연 뒤에는 고치거나 환불할 수 없다 */
    no(await adm('/admin'), /모두 <b>13,900원/); const h = (await b('/api/codes', { code, agree: true })).j.house; assert.equal(d.prepare('SELECT rooms_max n FROM houses WHERE id=?').get(h).n, 5); has(await adm('/admin'), /모두 <b>13,900원<\/b> · 1건/); has(await adm('/admin'), /아직 안 연 선물 <b>0개/);
    p = await guest('/gift/' + t1); has(p, /이미 연 선물/); no(p, new RegExp(code)); has(await a('/gift/' + t1), /친구가 선물을 열었어요/);
    assert.equal((await a('/api/codes', { code, agree: true })).s, 409); assert.equal((await a('/api/gifts', { id: g1.id, refund: true }, 'DELETE')).s, 409); assert.equal((await ad('gift-refund', g1.id)).s, 409); assert.equal((await a('/api/gifts', { ...v, id: g1.id }, 'PATCH')).s, 409);
    /* 친구가 그리기 전에 그만두면 선물이 되살아나고, 돈은 산 사람만 돌려받는다 */
    const o = d.prepare('SELECT id FROM orders WHERE house_id=?').get(h).id; assert.equal((await b(`/api/orders/${o}/cancel`, {})).s, 200); has(await guest('/gift/' + t1), /선물 열고 집 짓기/);
    assert.equal((await b('/api/gifts', { id: g1.id, refund: true }, 'DELETE')).s, 404); assert.equal((await a('/api/gifts', { id: g1.id, refund: true }, 'DELETE')).s, 200); assert.equal((await b('/api/codes', { code, agree: true })).s, 410); p = await guest('/gift/' + t1); has(p, /열 수 없는 선물/); no(p, new RegExp(code));
    has(await adm('/admin'), /돌려줄 선물값 1건/); assert.equal((await a('/api/auth/leave', { password: 'pass-word-1' })).s, 409); assert.equal((await ad('gift-paid', g1.id)).s, 409); assert.equal((await ad('gift-refund', g1.id)).s, 200); assert.equal(row(t1).status, 'canceled'); assert.equal((await a('/api/gifts', { id: g1.id, refund: true }, 'DELETE')).s, 200); assert.equal(row(t1).status, 'canceled', '끝난 환불이 다시 열리지 않는다'); no(await adm('/admin'), /돌려줄 선물값/);

    /* 관리자가 연 선물의 주문을 환불하면 선물도 막힌다 */
    const t2 = (await buy({ plan: 'home' })).j.token; await ad('gift-paid', row(t2).id); const h2 = (await b('/api/codes', { code: row(t2).code, agree: true })).j.house; await adm('/api/admin', { do: 'refund', order: d.prepare("SELECT id FROM orders WHERE house_id=? AND status='paid'").get(h2).id, reason: '시험' }); has(await guest('/gift/' + t2), /열 수 없는 선물/);
    /* 기다리는 선물은 다섯 개까지, 입금 전에는 지울 수 있다 */
    const many = []; for (let i = 0; i < 5; i++) many.push((await buy({ plan: 'home' })).j.token); assert.equal((await buy()).s, 409); assert.equal((await a('/api/gifts', { id: row(many[0]).id }, 'DELETE')).s, 200); assert.equal(row(many[0]), undefined); assert.equal((await ad('gift-paid', 'none')).s, 404);
    /* 탈퇴: 기다리던 신청과 카드에 적은 말은 사라지고, 보낸 선물은 친구가 열 수 있다 */
    await ad('gift-paid', row(many[1]).id); const c2 = row(many[1]).code; assert.equal((await a('/api/auth/leave', { password: 'pass-word-1' })).s, 200); assert.equal(row(many[2]), undefined); const left = row(many[1]); assert.equal(left.to_name + left.from_name + left.note, ''); p = await guest('/gift/' + many[1]); has(p, /선물이 도착했어요/); no(p, /보리/); assert.equal((await b('/api/codes', { code: c2, agree: true })).s, 200);
  } finally { d?.close(); const end = new Promise(r => srv.once('exit', r)); srv.kill(); await end; rmSync(dir, { recursive: true, force: true }); }
});
