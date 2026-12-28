/* 공간 추가와 입구 바꾸기, AI 고르기: 가짜 AI와 가짜 카카오페이로 돌려 봐요 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

test('작게 시작하고 더하고 취소한다', async () => {
  const P = 4381, B = 'http://localhost:' + P, dir = mkdtempSync(path.join(tmpdir(), 'jip-')), asks = [], pays = new Map(); let slow = 0, dead = false, tid = 0;
  const art = JSON.stringify({ where: '거실', alt: 'a', line: '안녕', hint: '눌러 봐', tags: [], stand: 80, draw: 'r 0 0 160 120 #FFFFFF\n'.repeat(40), spots: [], leaf: { x: 50, y: 20, w: 50, h: 80 }, hinge: 'left', color: '#112233' });
  const fake = createServer(async (q, s) => {
    let x = ''; for await (const c of q) x += c; const b = JSON.parse(x);
    if (q.url.includes('/online/')) {
      const what = q.url.split('/').pop(), send = (c, o) => { s.writeHead(c, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
      if (what === 'ready') { const t = 'T' + ++tid; pays.set(t, { ...b, back: 0 }); return send(200, { tid: t, next_redirect_pc_url: 'https://k.example/pc', next_redirect_mobile_url: 'https://k.example/m' }); }
      const p = pays.get(b.tid); if (what === 'approve') { if (b.pg_token !== 'good') return send(400, {}); p.ok = true; } if (what === 'cancel') { if (p.back + b.cancel_amount > p.total_amount) return send(400, {}); p.back += b.cancel_amount; if (dead) return s.destroy(); } if (dead) return s.destroy();
      return send(200, { tid: b.tid, partner_order_id: p.partner_order_id, status: p.ok ? 'SUCCESS_PAYMENT' : 'READY', amount: { total: p.total_amount }, cancel_available_amount: { total: p.total_amount - p.back } });
    }
    asks.push({ model: b.model, fallbacks: b.fallbacks, beta: q.headers['anthropic-beta'] || '' }); if (slow) await new Promise(r => setTimeout(r, slow));
    s.writeHead(200, { 'Content-Type': 'text/event-stream' }); const ev = (type, o) => s.write(`event: ${type}\ndata: ${JSON.stringify({ type, ...o })}\n\n`);
    ev('message_start', { message: { id: 'm', type: 'message', role: 'assistant', model: b.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 1000, output_tokens: 1 } } }); ev('content_block_start', { index: 0, content_block: { type: 'text', text: '' } }); ev('content_block_delta', { index: 0, delta: { type: 'text_delta', text: art } }); ev('content_block_stop', { index: 0 }); ev('message_delta', { delta: { stop_reason: 'end_turn', stop_sequence: null }, usage: { output_tokens: 10000 } }); ev('message_stop', {}); s.end();
  }).listen(4382);
  const srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(P)], { stdio: 'ignore', env: { ...process.env, NODE_ENV: 'production', DATA_DIR: dir, SITE_URL: B, TOSS_CLIENT_KEY: '', TOSS_SECRET_KEY: '', ALLOW_TEST_PAY: '', ANTHROPIC_API_KEY: 'x', ANTHROPIC_BASE_URL: 'http://localhost:4382', BANK_ACCOUNT: '시험은행 123-456 홍길동', ADMIN_PASSWORD: 'admin-pass-123', KAKAOPAY_SECRET_KEY: 'k', KAKAOPAY_CID: 'C1', KAKAOPAY_API_BASE: 'http://localhost:4382' } });
  const person = () => { const jar = {}; return async (u, d, m = d ? 'POST' : 'GET') => { const form = d instanceof FormData, r = await fetch(B + u, { method: m, redirect: 'manual', headers: { cookie: Object.entries(jar).map(x => x.join('=')).join('; '), ...(d && !form ? { 'Content-Type': 'application/json' } : {}) }, body: form ? d : d && JSON.stringify(d) }); for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split(/=(.*)/s); jar[k] = v; } const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* 화면 */ } return { s: r.status, t: t.replaceAll('<!-- -->', ''), j, loc: r.headers.get('location') || '' }; }; };
  const jpg = await sharp({ create: { width: 640, height: 480, channels: 3, background: '#cc8844' } }).jpeg().toBuffer(), files = () => readdirSync(path.join(dir, 'photos')).length;
  let d;
  try {
    for (let i = 0; i < 80; i++) { try { if ((await fetch(B + '/api/health')).ok) break; } catch { /* 아직 */ } await new Promise(r => setTimeout(r, 200)); }
    const adm = person(), a = person(), b = person(); await adm('/api/admin', { do: 'login', password: 'admin-pass-123' });
    for (const [g, e] of [[a, 'a'], [b, 'b']]) await g('/api/auth/join', { email: e + '@example.com', name: '모카', password: 'pass-word-1', agree: true });
    const code = async plan => (await adm('/api/admin', { do: 'codes', plan, count: 1, amount: 3900, memo: '' })).j.codes[0], use = async (g, plan) => (await g('/api/codes', { code: await code(plan), agree: true })).j.house;
    const h = await use(a, 'home'), view = async () => (await a('/api/houses/' + h)).j, photo = (g, id, kind = 'room') => { const f = new FormData(); f.set('photo', new Blob([jpg]), 'a.jpg'); f.set('kind', kind); f.set('name', '거실'); return g(`/api/houses/${id}/rooms`, f); };
    const draw = async id => { const r = await a(`/api/rooms/${id}/draw`, { mode: 'ai' }); if (r.s === 200) for (let i = 0; i < 80; i++) { const v = await view(); if (![...v.rooms, v.door].some(x => x?.status === 'drawing')) break; await new Promise(z => setTimeout(z, 80)); } return r.s; };
    const door = k => a('/api/houses/' + h, { name: '모카네', guide: { kind: 'cat' }, door: k, home: 'apt' }, 'PATCH'), add = (x, g = a) => g('/api/adds', { house: h, rooms: 0, payer: '김네모', agree: true, ...x });
    d = new DatabaseSync(path.join(dir, 'jipdeuri.db')); d.exec('PRAGMA busy_timeout=5000');
    /* 방 셋, 다시 그리기는 공간마다 한 번 */
    let v = await view(); assert.equal(v.roomsMax, 3); assert.equal(v.entry, false); const r1 = (await photo(a, h)).j.id; await photo(a, h); await photo(a, h); assert.equal((await photo(a, h)).s, 409);
    assert.deepEqual([await draw(r1), await draw(r1), await draw(r1)], [200, 200, 409]); assert.equal(asks.length, 2); assert.equal(asks[0].model, 'claude-opus-5-6'); assert.equal(asks[0].fallbacks, 'default');
    /* 입구: 열기 전에는 아파트와 주택을 오가고 바깥 모습도 따라온다 */
    assert.equal((await door('house')).j.config.home, 'house'); assert.equal((await door('apt')).j.config.home, 'apt'); assert.equal((await door('wood')).s, 409); assert.equal((await door('photo')).s, 409); assert.equal((await photo(a, h, 'door')).s, 409);
    await door('house'); assert.equal((await a('/api/houses/' + h, { status: 'open' }, 'PATCH')).j.locked, true); assert.equal((await door('apt')).s, 409, '연 뒤에는 정해진다'); assert.equal((await door('house')).s, 200); assert.equal((await view()).config.home, 'house');
    await a('/api/houses/' + h, { status: 'draft' }, 'PATCH'); assert.equal((await door('apt')).s, 409, '닫아도 풀리지 않는다');
    /* 계좌이체로 더하기 */
    for (const [x, s] of [[{ rooms: 0 }, 400], [{ rooms: 1.5 }, 400], [{ rooms: -1, door: true }, 400], [{ rooms: 10 }, 409], [{ rooms: 1, agree: false }, 400], [{ rooms: 1, payer: ' ' }, 400]]) assert.equal((await add(x)).s, s, JSON.stringify(x));
    assert.equal((await add({ rooms: 1 }, b)).s, 404); assert.equal((await add({ rooms: 1 }, person())).s, 401);
    const n1 = (await add({ rooms: 1, door: true })).j.id; assert.ok(n1); assert.equal((await add({ rooms: 1 })).s, 409); assert.equal((await view()).roomsMax, 3); assert.match((await a('/make/' + h)).t, /3,900원/); assert.match((await adm('/admin')).t, /추가 결제 입금을 기다리는 신청 1건/);
    await b('/api/adds', { do: 'drop', id: n1 }); assert.equal((await a('/api/adds?id=' + n1)).j.waiting, true); assert.equal((await a('/api/admin', { do: 'add-paid', order: n1 })).s, 401);
    assert.deepEqual((await Promise.all([1, 2].map(() => adm('/api/admin', { do: 'add-paid', order: n1 })))).map(x => x.s), [200, 200]); v = await view(); assert.equal(v.roomsMax, 4, '두 번 눌러도 한 번만'); assert.equal(v.entry, true); assert.equal(v.locked, false);
    /* 쓰기 전 취소: 입구도 되돌아간다 */
    const cancel = (id, g = a) => g('/api/adds', { do: 'cancel', id }); assert.equal((await door('wood')).j.config.home, 'house'); const f0 = files(); await photo(a, h, 'door'); const r3 = (await photo(a, h)).j.id; assert.equal((await cancel(n1)).s, 409); assert.equal((await cancel(n1, b)).s, 404);
    const main = d.prepare("SELECT id FROM orders WHERE plan='home'").get().id; assert.equal((await adm('/api/admin', { do: 'refund', order: main, reason: 'x' })).s, 409, '더한 것부터 환불');
    await a('/api/rooms/' + r3, undefined, 'DELETE'); assert.equal((await cancel(n1)).s, 200); v = await view(); assert.equal(v.roomsMax, 3); assert.equal(v.entry, false); assert.equal(v.door, null); assert.equal(v.config.door, 'house'); assert.equal(files(), f0);
    assert.equal((await a('/api/auth/leave', { password: 'pass-word-1' })).s, 409); assert.equal((await adm('/api/admin', { do: 'add-refund', order: n1 })).s, 200); assert.equal(d.prepare('SELECT status s FROM adds WHERE id=?').get(n1).s, 'canceled');
    /* 카카오페이로 더하기 */
    const kakao = async x => { assert.equal((await add({ pay: 'kakao', ...x })).s, 200); const p = pays.get('T' + tid); return { p, back: new URL(p.approval_url).pathname }; };
    const k = await kakao({ rooms: 1 }), kid = k.back.split('/').pop(); assert.equal(k.p.total_amount, 2400); assert.match((await a(k.back + '?pg_token=bad')).loc, /to=add/); assert.equal((await view()).roomsMax, 3); assert.match((await a(k.back + '?pg_token=good')).loc, new RegExp('/make/' + h)); await a(k.back + '?pg_token=good'); assert.equal((await view()).roomsMax, 4);
    dead = true; assert.equal((await cancel(kid)).s, 502); assert.equal((await view()).roomsMax, 3); dead = false; assert.equal((await cancel(kid)).s, 200); assert.equal(k.p.back, 2400, '두 번 돌려주지 않는다'); assert.equal((await view()).roomsMax, 3);
    const e = await kakao({ door: true }); assert.match((await a(e.back + '?pg_token=good')).loc, /tab=1/); assert.equal((await add({ door: true })).s, 409); assert.equal((await door('apt')).j.config.home, 'apt'); const dr = (await photo(a, h, 'door')).j.id; assert.equal(await draw(dr), 200); assert.equal((await cancel(e.back.split('/').pop())).s, 409, '그린 문은 바로 취소 못 한다');
    assert.match((await adm('/admin')).t, /공간 추가와 입구: 이번 달 <b>1,500원/);
    /* 방 5개 집도 입구를 정하는 규칙은 같다 */
    const wide = await use(b, 'wide'); v = (await b('/api/houses/' + wide)).j; assert.equal(v.roomsMax, 5); assert.equal(v.entry, false); const wr = (await photo(b, wide)).j.id; await b(`/api/rooms/${wr}/draw`, { mode: 'pixel' }); for (let i = 0; i < 60 && (await b('/api/houses/' + wide)).j.rooms[0].status !== 'done'; i++) await new Promise(z => setTimeout(z, 80)); await b('/api/houses/' + wide, { status: 'open' }, 'PATCH'); assert.equal((await b('/api/houses/' + wide)).j.locked, true);
    /* 예전 이용권은 그대로 */
    const old = await use(b, 'small'); v = (await b('/api/houses/' + old)).j; assert.equal(v.roomsMax, 6); assert.equal(v.entry, true);
    /* AI 비교하고 바꾸기 */
    const form = new FormData(); form.set('photo', new Blob([jpg]), 'a.jpg'); assert.equal((await a('/api/admin/draw', form)).s, 401); const n = asks.length, t = (await adm('/api/admin/draw', form)).j.id; let r; for (let i = 0; i < 60; i++) { r = (await adm('/api/admin/draw?id=' + t)).j; if (Object.values(r).every(x => x.state === 'done')) break; await new Promise(z => setTimeout(z, 100)); }
    assert.deepEqual(Object.values(r).map(x => x.state), ['done', 'done', 'done']); assert.deepEqual(Object.values(r).map(x => Math.round(x.won * 10) / 10), [295.8, 147.9, 7.4]); const light = asks.slice(n).find(x => x.model === 'claude-haiku-5-5'); assert.equal(light.fallbacks, undefined); assert.ok(!light.beta.includes('fallback'));
    assert.equal((await a('/api/admin', { do: 'model', model: 'mid' })).s, 401); assert.equal((await adm('/api/admin', { do: 'model', model: 'constructor' })).s, 400); assert.equal((await adm('/api/admin', { do: 'model', model: 'mid' })).s, 200); await draw(dr); assert.equal(asks.at(-1).model, 'claude-sonnet-5-6'); assert.match((await adm('/admin')).t, /중간 AI/);
  } finally { d?.close(); srv.kill(); fake.closeAllConnections(); fake.close(); rmSync(dir, { recursive: true, force: true }); }
});
