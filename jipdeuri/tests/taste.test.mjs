/* 무료 맛보기: 열고 닫기, 한 번만, 공간 하나, 7일, 이용권으로 이어 짓기와 되돌리기 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import sharp from 'sharp';

test('맛보기로 짓고 이용권으로 이어 짓는다', async () => {
  const P = 4324, B = 'http://localhost:' + P, dir = mkdtempSync(path.join(tmpdir(), 'jip-')), DAY = 864e5;
  const srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(P)], { env: { ...process.env, NODE_ENV: 'production', DATA_DIR: dir, SITE_URL: B, TOSS_CLIENT_KEY: '', TOSS_SECRET_KEY: '', ALLOW_TEST_PAY: '', ANTHROPIC_API_KEY: 'x', ANTHROPIC_BASE_URL: 'http://localhost:9', BANK_ACCOUNT: '', ADMIN_PASSWORD: 'admin-pass-123' }, stdio: 'ignore' });
  const jpg = await sharp({ create: { width: 640, height: 480, channels: 3, background: '#cc8844' } }).jpeg().toBuffer();
  const person = () => { const jar = {}; return async (u, m = 'GET', d) => { const form = d instanceof FormData, r = await fetch(B + u, { method: m, redirect: 'manual', headers: { cookie: Object.entries(jar).map(x => x.join('=')).join('; '), ...(d && !form ? { 'Content-Type': 'application/json' } : {}) }, body: form ? d : d && JSON.stringify(d) }); for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); jar[k] = v; } const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* 화면 */ } return { s: r.status, t, j, loc: r.headers.get('location') }; }; };
  const join = async n => { const g = person(); assert.equal((await g('/api/auth/join', 'POST', { email: n + '@example.com', name: '모카', password: 'pass-word-1', agree: true })).s, 200); return g; };
  const photo = (g, h, kind = 'room') => { const f = new FormData(); f.set('photo', new Blob([jpg]), 'a.jpg'); f.set('name', '거실'); f.set('kind', kind); return g(`/api/houses/${h}/rooms`, 'POST', f); };
  const wait = async (g, h, id) => { for (let i = 0; i < 80; i++) { const r = (await g('/api/houses/' + h)).j.rooms.find(x => x.id === id); if (r.status !== 'drawing') return r; await new Promise(z => setTimeout(z, 100)); } throw new Error('안 끝남'); };
  let d;
  try {
    for (let i = 0; i < 80; i++) { try { if ((await fetch(B + '/api/health')).ok) break; } catch { /* 아직 */ } await new Promise(r => setTimeout(r, 200)); }
    const adm = person(), a = await join('a'), start = g => g('/api/taste', 'POST', { agree: true }), set = (on, max) => adm('/api/admin', 'POST', { do: 'taste', on, max });
    /* 처음에는 닫혀 있고, 관리자만 연다 */
    assert.equal((await start(a)).s, 409); assert.doesNotMatch((await a('/')).t, /무료로 맛보기/); assert.match((await a('/taste')).t, /쉬고 있어요/); assert.equal((await set(true, 1)).s, 401);
    await adm('/api/admin', 'POST', { do: 'login', password: 'admin-pass-123' }); for (const bad of [-1, 1.5, '', 10001]) assert.equal((await set(true, bad)).s, 400); assert.equal((await set(true, 1)).s, 200);
    assert.match((await a('/')).t, /무료로 맛보기/); assert.equal((await person()('/taste')).loc, '/join?next=/taste'); assert.equal((await person()('/api/taste', 'POST', { agree: true })).s, 401);
    /* 두 번 눌러도 한 채, 인원이 차면 닫힌다 */
    const [x, y] = await Promise.all([start(a), start(a)]), h = x.j.house; assert.ok(h); assert.equal(y.j.house, h); const b = await join('b'); assert.equal((await start(b)).s, 409); assert.match((await b('/taste')).t, /쉬고 있어요/); assert.equal((await a('/taste')).loc, '/make/' + h);
    /* 공간 하나, 문 사진과 방명록 없음 */
    const r1 = (await photo(a, h)).j.id; assert.equal((await photo(a, h)).s, 409); assert.equal((await photo(a, h, 'door')).s, 409);
    assert.equal((await a(`/api/rooms/${r1}/draw`, 'POST', { mode: 'pixel' })).s, 200); assert.equal((await wait(a, h, r1)).status, 'done');
    d = new DatabaseSync(path.join(dir, 'jipdeuri.db')); d.exec('PRAGMA busy_timeout=5000');
    d.prepare('UPDATE rooms SET draws=1, attempts=1 WHERE id=?').run(r1); { const r = await a(`/api/rooms/${r1}/draw`, 'POST', { mode: 'ai' }); assert.equal(r.s, 409); assert.match(r.j.error, /맛보기/); }
    /* 연 날부터 7일, 닫았다 열어도 늘지 않는다 */
    const open = s => a('/api/houses/' + h, 'PATCH', { status: s }), v = (await open('open')).j; assert.ok(v.taste); assert.ok(Math.abs(v.expires - Date.now() - 7 * DAY) < 6e4); await open('draft'); await new Promise(z => setTimeout(z, 20)); assert.equal((await open('open')).j.expires, v.expires);
    { const g = person(), t = (await g('/h/' + v.slug)).t; assert.match(t, /나도 만들어 보기/); assert.doesNotMatch(t, /방명록에 한마디/); assert.equal((await g('/api/notes', 'POST', { slug: v.slug, name: '손님', body: '안녕' })).s, 409); }
    { const t = (await a('/my')).t; assert.match(t, /무료 맛보기/); assert.match(t, /이어서 짓기/); assert.doesNotMatch(t, /연장 이용권 번호/); }
    const tasteOrder = d.prepare("SELECT id FROM orders WHERE plan='taste'").get().id; assert.equal((await a(`/api/orders/${tasteOrder}/cancel`, 'POST')).s, 404);
    { const t = (await adm('/admin')).t; assert.match(t, /자리가 다 찼어요/); assert.ok(!t.includes(tasteOrder), '주문 목록에는 나오지 않는다'); }
    /* 연장 이용권으로는 못 늘린다 */
    const code = async plan => (await adm('/api/admin', 'POST', { do: 'codes', plan, count: 1, amount: 0, memo: '' })).j.codes[0], use = (g, c) => g('/api/codes', 'POST', { code: c, agree: true });
    { const c = await code('renew'); assert.equal((await a('/api/codes', 'POST', { code: c, house: h })).s, 409); assert.equal(d.prepare('SELECT order_id FROM codes WHERE code=?').get(c).order_id, null); }
    /* 이어 짓기: 같은 집, 그림은 그대로 */
    const c = await code('small'); assert.equal((await use(a, c)).j.house, h); let q = (await a('/api/houses/' + h)).j; assert.equal(q.taste, false); assert.equal(q.roomsMax, 6); assert.equal(q.rooms[0].id, r1); assert.ok(q.rooms[0].art); assert.equal(q.slug, v.slug); assert.ok(q.expires > Date.now() + 364 * DAY);
    assert.equal((await person()('/api/notes', 'POST', { slug: v.slug, name: '손님', body: '안녕' })).s, 200); assert.match((await a('/my')).t, /집 짓기 취소/); assert.equal((await start(a)).s, 409, '다시 맛보기는 못 한다');
    /* 새로 그리기 전에 취소하면 맛보기로 돌아가고 이용권도 살아난다 */
    const paid = () => d.prepare("SELECT id FROM orders WHERE plan='small' AND status='paid'").get().id, r2 = (await photo(a, h)).j.id; assert.ok(r2); assert.ok((await photo(a, h, 'door')).j.id);
    assert.equal((await a(`/api/orders/${paid()}/cancel`, 'POST')).s, 200); q = (await a('/api/houses/' + h)).j; assert.ok(q.taste); assert.equal(q.roomsMax, 1); assert.deepEqual(q.rooms.map(r => r.id), [r1]); assert.equal(q.door, null); assert.equal(q.expires, v.expires, '7일이 새로 시작하지 않는다'); assert.match((await a('/my')).t, /이용권 다시 쓰기/);
    /* 이어 지은 뒤 새로 그리면 고객은 취소 못 하고, 관리자 환불은 맛보기로 되돌린다 */
    assert.equal((await use(a, c)).j.house, h); const r3 = (await photo(a, h)).j.id; await a(`/api/rooms/${r3}/draw`, 'POST', { mode: 'pixel' }); await wait(a, h, r3);
    assert.equal((await a(`/api/orders/${paid()}/cancel`, 'POST')).s, 409); assert.equal((await adm('/api/admin', 'POST', { do: 'refund', order: paid(), reason: 'x' })).s, 200); q = (await a('/api/houses/' + h)).j; assert.ok(q.taste); assert.deepEqual(q.rooms.map(r => r.id), [r1]); assert.equal((await use(a, c)).s, 410);
    /* 기간이 끝나면 손님은 못 들어온다. 맛보기 없이 산 집은 그대로 */
    d.prepare('UPDATE houses SET expires=? WHERE id=?').run(Date.now() - 1, h); assert.equal((await person()('/h/' + v.slug)).s, 404); assert.match((await a('/h/' + v.slug)).t, /1년 이용권으로 이어서 지으면/); assert.match((await a('/my')).t, /맛보기 기간이 끝나서/);
    const hb = (await use(b, await code('big'))).j.house; assert.notEqual(hb, h); await set(true, 100); assert.equal((await start(b)).s, 409, '이미 산 사람'); assert.equal((await a('/api/auth/leave', 'POST', { password: 'pass-word-1' })).s, 200); assert.equal((await adm('/admin')).s, 200);
  } finally { d?.close(); srv.kill(); rmSync(dir, { recursive: true, force: true }); }
});
