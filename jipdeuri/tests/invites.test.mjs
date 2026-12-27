/* 집들이 초대장: 만들고, 하나만 띄우고, 날짜가 지나면 내려간다 */
import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { DatabaseSync } from 'node:sqlite';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { inviteText, isOver, today, whenText } from '../src/lib/invite.ts';

test('날짜를 읽기 쉽게 적는다', () => {
  assert.equal(whenText({ day: '2027-01-10', time: '18:30' }), '1월 10일 일요일 오후 6시 30분'); assert.equal(whenText({ day: '2027-01-10', time: '00:00' }), '1월 10일 일요일 오전 12시'); assert.equal(whenText({ day: '2027-01-10', time: '' }), '1월 10일 일요일'); assert.equal(whenText({ day: '', time: '' }), '');
  const t = Date.parse('2027-01-10T14:59:00Z'); assert.equal(today(t), '2027-01-10'); assert.equal(today(t + 6e4), '2027-01-11'); assert.equal(isOver({ day: '2027-01-10' }, t), false); assert.equal(isOver({ day: '2027-01-10' }, t + 6e4), true); assert.equal(isOver({ day: '' }), false);
  assert.equal(inviteText({ title: '놀러 와', day: '', time: '', place: '', note: '' }, 'L'), '놀러 와\n\n\n먼저 온라인 집에 놀러 와\nL');
});

test('초대장을 만들고 띄우고 내린다', async () => {
  const P = 4385, B = 'http://localhost:' + P, dir = mkdtempSync(path.join(tmpdir(), 'jip-'));
  const srv = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'start', '-p', String(P)], { stdio: 'ignore', env: { ...process.env, NODE_ENV: 'production', DATA_DIR: dir, SITE_URL: B, TOSS_CLIENT_KEY: '', TOSS_SECRET_KEY: '', KAKAOPAY_SECRET_KEY: '', ALLOW_TEST_PAY: '', ANTHROPIC_API_KEY: '', ADMIN_PASSWORD: 'admin-pass-123' } });
  const person = () => { const jar = {}; return async (u, d, m = d ? 'POST' : 'GET') => { const form = d instanceof FormData, r = await fetch(B + u, { method: m, redirect: 'manual', headers: { cookie: Object.entries(jar).map(x => x.join('=')).join('; '), ...(d && !form ? { 'Content-Type': 'application/json' } : {}) }, body: form ? d : d && JSON.stringify(d) }); for (const c of r.headers.getSetCookie()) { const [k, v] = c.split(';')[0].split(/=(.*)/s); jar[k] = v; } const t = await r.text(); let j = {}; try { j = JSON.parse(t); } catch { /* 화면 */ } return { s: r.status, t: t.replaceAll('<!-- -->', ''), j }; }; };
  let d;
  try {
    for (let i = 0; i < 80; i++) { try { if ((await fetch(B + '/api/health')).ok) break; } catch { /* 아직 */ } await new Promise(r => setTimeout(r, 200)); }
    const adm = person(), a = person(), b = person(), guest = person(); await adm('/api/admin', { do: 'login', password: 'admin-pass-123' });
    for (const [g, e] of [[a, 'a'], [b, 'b']]) await g('/api/auth/join', { email: e + '@example.com', name: '모카', password: 'pass-word-1', agree: true });
    const code = (await adm('/api/admin', { do: 'codes', plan: 'home', count: 1, amount: 9900, memo: '' })).j.codes[0], h = (await a('/api/codes', { code, agree: true })).j.house, day = today(Date.now() + 3 * 864e5);
    const v = { house: h, title: '첫 집들이에 초대해', day, time: '18:30', place: '합정역 근처', note: '편한 옷 입고 와', look: 'peel' }, make = (x = {}, g = a) => g('/api/invites', { ...v, ...x });
    const f = new FormData(); f.set('photo', new Blob([await sharp({ create: { width: 640, height: 480, channels: 3, background: '#cc8844' } }).jpeg().toBuffer()]), 'a.jpg'); f.set('kind', 'room'); f.set('name', '거실'); const rm = (await a(`/api/houses/${h}/rooms`, f)).j.id; await a(`/api/rooms/${rm}/draw`, { mode: 'pixel' });
    for (let i = 0; i < 60 && (await a('/api/houses/' + h)).j.rooms[0].status !== 'done'; i++) await new Promise(r => setTimeout(r, 80));
    /* 잘못 적은 것과 남의 집 */
    for (const x of [{ title: ' ' }, { day: '2027-02-30' }, { day: '2020-01-01' }, { day: 'x' }, { time: '25:00' }, { look: 'constructor' }]) assert.equal((await make(x)).s, 400, JSON.stringify(x));
    assert.equal((await make({}, guest)).s, 401); assert.equal((await make({}, b)).s, 404);
    /* 저장만 하면 안 보이고, 띄우면 보인다 */
    const one = (await make()).j; assert.equal(one.length, 1); assert.equal(one[0].shown, false); await a('/api/houses/' + h, { status: 'open' }, 'PATCH'); const slug = (await a('/api/houses/' + h)).j.slug, look = async () => (await guest('/h/' + slug)).t;
    assert.doesNotMatch(await look(), /첫 집들이에 초대해/); assert.equal((await b('/api/invites', { id: one[0].id, shown: true }, 'PATCH')).s, 404); assert.equal((await a('/api/invites', { id: one[0].id, shown: true }, 'PATCH')).j[0].shown, true);
    let t = await look(); assert.match(t, /첫 집들이에 초대해/); assert.match(t, /합정역 근처/); assert.match(t, /오후 6시 30분/); assert.match(t, /<title>첫 집들이에 초대해/); assert.doesNotMatch(t, /<meta[^>]*합정역/, '장소는 링크 미리보기에 안 나온다');
    /* 한 번에 하나만 */
    const two = (await make({ title: '둘째 초대', show: true })).j; assert.deepEqual(two.filter(x => x.shown).map(x => x.title), ['둘째 초대']); t = await look(); assert.match(t, /둘째 초대/); assert.doesNotMatch(t, /첫 집들이에 초대해/);
    /* 고치면 띄운 채로 바뀐다, 꺾쇠는 글자로 */
    const id2 = two.find(x => x.shown).id; await make({ id: id2, title: '<b>고친</b> 초대' }); t = await look(); assert.match(t, /&lt;b&gt;고친/); assert.doesNotMatch(t, /<b>고친/); assert.equal((await make({ id: id2 }, b)).s, 404);
    /* 닫힌 집에서는 안 보이고, 날짜가 지나면 내려간다 */
    await a('/api/houses/' + h, { status: 'draft' }, 'PATCH'); assert.doesNotMatch(await look(), /고친/); await a('/api/houses/' + h, { status: 'open' }, 'PATCH');
    d = new DatabaseSync(path.join(dir, 'jipdeuri.db')); d.exec('PRAGMA busy_timeout=5000'); d.prepare("UPDATE invites SET day='2020-01-01' WHERE id=?").run(id2); assert.doesNotMatch(await look(), /고친/); assert.equal((await a('/api/invites', { id: id2, shown: true }, 'PATCH')).s, 409);
    /* 30장까지, 지우기 */
    for (let i = 0; i < 28; i++) assert.equal((await make()).s, 200); assert.equal((await make()).s, 409); assert.equal((await b('/api/invites', { id: id2 }, 'DELETE')).s, 404); assert.equal((await a('/api/invites', { id: id2 }, 'DELETE')).j.length, 29);
    /* 맛보기 집은 만들 수 없다 */
    await adm('/api/admin', { do: 'taste', on: true, max: 10 }); const taste = (await b('/api/taste', { agree: true })).j.house; assert.ok(taste); assert.equal((await make({ house: taste }, b)).s, 409); assert.match((await b('/make/' + taste + '?tab=3')).t, /1년 이용권으로 지은 집에서/);
    /* 집을 지우면 초대장도 사라진다 */
    assert.equal((await a('/api/auth/leave', { password: 'pass-word-1' })).s, 200); assert.equal(d.prepare('SELECT count(*) n FROM invites').get().n, 0);
  } finally { d?.close(); srv.kill(); rmSync(dir, { recursive: true, force: true }); }
});
