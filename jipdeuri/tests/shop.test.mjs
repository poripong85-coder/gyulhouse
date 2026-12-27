/* 꾸미기 상점: 충전, 구매, 달기, 환불 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import http from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { inSeason, ITEMS, monthNow, SLOTS } from '../src/engine/decor.js';

const one1 = dir => { const d = new DatabaseSync(path.join(dir, 'jipdeuri.db')), id = d.prepare("SELECT id FROM users WHERE email='a@example.com'").get().id; d.close(); return id; };
test('물건 목록이 바르다', () => {
  for (const [k, i] of Object.entries(ITEMS)) { assert.ok(SLOTS[i.slot], k); assert.ok(Number.isInteger(i.price) && i.price >= 100); assert.ok(i.months.every(m => m >= 1 && m <= 12)); }
  assert.equal(monthNow(Date.UTC(2026, 10, 30, 15)), 12, '한국 시각으로 센다'); assert.equal(inSeason(ITEMS.xmasWreath, 12), true); assert.equal(inSeason(ITEMS.xmasWreath, 7), false); assert.equal(inSeason(ITEMS.crown, 7), true);
});

test('충전하고 사고 단다', async () => {
  const B = 'http://localhost:4321', dir = mkdtempSync(path.join(tmpdir(), 'jip-')), env = { ...process.env, NODE_ENV: 'production', DATA_DIR: dir, SITE_URL: B, TOSS_CLIENT_KEY: '', TOSS_SECRET_KEY: '', ALLOW_TEST_PAY: '', ANTHROPIC_API_KEY: '', BANK_ACCOUNT: '시험은행 123-456 홍길동', ADMIN_PASSWORD: 'admin-pass-123' };
  const srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', '4321'], { env, stdio: 'ignore' }), jar = {};
  const go = async (u, d, method = d ? 'POST' : 'GET') => { const r = await fetch(B + u, { method, headers: { 'Content-Type': 'application/json', cookie: Object.entries(jar).map(x => x.join('=')).join('; ') }, body: d && JSON.stringify(d) }); for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split(/=(.*)/s); jar[k] = v; } const t = await r.text(); return { s: r.status, t, j: t.startsWith('{') ? JSON.parse(t) : null }; };
  try {
    for (let i = 0; i < 80; i++) { try { if ((await fetch(B + '/api/health')).ok) break; } catch { /* 아직 */ } await new Promise(r => setTimeout(r, 200)); }
    const shop = d => go('/api/shop', d), adm = d => go('/api/admin', d), join = (e, name) => go('/api/auth/join', { email: e, name, password: 'pass-word-1', agree: true }), bal = async () => (await go('/api/shop')).j.balance;
    assert.equal((await go('/shop')).s, 200, '로그인 없이도 구경한다'); assert.equal((await shop({ do: 'buy', item: 'crown' })).s, 401);
    await join('a@example.com', '세모');
    assert.equal((await shop({ do: 'buy', item: 'crown' })).s, 402); assert.equal((await shop({ do: 'test', amount: 5000 })).s, 404, '손님은 시험 충전을 못 한다');
    for (const bad of [{ amount: 1 }, { amount: -3000 }, { amount: 5000, agree: false }, { amount: 5000, payer: ' ' }]) assert.equal((await shop({ do: 'charge', payer: '김세모', agree: true, ...bad })).s, 400);
    const c0 = (await shop({ do: 'charge', amount: 3000, payer: '김세모', agree: true })).j.id, c = (await shop({ do: 'charge', amount: 5000, payer: '김세모', agree: true })).j.id;
    assert.match((await go('/shop')).t, /123-456/); assert.equal(await bal(), 0, '입금 전에는 0원'); assert.equal((await adm({ do: 'charge-paid', order: c })).s, 401, '손님은 확인을 못 한다');
    const a = { ...jar }; delete jar.sid; await join('b@example.com', '네모'); const b = { ...jar }; await shop({ do: 'drop', id: c }); assert.equal((await go('/api/shop?id=' + c)).j.status, null, '남의 신청은 안 보인다');
    await adm({ do: 'login', password: 'admin-pass-123' }); assert.match((await go('/admin')).t, /충전을 기다리는 신청/);
    assert.equal((await adm({ do: 'charge-paid', order: c0 })).s, 404, '다시 신청하면 앞 신청은 사라진다');
    assert.deepEqual((await Promise.all([1, 2].map(() => adm({ do: 'charge-paid', order: c })))).map(x => x.s), [200, 200]);
    assert.equal((await adm({ do: 'charge-drop', order: c })).s, 404);
    const badmin = jar.adm; delete jar.adm; Object.assign(jar, a); assert.equal(await bal(), 5000, '두 번 눌러도 한 번만 충전된다'); assert.equal((await go('/api/shop?id=' + c)).j.status, 'paid');
    /* 사기와 환불 */
    await Promise.all([1, 2, 3].map(() => shop({ do: 'buy', item: 'crown' }))); assert.equal(await bal(), 4700, '여러 번 눌러도 한 번만 산다');
    assert.match((await go('/shop')).t, /산 물건/); assert.equal((await shop({ do: 'return', item: 'crown' })).j.balance, 5000); assert.equal((await shop({ do: 'return', item: 'crown' })).s, 404, '두 번 환불할 수 없다'); await shop({ do: 'buy', item: 'crown' }); assert.equal((await adm({ do: 'goods-refund', user: 'x', item: 'crown' })).s, 401);
    { const me = one1(dir), back = () => adm({ do: 'goods-refund', user: me, item: 'crown' }); jar.adm = badmin; assert.match((await go('/admin')).t, /아직 안 달았어요/); assert.equal((await back()).s, 200); assert.equal((await back()).s, 404, '두 번 돌려줄 수 없다'); delete jar.adm; assert.equal(await bal(), 5000); }
    const off = Object.keys(ITEMS).find(k => !inSeason(ITEMS[k], monthNow())); assert.equal((await shop({ do: 'buy', item: off })).s, 409, '철이 지난 물건은 안 판다'); assert.equal((await shop({ do: 'buy', item: 'constructor' })).s, 404);
    await shop({ do: 'buy', item: 'crown' }); await shop({ do: 'buy', item: 'flags' }); assert.equal(await bal(), 4400);
    /* 동시에 사도 충전금보다 많이 쓸 수 없다: 100원만 남기고 100원짜리 둘 */
    const db = new DatabaseSync(path.join(dir, 'jipdeuri.db')), uid = db.prepare("SELECT id FROM users WHERE email='a@example.com'").get().id; db.prepare("INSERT INTO wallet VALUES('x',?,-4300,'t','',0)").run(uid);
    assert.deepEqual((await Promise.all(['cone', 'bowtie'].map(item => shop({ do: 'buy', item })))).map(x => x.s).sort(), [200, 402]); assert.equal(await bal(), 0);
    /* 달기 */
    jar.adm = badmin; const code = (await adm({ do: 'codes', plan: 'small', count: 1, amount: 0, memo: '' })).j.codes[0]; delete jar.adm;
    const h = (await go('/api/codes', { code, agree: true })).j.house, put = wear => go('/api/houses/' + h, { name: '세모네', guide: { kind: 'gyul' }, door: 'wood', ...(wear && { wear }) }, 'PATCH');
    assert.equal((await put({ neck: 'scarf' })).s, 409, '안 산 물건은 못 단다'); assert.equal((await put({ neck: 'crown' })).s, 400, '자리가 다르다'); assert.equal((await put({ hat: '__proto__' })).s, 400);
    assert.deepEqual((await put({ hat: 'crown', top: 'flags' })).j.config.wear, { top: 'flags', hat: 'crown' }); assert.deepEqual((await put()).j.config.wear, { top: 'flags', hat: 'crown' }, '안 보내면 그대로');
    await put({}); assert.equal((await shop({ do: 'return', item: 'crown' })).s, 409, '단 적이 있으면 환불하지 않는다'); assert.match((await go('/make/' + h + '?tab=1')).t, /장식과 옷/);
    /* 이제 없는 친구를 골랐던 집 */
    db.prepare("UPDATE houses SET config=json_set(config,'$.guide.kind','avocado','$.guide.name','아보카도') WHERE id=?").run(h); assert.deepEqual((await go('/api/houses/' + h)).j.config.guide, { kind: 'gyul', name: '귤', color: '#F98A1C' });
    /* 남은 돈 환불과 탈퇴 */
    const c2 = (await shop({ do: 'charge', amount: 3000, payer: '김세모', agree: true })).j.id; jar.adm = badmin; await adm({ do: 'charge-paid', order: c2 });
    assert.equal((await go('/api/auth/leave', { password: 'pass-word-1' })).s, 409, '돈이 남으면 알려 준다');
    assert.match((await go('/admin')).t, /충전금이 남은 고객/); assert.equal((await adm({ do: 'wallet-refund', user: uid, amount: 2999 })).s, 409); assert.equal((await adm({ do: 'wallet-refund', user: uid, amount: 3000 })).s, 200); assert.equal(await bal(), 0); assert.equal((await adm({ do: 'wallet-refund', user: uid, amount: 0 })).s, 409);
    assert.equal((await go('/api/auth/leave', { password: 'pass-word-1' })).s, 200);
    /* 관리자 시험 충전 */
    Object.assign(jar, b, { adm: badmin }); assert.equal((await shop({ do: 'test', amount: 5000 })).j.balance, 5000); assert.doesNotMatch((await go('/admin')).t, /충전금이 남은 고객/);
    assert.equal((await go('/api/auth/leave', { password: 'pass-word-1', giveUp: true })).s, 200); db.close();
  } finally { srv.kill(); rmSync(dir, { recursive: true, force: true }); }
});

test('처음 받은 주소로 오면 내 주소로 보낸다', async () => {
  const dir = mkdtempSync(path.join(tmpdir(), 'jip-')), P = 4323, srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(P)], { env: { ...process.env, NODE_ENV: 'production', DATA_DIR: dir, SITE_URL: 'https://home.gyulhouse.com' }, stdio: 'ignore' });
  const ask = (host, u) => new Promise((ok, no) => http.get({ port: P, path: u, headers: { host, 'x-forwarded-host': host, 'x-forwarded-proto': 'https' } }, r => { r.resume(); ok([r.statusCode, r.headers.location]); }).on('error', no));
  try {
    for (let i = 0; i < 80; i++) { try { if ((await fetch(`http://localhost:${P}/api/health`)).ok) break; } catch { /* 아직 */ } await new Promise(r => setTimeout(r, 200)); }
    assert.deepEqual(await ask('jipdeuri.onrender.com', '/h/abc?x=1'), [307, 'https://home.gyulhouse.com/h/abc?x=1']); assert.deepEqual(await ask('jipdeuri.onrender.com', '/'), [307, 'https://home.gyulhouse.com/']);
    for (const u of ['/api/health', '/sw.js']) assert.equal((await ask('jipdeuri.onrender.com', u))[0], 200, u);
    assert.equal((await ask('home.gyulhouse.com', '/'))[0], 200, '새 주소에서는 맴돌지 않는다'); assert.deepEqual((await ask('home.gyulhouse.com', '/my')), [307, '/login?next=/my']);
  } finally { srv.kill(); rmSync(dir, { recursive: true, force: true }); }
});
