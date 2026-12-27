/* 비밀번호 찾기: 가짜 메일 서버로 링크를 받아 비밀번호를 새로 정해요. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('메일로 받은 링크로 비밀번호를 새로 정한다', async () => {
  const B = 'http://localhost:4340', dir = mkdtempSync(path.join(tmpdir(), 'jip-')), box = []; let broken = false;
  const mail = createServer(async (q, s) => { let x = ''; for await (const c of q) x += c; box.push({ url: q.url, auth: q.headers.authorization, ...JSON.parse(x) }); s.writeHead(broken ? 500 : 200); s.end('{}'); }).listen(4341);
  const srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', '4340'], { stdio: 'ignore', env: { ...process.env, NODE_ENV: 'production', DATA_DIR: dir, SITE_URL: B, RESEND_API_KEY: 're_x', MAIL_FROM: '집들이 <a@example.com>', RESEND_API_BASE: 'http://localhost:4341', CONTACT_EMAIL: 'help@example.com' } });
  const go = async (u, d, ip = '10.2.0.1', cookie = '') => { const r = await fetch(B + u, { method: d ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip, cookie }, body: d && JSON.stringify(d) }); return { s: r.status, t: await r.text(), sid: r.headers.getSetCookie()[0]?.split(';')[0] }; };
  const forgot = (email, ip) => go('/api/auth/forgot', { email }, ip), wait = async n => { for (let i = 0; i < 50 && box.length < n; i++) await new Promise(r => setTimeout(r, 50)); assert.equal(box.length, n); return box.at(-1); };
  const token = m => /\/reset\/([\w-]+)/.exec(m.text)[1], reset = (t, password) => go('/api/auth/reset', { token: t, password });
  try {
    for (let i = 0; i < 80; i++) { try { if ((await fetch(B + '/api/health')).ok) break; } catch { /* 아직 */ } await new Promise(r => setTimeout(r, 200)); }
    const { sid } = await go('/api/auth/join', { email: 'a@example.com', name: '모카', password: 'pass-word-1', agree: true });
    assert.match((await go('/login')).t, /href="\/forgot"/); assert.match((await go('/forgot')).t, /링크 받기/); assert.match((await go('/privacy')).t, /Resend/);
    const no = await forgot('nobody@example.com'), yes = await forgot(' A@Example.com '); assert.equal(no.s, 200); assert.equal(no.t, yes.t, '가입했는지 알 수 없다'); assert.equal((await forgot('메일아님')).s, 400);
    const m = await wait(1); assert.equal(m.url, '/emails'); assert.equal(m.auth, 'Bearer re_x'); assert.deepEqual(m.to, ['a@example.com']); assert.equal(m.reply_to, 'help@example.com'); assert.ok(m.html.includes(token(m)));
    assert.equal((await go('/api/auth/login', { email: 'a@example.com', password: 'pass-word-1' })).s, 200, '링크를 쓰기 전에는 예전 비밀번호 그대로');
    await forgot('a@example.com'); const m2 = await wait(2); assert.equal((await reset(token(m), 'brand-new-1')).s, 410, '새 링크를 받으면 앞 링크는 못 쓴다');
    assert.equal((await go('/reset/' + token(m2))).s, 200, '열어 보기만 해서는 닳지 않는다'); assert.equal((await reset(token(m2), 'short')).s, 400); assert.equal((await reset(token(m2), 'brand-new-1')).s, 200); assert.equal((await reset(token(m2), 'brand-new-2')).s, 410);
    assert.equal((await go('/api/auth/login', { email: 'a@example.com', password: 'pass-word-1' })).s, 401); assert.equal((await go('/api/auth/login', { email: 'a@example.com', password: 'brand-new-1' })).s, 200);
    assert.equal((await go('/api/orders?id=x', undefined, undefined, sid)).s, 401, '다른 기기에서는 로그아웃된다');
    broken = true; assert.equal((await forgot('a@example.com')).s, 200); await wait(3); assert.equal((await forgot('a@example.com', '10.2.0.9')).s, 429, '한 주소로 계속 보내지 않는다');
  } finally { srv.kill(); mail.close(); mail.closeAllConnections(); rmSync(dir, { recursive: true, force: true }); }
});
