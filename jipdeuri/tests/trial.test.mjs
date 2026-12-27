/* 토스 키가 없는 서버: 손님은 결제할 수 없고, 관리자만 돈 없이 지어 볼 수 있어요. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';

test('토스 키가 없으면 관리자만 시험으로 짓는다', async () => {
  const B = 'http://localhost:4320', dir = mkdtempSync(path.join(tmpdir(), 'jip-')), env = { ...process.env, NODE_ENV: 'production', DATA_DIR: dir, SITE_URL: B, TOSS_CLIENT_KEY: '', TOSS_SECRET_KEY: '', ALLOW_TEST_PAY: '', ANTHROPIC_API_KEY: '', BANK_ACCOUNT: '시험은행 123-456 홍길동', ADMIN_PASSWORD: 'admin-pass-123' };
  const srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', '4320'], { env, stdio: 'ignore' }), jar = {};
  const go = async (u, d) => { const r = await fetch(B + u, { method: d ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', cookie: Object.entries(jar).map(x => x.join('=')).join('; ') }, body: d && JSON.stringify(d) }); for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split(/=(.*)/s); jar[k] = v; } const t = await r.text(); return { s: r.status, t, j: t.startsWith('{') ? JSON.parse(t) : null }; };
  try {
    for (let i = 0; i < 80; i++) { try { if ((await fetch(B + '/api/health')).ok) break; } catch { /* 아직 */ } await new Promise(r => setTimeout(r, 200)); }
    await go('/api/auth/join', { email: 'a@example.com', name: '모카', password: 'pass-word-1', agree: true });
    const buy = { plan: 'small', agree: true };
    assert.equal((await go('/api/orders', buy)).s, 503); { const t = (await go('/buy')).t; assert.match(t, /이용권 번호/); assert.doesNotMatch(t, /결제하기/); assert.match(t, /신청하고 계좌 보기/); assert.doesNotMatch(t, /123-456/); }
    assert.equal((await go('/api/admin', { do: 'login', password: 'admin-pass-123' })).s, 200);
    assert.match((await go('/buy')).t, /시험 결제하기/); const o = (await go('/api/orders', buy)).j; assert.equal(o.clientKey, null); const adm = jar.adm; delete jar.adm;
    assert.equal((await go('/api/pay/test', { orderId: o.orderId })).s, 404, '손님은 시험 결제를 못 한다'); jar.adm = adm;
    assert.ok((await go('/api/pay/test', { orderId: o.orderId })).j.house);
    /* 이용권 */
    const make = d => go('/api/admin', { do: 'codes', plan: 'small', count: 1, amount: 19900, memo: '세모', ...d }), use = code => go('/api/codes', { code, agree: true });
    for (const bad of [{ count: 0 }, { count: 51 }, { count: 1.5 }, { amount: -1 }, { amount: '' }, { plan: 'constructor' }]) assert.equal((await make(bad)).s, 400);
    const [c, gift] = (await make({ count: 2 })).j.codes; assert.match(c, /^[2-9A-HJ-NP-Z]{4}(-[2-9A-HJ-NP-Z]{4}){2}$/); assert.match((await go('/admin/codes?q=' + c)).t, /세모/);
    delete jar.adm; assert.equal((await make()).s, 401); assert.doesNotMatch((await go('/admin/codes')).t, /세모/);
    assert.equal((await go('/api/codes', { code: c })).s, 400); assert.equal((await use('AAAA-AAAA-AAAA')).s, 404);
    assert.ok((await go('/buy?code=' + c)).t.includes(c));
    const two = await Promise.all([use(c.toLowerCase().replaceAll('-', ' ')), use(c)]); assert.ok(two[0].j.house); assert.equal(two[0].j.house, two[1].j.house, '두 번 눌러도 한 채');
    const mine = { ...jar }; delete jar.sid; assert.equal((await use(c)).s, 401);
    await go('/api/auth/join', { email: 'b@example.com', name: '귤', password: 'pass-word-1', agree: true }); assert.equal((await use(c)).s, 409, '남이 쓴 이용권');
    const his = { ...jar }; Object.assign(jar, mine, { adm });
    const id = async () => /jip_\w+/.exec((await go('/admin?q=a%40example.com')).t)[0];
    assert.equal((await go('/api/admin', { do: 'void', code: c })).s, 409, '쓴 이용권은 막기 대신 환불');
    assert.equal((await go(`/api/orders/${await id()}/cancel`, {})).s, 200); assert.equal((await go('/api/houses/' + two[0].j.house)).s, 404); assert.match((await go('/my')).t, /이용권 다시 쓰기/);
    Object.assign(jar, his); assert.ok((await use(c)).j.house, '취소하면 되살아난다'); jar.adm = adm;
    const o2 = /jip_\w+/.exec((await go('/admin?q=b%40example.com')).t)[0]; assert.equal((await go('/api/admin', { do: 'refund', order: o2, reason: 'x' })).s, 200); assert.equal((await use(c)).s, 410, '환불하면 막힌다');
    assert.equal((await go('/api/admin', { do: 'void', code: gift })).s, 200); assert.equal((await use(gift)).s, 410);
    /* 연장 */
    delete jar.sid; await go('/api/auth/join', { email: 'c@example.com', name: '세모', password: 'pass-word-1', agree: true });
    const [n1, r1, r2] = [(await make()).j.codes[0], ...(await make({ plan: 'renew', count: 2, amount: 9900 })).j.codes], h = (await use(n1)).j.house, ext = (code, house = h) => go('/api/codes', { code, house }), Y = 365 * 864e5;
    const db = new DatabaseSync(path.join(dir, 'jipdeuri.db')), exp = () => db.prepare('SELECT expires FROM houses WHERE id=?').get(h).expires, near = (a, b) => assert.ok(Math.abs(a - b) < 6e4), slug = db.prepare('SELECT slug FROM houses WHERE id=?').get(h).slug;
    near(exp(), Date.now() + Y); assert.equal((await use(r1)).s, 409, '연장권으로 새 집은 못 짓는다');
    assert.equal((await ext((await make()).j.codes[0])).s, 409, '새 집 이용권으로 연장은 못 한다');
    assert.deepEqual((await Promise.all([ext(r1), ext(r1)])).map(x => x.s), [200, 200]); near(exp(), Date.now() + 2 * Y);
    db.prepare("UPDATE houses SET expires=?, status='open' WHERE id=?").run(Date.now() - 1000, h); const guest = await fetch(B + '/h/' + slug); assert.equal(guest.status, 404, '끝난 집은 손님에게 닫힌다');
    assert.match((await go('/h/' + slug)).t, /기간이 끝나서/); assert.match((await go('/my')).t, /연장하면 다시 열려요/); assert.match((await go('/admin')).t, /연장을 안내할 집/);
    assert.equal((await ext(r2)).s, 200); near(exp(), Date.now() + Y); assert.equal((await fetch(B + '/h/' + slug)).status, 200, '연장하면 다시 열린다');
    const o3 = db.prepare('SELECT order_id o FROM codes WHERE code=?').get(r2).o; assert.equal((await go(`/api/orders/${o3}/cancel`, {})).s, 409); assert.equal((await go('/api/admin', { do: 'refund', order: o3, reason: 'x' })).s, 200); near(exp(), Date.now()); assert.equal((await go('/api/houses/' + h)).s, 200, '연장 환불은 집을 지우지 않는다'); assert.equal((await ext(r2)).s, 410); assert.match((await go('/admin')).t, /1년 연장/);
    const r3 = (await make({ plan: 'renew' })).j.codes[0]; Object.assign(jar, his); assert.equal((await ext(r3)).s, 404, '남의 집은 연장 못 한다'); db.close();
    /* 계좌이체 */
    delete jar.sid; delete jar.adm; await go('/api/auth/join', { email: 'd@example.com', name: '네모', password: 'pass-word-1', agree: true });
    const bank = d => go('/api/orders', { bank: true, plan: 'small', payer: '김네모', agree: true, ...d }), look = id => go('/api/orders?id=' + id);
    assert.equal((await bank({ payer: ' ' })).s, 400); assert.equal((await bank({ agree: false })).s, 400); assert.equal((await bank({ plan: 'renew' })).s, 400);
    const w1 = (await bank()).j.orderId, w2 = (await bank({ plan: 'big' })).j.orderId; assert.match((await go('/buy')).t, /시험은행 123-456/); assert.match((await go('/my')).t, /입금을 기다리고 있어요/); assert.deepEqual((await look(w2)).j, { house: null, waiting: true });
    for (const d of ['bank-paid', 'bank-drop']) assert.equal((await go('/api/admin', { do: d, order: w2 })).s, 401, '손님은 입금 확인을 못 한다');
    const four = { ...jar }; Object.assign(jar, his); await go('/api/orders', { do: 'drop', id: w2 }); assert.equal((await look(w2)).j.house, null); Object.assign(jar, four, { adm }); assert.equal((await look(w2)).j.waiting, true, '남의 신청은 못 지운다');
    assert.match((await go('/admin')).t, /김네모/); assert.equal((await look(w1)).j.waiting, true, '한 사람이 여러 채를 신청할 수 있다'); assert.equal((await go('/api/admin', { do: 'bank-paid', order: w1 })).s, 200);
    { const extra = []; for (let i = 0; i < 4; i++) extra.push((await bank()).j.orderId); assert.equal((await bank()).s, 409, '다섯 건까지만 기다린다'); for (const id of extra) await go('/api/orders', { do: 'drop', id }); assert.equal((await look(w2)).j.waiting, true); }
    { const t = (await go('/buy')).t; assert.match(t, /한 채 더 짓기/); assert.match(t, /시험은행 123-456/); assert.match(t, /신청하고 계좌 보기/); }
    assert.deepEqual((await Promise.all([1, 2].map(() => go('/api/admin', { do: 'bank-paid', order: w2 })))).map(x => x.s), [200, 200]);
    const h1 = (await look(w1)).j.house, h4 = (await look(w2)).j.house; assert.ok(h4); assert.notEqual(h1, h4); assert.equal((await go('/api/houses/' + h1)).j.name, '네모네 집'); assert.equal((await go('/api/houses/' + h4)).j.name, '네모네 집 2'); assert.match((await go('/my')).t.replaceAll('<!-- -->', ''), /모두 2채/); assert.equal((await go('/api/houses/' + h4)).j.roomsMax, 12); assert.equal((await go('/api/admin', { do: 'bank-drop', order: w2 })).s, 404);
    assert.equal((await go(`/api/orders/${w2}/cancel`, {})).s, 200); assert.equal((await go('/api/houses/' + h4)).s, 404); assert.equal((await go('/api/houses/' + h1)).s, 200, '한 채를 취소해도 다른 집은 그대로'); assert.match((await go('/my')).t, /돌려받을 계좌/); assert.equal((await go('/api/admin', { do: 'bank-paid', order: w2 })).s, 404, '취소한 신청은 되살아나지 않는다');
    assert.equal((await go('/api/admin', { do: 'refund', order: w2, reason: 'x' })).s, 200); assert.match((await go('/my')).t, /취소됨/);
    const w3 = (await bank()).j.orderId; await go('/api/orders', { do: 'drop', id: w3 }); assert.equal((await look(w3)).j.waiting, false); Object.assign(jar, his);
    for (let i = 0; i < 12; i++) await use('AAAA-AAAA-AAAA'); assert.equal((await use('AAAA-AAAA-AAAA')).s, 429, '찍어 맞추기를 막는다');
  } finally { srv.kill(); rmSync(dir, { recursive: true, force: true }); }
});
