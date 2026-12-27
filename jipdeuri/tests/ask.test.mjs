/* 문의와 제안: 내 글만 보이고, 답변은 관리자만 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('문의와 제안은 쓴 사람과 관리자만 본다', async () => {
  const P = 4326, B = 'http://localhost:' + P, dir = mkdtempSync(path.join(tmpdir(), 'jip-'));
  const srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(P)], { env: { ...process.env, NODE_ENV: 'production', DATA_DIR: dir, SITE_URL: B, ADMIN_PASSWORD: 'admin-pass-123', CHANNEL_PLUGIN_KEY: ' plug-key-1234 ' }, stdio: 'ignore' });
  const person = () => { const jar = {}; return async (u, m = 'GET', d) => { const r = await fetch(B + u, { method: m, redirect: 'manual', headers: { cookie: Object.entries(jar).map(x => x.join('=')).join('; '), ...(d ? { 'Content-Type': 'application/json' } : {}) }, body: d && JSON.stringify(d) }); for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split('='); jar[k] = v; } const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* 화면 */ } return { s: r.status, t, j, loc: r.headers.get('location') }; }; };
  const join = async n => { const g = person(); assert.equal((await g('/api/auth/join', 'POST', { email: n + '@example.com', name: '모카', password: 'pass-word-1', agree: true })).s, 200); return g; };
  try {
    for (let i = 0; i < 80; i++) { try { if ((await fetch(B + '/api/health')).ok) break; } catch { /* 아직 */ } await new Promise(r => setTimeout(r, 200)); }
    const a = await join('a'), b = await join('b'), adm = person(), guest = person();
    assert.equal((await guest('/ask')).loc, '/login?next=/ask'); assert.equal((await guest('/api/asks', 'POST', { body: '안녕하세요' })).s, 401); assert.equal((await a('/api/asks', 'POST', { body: ' ' })).s, 400);
    const q = (await a('/api/asks', 'POST', { kind: 'q', body: '살구질문 <b>굵게</b>' })).j; assert.equal(q.length, 1); await a('/api/asks', 'POST', { kind: 'idea', body: '살구제안' });
    assert.match((await a('/ask')).t, /살구질문/); assert.doesNotMatch((await a('/ask')).t, /<b>굵게/); assert.doesNotMatch((await b('/ask')).t, /살구/); assert.equal((await b('/api/asks', 'POST', { body: '내 질문' })).j.length, 1);
    const reply = g => g('/api/admin', 'POST', { do: 'answer', id: q[0].id, text: '답이에요' });
    assert.equal((await reply(a)).s, 401); assert.doesNotMatch((await a('/admin')).t, /살구/);
    await adm('/api/admin', 'POST', { do: 'login', password: 'admin-pass-123' }); assert.match((await adm('/admin')).t, /살구질문/); assert.equal((await adm('/api/admin', 'POST', { do: 'answer', id: 'x', text: 'y' })).s, 404); assert.equal((await adm('/api/admin', 'POST', { do: 'answer', id: q[0].id, text: '' })).s, 400); assert.equal((await reply(adm)).s, 200);
    assert.match((await a('/my')).t, /새 답변이 왔어요/); assert.doesNotMatch((await b('/my')).t, /새 답변이 왔어요/); assert.match((await a('/ask')).t, /답이에요/); assert.doesNotMatch((await a('/my')).t, /새 답변이 왔어요/); assert.doesNotMatch((await b('/ask')).t, /답이에요/);
    assert.equal((await a('/api/auth/leave', 'POST', { password: 'pass-word-1' })).s, 200); const t = (await adm('/admin')).t; assert.doesNotMatch(t, /살구제안/); assert.match(t, /살구질문/);
    assert.match((await guest('/')).t, /문의하기/); assert.match((await guest('/')).t, /plug-key-1234/); assert.match((await guest('/privacy')).t, /채널코퍼레이션/); assert.doesNotMatch((await guest('/reset/abcdef')).t, /채팅 문의/, '비밀번호 화면에서는 채팅을 켜지 않는다');
    let last; for (let i = 0; i < 11; i++) last = await b('/api/asks', 'POST', { body: '여러 번' }); assert.equal(last.s, 429);
  } finally { srv.kill(); rmSync(dir, { recursive: true, force: true }); }
});
