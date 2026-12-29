/* 손님 흐름: 하루 한 번만 세고, 관리자와 심사용 계정, 시험 결제는 뺀다 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('방문부터 결제까지 센다', async () => {
  const P = 4371, B = 'http://localhost:' + P, dir = mkdtempSync(path.join(tmpdir(), 'jip-'));
  const srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(P)], { env: { ...process.env, NODE_ENV: 'production', DATA_DIR: dir, SITE_URL: B, ADMIN_PASSWORD: 'admin-pass-123', KAKAOPAY_TESTER: 'k@example.com' }, stdio: 'ignore' });
  const person = (ua, addr) => { const jar = {}; return async (u, d) => { const r = await fetch(B + u, { method: d ? 'POST' : 'GET', redirect: 'manual', headers: { 'user-agent': ua, 'x-forwarded-for': addr, cookie: Object.entries(jar).map(x => x.join('=')).join('; '), ...(d ? { 'Content-Type': 'application/json' } : {}) }, body: d && JSON.stringify(d) }); for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); jar[k] = v; } return { s: r.status, t: await r.text() }; }; };
  try {
    for (let i = 0; i < 80; i++) { try { if ((await fetch(B + '/api/health')).ok) break; } catch { /* 아직 */ } await new Promise(r => setTimeout(r, 200)); }
    const a = person('Mozilla Instagram 300', '1.1.1.1'), b = person('Mozilla Safari', '1.1.1.2'), bot = person('Googlebot', '1.1.1.3'), adm = person('Mozilla Chrome', '1.1.1.4'), k = person('Mozilla Chrome', '1.1.1.5');
    const see = (g, at, ref = '') => g('/api/hit', { at, ref });
    await adm('/api/admin', { do: 'login', password: 'admin-pass-123' }); await k('/api/auth/join', { email: 'k@example.com', name: '심사', password: 'pass-word-1', agree: true });
    for (const g of [a, a, b, bot, adm, k]) assert.equal((await see(g, 'home', g === b ? 'search.naver.com' : '')).s, 200);
    await see(a, 'join-taste'); await see(a, 'nope'); await see(person('Mozilla Safari', '1.1.1.6'), 'cyan', 'l.threads.com'); await see(person('Mozilla Barcelona 400', '1.1.1.7'), 'cyan'); assert.equal((await fetch(B + '/api/hit', { method: 'POST', headers: { origin: 'https://evil.example' }, body: '{}' })).status, 403);
    await a('/api/auth/join', { email: 'a@example.com', name: '모카', password: 'pass-word-1', agree: true });
    const d = new DatabaseSync(path.join(dir, 'jipdeuri.db')), uid = e => d.prepare('SELECT id FROM users WHERE email=?').get(e).id, now = Date.now();
    assert.deepEqual(d.prepare('SELECT step,src,n FROM hits ORDER BY step,src').all().map(r => Object.values(r).join()), ['cyan,threads,2', 'home,insta,1', 'home,search,1', 'join-taste,insta,1']);
    const buy = (id, u, m) => d.prepare("INSERT INTO orders(id,user_id,plan,amount,status,method,created,paid_at) VALUES(?,?,'small',19900,'paid',?,?,?)").run(id, u, m, now, now);
    const row = async (t, n) => assert.match((await adm('/admin')).t.replace(/<!-- -->/g, ''), new RegExp(t + '</span><span><b>' + n + '명'));
    buy('o1', uid('a@example.com'), 'kakao-test'); buy('o2', uid('k@example.com'), 'bank'); await row('첫 화면을 봤어요', 2); await row('가입했어요', 1); await row('입금까지 했어요', 0);
    buy('o3', uid('a@example.com'), 'bank'); await row('입금까지 했어요', 1); assert.match((await adm('/admin')).t, /명이 모이면/);
    d.prepare("UPDATE hits SET n=100 WHERE step='home' AND src='insta'").run(); assert.match((await adm('/admin?d=30')).t.replace(/<!-- -->/g, ''), /101명 가운데 100명이 멈췄어요/); d.close();
    assert.doesNotMatch((await a('/admin')).t, /어디까지 왔나요/);
  } finally { srv.kill(); rmSync(dir, { recursive: true, force: true }); }
});
