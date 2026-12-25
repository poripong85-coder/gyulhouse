/* 토스 키가 없는 서버: 손님은 결제할 수 없고, 관리자만 돈 없이 지어 볼 수 있어요. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';

test('토스 키가 없으면 관리자만 시험으로 짓는다', async () => {
  const B = 'http://localhost:4320', dir = mkdtempSync(path.join(tmpdir(), 'jip-')), env = { ...process.env, NODE_ENV: 'production', DATA_DIR: dir, SITE_URL: B, TOSS_CLIENT_KEY: '', TOSS_SECRET_KEY: '', ALLOW_TEST_PAY: '', ANTHROPIC_API_KEY: '', ADMIN_PASSWORD: 'admin-pass-123' };
  const srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', '4320'], { env, stdio: 'ignore' }), jar = {};
  const go = async (u, d) => { const r = await fetch(B + u, { method: d ? 'POST' : 'GET', headers: { 'Content-Type': 'application/json', cookie: Object.entries(jar).map(x => x.join('=')).join('; ') }, body: d && JSON.stringify(d) }); for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split(/=(.*)/s); jar[k] = v; } const t = await r.text(); return { s: r.status, t, j: t.startsWith('{') ? JSON.parse(t) : null }; };
  try {
    for (let i = 0; i < 80; i++) { try { if ((await fetch(B + '/api/health')).ok) break; } catch { /* 아직 */ } await new Promise(r => setTimeout(r, 200)); }
    await go('/api/auth/join', { email: 'a@example.com', name: '모카', password: 'pass-word-1', agree: true });
    const buy = { plan: 'small', agree: true };
    assert.equal((await go('/api/orders', buy)).s, 503); assert.match((await go('/buy')).t, /결제 준비 중이에요/);
    assert.equal((await go('/api/admin', { do: 'login', password: 'admin-pass-123' })).s, 200);
    assert.match((await go('/buy')).t, /시험 결제하기/); const o = (await go('/api/orders', buy)).j; assert.equal(o.clientKey, null); const adm = jar.adm; delete jar.adm;
    assert.equal((await go('/api/pay/test', { orderId: o.orderId })).s, 404, '손님은 시험 결제를 못 한다'); jar.adm = adm;
    assert.ok((await go('/api/pay/test', { orderId: o.orderId })).j.house);
  } finally { srv.kill(); rmSync(dir, { recursive: true, force: true }); }
});
