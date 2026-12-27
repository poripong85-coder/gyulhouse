/* 진짜 서버를 띄우고, 가짜 토스 서버를 세워서 가입부터 집들이까지 돌려 봐요. 먼저 npm run build 가 필요해요. */
import test, { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { mkdtempSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

const PORT = 4310, BASE = `http://localhost:${PORT}`, dir = mkdtempSync(path.join(tmpdir(), 'jip-')), paid = new Map(), calls = [];
let next, toss, down = false, cancelOk = true, jpg;
const photos = () => readdirSync(path.join(dir, 'photos')).length;

before(async () => {
  jpg = await sharp({ create: { width: 640, height: 480, channels: 3, background: '#cc8844' } }).withExif({ IFD0: { Copyright: 'SECRET-PLACE' } }).jpeg().toBuffer();
  toss = createServer(async (q, s) => {
    let t = ''; for await (const c of q) t += c; const b = t ? JSON.parse(t) : {}, send = (n, o) => { s.writeHead(n, { 'Content-Type': 'application/json' }); s.end(JSON.stringify(o)); };
    calls.push({ url: q.url, auth: q.headers.authorization, idem: q.headers['idempotency-key'], b });
    if (q.url === '/v1/payments/confirm') {
      if (b.paymentKey === 'bad') return send(400, { code: 'REJECT', message: '카드사에서 거절했어요.' });
      const p = { paymentKey: b.paymentKey, orderId: b.orderId, status: 'DONE', totalAmount: b.amount, method: '카드' }; paid.set(b.orderId, p);
      return down ? s.destroy() : send(200, p);
    }
    if (q.url.endsWith('/cancel')) { if (!cancelOk) return send(500, { message: 'x' }); const p = [...paid.values()].find(p => q.url.split('/').at(-2) === p.paymentKey); p.status = 'CANCELED'; return send(200, p); }
    const p = paid.get(q.url.split('/').pop()); return p ? send(200, p) : send(404, { message: '없음' });
  }).listen(PORT + 1);
  next = spawn('node_modules/.bin/next', ['start', '-p', PORT], { env: { ...process.env, NODE_ENV: 'production', DATA_DIR: dir, SITE_URL: BASE, TOSS_CLIENT_KEY: 'test_ck_x', TOSS_SECRET_KEY: 'test_sk_x', TOSS_API_BASE: `http://localhost:${PORT + 1}`, ANTHROPIC_API_KEY: '', ADMIN_PASSWORD: 'admin-pass-123', CONTACT_EMAIL: 'help@example.com' }, stdio: 'ignore' });
  for (let i = 0; i < 80; i++) { try { if ((await fetch(BASE)).ok) return; } catch { /* 아직 */ } await new Promise(r => setTimeout(r, 250)); }
  throw new Error('서버가 켜지지 않았어요');
});
after(() => { next?.kill(); toss?.close(); toss?.closeAllConnections(); rmSync(dir, { recursive: true, force: true }); });

let n = 0;
function person() {
  let cookie = '';
  const go = async (url, method = 'GET', data, headers = {}) => {
    const form = data instanceof FormData, r = await fetch(BASE + url, { method, redirect: 'manual', headers: { cookie, ...(data && !form ? { 'Content-Type': 'application/json' } : {}), ...headers }, body: form ? data : data && JSON.stringify(data) });
    const c = r.headers.get('set-cookie'); if (c) cookie = c.split(';')[0]; const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j, loc: r.headers.get('location'), h: r.headers };
  };
  go.join = async () => { const r = await go('/api/auth/join', 'POST', { email: `t${++n}@example.com`, name: '모카', password: 'pass-word-1', agree: true }, { 'x-forwarded-for': '10.0.0.' + n }); assert.equal(r.s, 200); return go; };
  go.order = async (plan = 'home') => { const r = await go('/api/orders', 'POST', { plan, agree: true }); assert.equal(r.s, 200, JSON.stringify(r.j)); return r.j; };
  go.confirm = (o, key, amount = o.amount) => go(`/api/pay/confirm?orderId=${o.orderId}&paymentKey=${key}&amount=${amount}`);
  go.buy = async plan => { const o = await go.order(plan), r = await go.confirm(o, 'key' + o.orderId); assert.match(r.loc, /\/make\//); return { o, id: r.loc.split('/').pop() }; };
  go.old = async () => { const m = person(); await m('/api/admin', 'POST', { do: 'login', password: 'admin-pass-123' }); const c = (await m('/api/admin', 'POST', { do: 'codes', plan: 'small', count: 1, amount: 0, memo: '' })).j.codes[0]; return (await go('/api/codes', 'POST', { code: c, agree: true })).j.house; };
  go.photo = (id, f = jpg) => { const d = new FormData(); d.set('photo', new Blob([f]), 'a.jpg'); d.set('name', '거실'); return go(`/api/houses/${id}/rooms`, 'POST', d); };
  go.draw = async (id, room) => { assert.equal((await go(`/api/rooms/${room}/draw`, 'POST', { mode: 'pixel' })).s, 200); for (let i = 0; i < 60; i++) { const h = (await go('/api/houses/' + id)).j, r = h.rooms.find(x => x.id === room); if (r.status !== 'drawing') return r; await new Promise(z => setTimeout(z, 100)); } throw new Error('그리기가 안 끝나요'); };
  return go;
}

test('가입, 결제, 사진, 그리기, 집들이, 방명록까지 이어진다', async () => {
  const a = await person().join(), { id } = await a.buy();
  assert.equal((await a('/api/orders', 'POST', { plan: 'small', agree: true })).s, 400, '예전 이용권은 새로 못 산다');
  const last = calls.at(-1); assert.equal(last.auth, 'Basic ' + Buffer.from('test_sk_x:').toString('base64')); assert.ok(last.idem);
  assert.equal((await a('/api/houses/' + id, 'PATCH', { status: 'open' })).s, 409, '공간 없이 열 수 없다');
  const room = (await a.photo(id)).j.id;
  const raw = Buffer.from(await (await fetch(BASE + `/api/rooms/${room}/photo`)).arrayBuffer()); assert.ok(!raw.includes('JFIF'), '로그인 없이는 사진을 못 본다');
  const { readFileSync } = await import('node:fs'); assert.ok(!readFileSync(path.join(dir, 'photos', room + '.jpg')).includes('SECRET-PLACE'), '숨은 정보가 지워진다');
  const r = await a.draw(id, room); assert.equal(r.status, 'done'); assert.equal(r.art.scene.type, 'pixels');
  let h = (await a('/api/houses/' + id, 'PATCH', { name: '모카네', owner: '세모와 네모'.repeat(4), sub: '첫 집', door: 'nope', home: 'house', guide: { kind: 'cat', name: '모카', color: 'red' }, ending: '' })).j;
  assert.equal(h.config.door, 'apt'); assert.equal(h.config.owner, '세모와 네모'.repeat(4).slice(0, 12)); assert.equal(h.config.guide.color, '#F2A65A'); assert.equal((await a('/api/houses/' + id, 'PATCH', { name: '모카네', door: 'house', guide: { kind: 'corn' } })).j.config.guide.kind, 'corn', '채소 친구도 고른다'); assert.equal((await a('/api/houses/' + id)).j.config.door, 'house');
  await a('/api/houses/' + id, 'PATCH', { name: '모카네', guide: { kind: 'cat', name: '모카' } });
  await a('/api/rooms/' + room, 'PATCH', { line: '어서 와', hint: '눌러 봐', spots: [{ name: '<b>소파', say: '폭신', fx: '__proto__', r: [-5, 5, 900, 20] }] });
  const guest = person(); assert.equal((await guest('/h/' + h.slug)).s, 404, '열기 전엔 손님이 못 본다'); assert.equal((await a('/h/' + h.slug)).s, 200, '주인은 미리 본다');
  assert.equal((await guest('/api/notes', 'POST', { slug: h.slug, name: '감', body: '안녕' })).s, 404);
  h = (await a('/api/houses/' + id, 'PATCH', { status: 'open' })).j; assert.equal(h.status, 'open');
  assert.equal(h.rooms[0].hasPhoto, false); assert.equal(photos(), 0, '열면 원본 사진이 지워진다');
  assert.deepEqual(h.rooms[0].art.spots[0].r, [0, 5, 160, 20]); assert.equal(h.rooms[0].art.spots[0].fx, 'look');
  const page = await guest('/h/' + h.slug); assert.equal(page.s, 200); assert.match(page.j, /noindex/); assert.ok(!page.j.includes('<b>소파')); assert.ok(!page.j.includes('@example.com'));
  const again = new FormData(); again.set('photo', new Blob([jpg]), 'b.jpg'); assert.equal((await a(`/api/rooms/${room}/photo`, 'POST', again)).s, 200); assert.equal(photos(), 1);
  assert.equal((await a.draw(id, room)).hasPhoto, false); assert.equal(photos(), 0, '연 집을 다시 그려도 사진이 남지 않는다');
  const note = (await guest('/api/notes', 'POST', { slug: h.slug, name: '감', body: '<img src=x>' })).j[0]; assert.equal(note.body, '<img src=x>'); assert.ok(!(await guest('/h/' + h.slug)).j.includes('<img src=x>'));
  assert.equal((await guest('/api/notes', 'DELETE', { id: note.id })).s, 401); assert.equal((await a('/api/notes', 'DELETE', { id: note.id })).s, 200);
  assert.equal((await a(`/api/orders/${calls.find(c => c.b.orderId && paid.get(c.b.orderId)).b.orderId}/cancel`, 'POST')).s, 409, '그린 뒤에는 바로 취소되지 않는다');
});

test('금액을 바꾸거나 거절된 결제로는 집이 생기지 않는다', async () => {
  const a = await person().join(), o = await a.order(), before = calls.length;
  assert.match((await a.confirm(o, 'k1', 100)).loc, /\/pay\/fail/); assert.equal(calls.length, before, '토스에 승인 요청도 보내지 않는다');
  assert.match(decodeURIComponent((await a.confirm(o, 'bad')).loc), /거절/); assert.match((await a('/api/pay/confirm?orderId=none&paymentKey=x&amount=1')).loc, /fail/);
  assert.equal((await a('/api/pay/test', 'POST', { orderId: o.orderId })).s, 404, '실제 결제 서버에서 시험 결제는 닫혀 있다');
  assert.equal((await a('/api/orders', 'POST', { plan: 'home' })).s, 400); assert.equal((await a('/api/orders', 'POST', { plan: 'constructor', agree: true })).s, 400); assert.equal((await a('/api/orders', 'POST', { plan: 'big', agree: true })).s, 400);
});
test('두 번 승인돼도 집은 한 채, 응답이 끊겨도 결제를 확인한다', async () => {
  const a = await person().join(), o = await a.order(), r = await Promise.all([a.confirm(o, 'kk'), a.confirm(o, 'kk')]); assert.equal(r[0].loc, r[1].loc); assert.match(r[0].loc, /make/);
  const o2 = await a.order(); down = true; const x = await a.confirm(o2, 'k3'); down = false; assert.match(x.loc, /make/);
});
test('그리기 전에는 취소되고, 취소에 실패하면 그대로 남는다', async () => {
  const a = await person().join(), { o, id } = await a.buy(); await a.photo(id); const had = photos();
  cancelOk = false; assert.equal((await a(`/api/orders/${o.orderId}/cancel`, 'POST')).s, 502); cancelOk = true; assert.equal((await a('/api/houses/' + id)).s, 200);
  const b = await person().join(); assert.equal((await b(`/api/orders/${o.orderId}/cancel`, 'POST')).s, 404);
  assert.equal((await a(`/api/orders/${o.orderId}/cancel`, 'POST')).s, 200); assert.equal(paid.get(o.orderId).status, 'CANCELED'); assert.equal((await a('/api/houses/' + id)).s, 404); assert.equal(photos(), had - 1);
});
test('남의 집은 볼 수도 고칠 수도 없다', async () => {
  const a = await person().join(), b = await person().join(), { id } = await a.buy(), room = (await a.photo(id)).j.id;
  for (const [u, m, d] of [[`/api/houses/${id}`, 'GET'], [`/api/houses/${id}`, 'PATCH', { status: 'open' }], [`/api/rooms/${room}`, 'PATCH', { name: 'x' }], [`/api/rooms/${room}`, 'DELETE'], [`/api/rooms/${room}/photo`, 'GET'], [`/api/rooms/${room}/draw`, 'POST', { mode: 'pixel' }]]) { assert.equal((await b(u, m, d)).s, 404, m + u); assert.equal((await person()(u, m, d)).s, 401, m + u); }
  assert.equal((await b.photo(id)).s, 404); assert.equal((await b('/make/' + id)).s, 404);
});
test('공간 개수, 사진 형식, 다른 사이트 요청을 막는다', async () => {
  const a = await person().join(), { id } = await a.buy(), had = photos();
  assert.equal((await a.photo(id, Buffer.from('hello'))).s, 415);
  const all = await Promise.all(Array.from({ length: 8 }, () => a.photo(id))); assert.deepEqual(all.map(r => r.s).sort(), [200, 200, 200, 409, 409, 409, 409, 409]); assert.equal(photos(), had + 3);
  assert.equal((await a('/api/houses/' + id, 'PATCH', { status: 'open' }, { origin: 'https://evil.example' })).s, 403);
  assert.equal((await a(`/api/rooms/${all.find(r => r.s === 200).j.id}/draw`, 'POST', { mode: 'ai' })).s, 503, 'AI 키가 없으면 안내한다');
});
test('현관문 사진은 공간 개수에 들지 않고, 문짝 자리를 고칠 수 있다', async () => {
  const a = await person().join(), id = await a.old(), up = () => { const d = new FormData(); d.set('photo', new Blob([jpg]), 'a.jpg'); d.set('kind', 'door'); return a(`/api/houses/${id}/rooms`, 'POST', d); };
  const door = (await up()).j.id; assert.equal((await up()).s, 409); assert.equal((await a(`/api/rooms/${door}/draw`, 'POST', { mode: 'pixel' })).s, 200);
  let h; for (let i = 0; i < 60; i++) { h = (await a('/api/houses/' + id)).j; if (h.door.status !== 'drawing') break; await new Promise(z => setTimeout(z, 100)); }
  assert.equal(h.rooms.length, 0); assert.equal(h.door.art.scene.type, 'pixels'); assert.equal((await a('/api/houses/' + id, 'PATCH', { status: 'open' })).s, 409, '문만으로는 열 수 없다');
  await a('/api/rooms/' + door, 'PATCH', { leaf: [-9, 5, 999, 999], hinge: 'right' }); h = (await a('/api/houses/' + id)).j; assert.deepEqual(h.door.art.leaf, [0, 5, 160, 107]); assert.equal(h.door.art.hinge, 'right');
  for (let i = 0; i < 6; i++) assert.equal((await a.photo(id)).s, 200); assert.equal((await a.photo(id)).s, 409);
});
test('숨긴 공간은 손님에게 보내지 않고, 하나는 꼭 남는다', async () => {
  const a = await person().join(), b = await person().join(), guest = person(), id = await a.old(), one = (await a.photo(id)).j.id, two = (await a.photo(id)).j.id, hide = (r, hidden, who = a) => who('/api/rooms/' + r, 'PATCH', { hidden });
  await a.draw(id, one); await a.draw(id, two); await a('/api/rooms/' + two, 'PATCH', { name: '비밀 다락' });
  assert.equal((await hide(two, true, b)).s, 404); await hide(one, true); await hide(two, true); assert.equal((await a('/api/houses/' + id, 'PATCH', { status: 'open' })).s, 409, '모두 숨기면 열 수 없다');
  await hide(one, false); const h = (await a('/api/houses/' + id, 'PATCH', { status: 'open' })).j; assert.equal(h.status, 'open'); assert.equal(h.rooms.length, 2);
  assert.ok(!(await guest('/h/' + h.slug)).j.includes('비밀 다락')); assert.equal((await hide(one, true)).s, 409, '열린 집은 하나는 보여 준다');
  assert.equal((await hide(two, false)).s, 200); assert.ok((await guest('/h/' + h.slug)).j.includes('비밀 다락')); assert.equal((await hide(one, true)).s, 200);
});
test('관리 화면: 비밀번호로만 들어가고, 그린 집도 전액 환불한다', async () => {
  const a = await person().join(), { o, id } = await a.buy(), room = (await a.photo(id)).j.id; await a.draw(id, room); assert.equal((await a(`/api/orders/${o.orderId}/cancel`, 'POST')).s, 409);
  const m = person(), adm = d => m('/api/admin', 'POST', d);
  assert.equal((await adm({ do: 'refund', order: o.orderId, reason: 'x' })).s, 401); assert.equal((await m('/api/admin/backup')).s, 401); assert.equal((await adm({ do: 'login', password: 'wrong' })).s, 401);
  assert.ok(!(await m('/admin')).j.includes('매출')); assert.equal((await a('/api/admin', 'POST', { do: 'refund', order: o.orderId, reason: 'x' })).s, 401, '회원은 관리자가 아니다');
  assert.equal((await adm({ do: 'login', password: 'admin-pass-123' })).s, 200); assert.match((await m('/admin')).j, /매출/); assert.ok((await m('/admin?q=' + o.orderId)).j.includes(o.orderId)); assert.ok(!(await m('/admin?q=nobody')).j.includes(o.orderId));
  assert.equal((await adm({ do: 'refund', order: o.orderId })).s, 400);
  cancelOk = false; assert.equal((await adm({ do: 'refund', order: o.orderId, reason: '그림 불만족' })).s, 502); cancelOk = true; assert.equal((await a('/api/houses/' + id)).s, 200, '실패하면 집은 그대로');
  const n = photos(); assert.equal((await adm({ do: 'refund', order: o.orderId, reason: '그림 불만족' })).s, 200); assert.equal(calls.at(-1).b.cancelReason, '그림 불만족'); assert.equal((await a('/api/houses/' + id)).s, 404); assert.equal(photos(), n - 1);
  const b = await m('/api/admin/backup'); assert.equal(b.s, 200); assert.ok(b.j.startsWith('SQLite format 3'));
  const link = (await adm({ do: 'reset', order: o.orderId })).j.link, token = link.split('/').pop(), p = person();
  assert.equal((await p('/api/auth/reset', 'POST', { token: 'nope', password: 'brand-new-1' })).s, 410); assert.equal((await p('/api/auth/reset', 'POST', { token, password: 'brand-new-1' })).s, 200); assert.equal((await p('/api/auth/reset', 'POST', { token, password: 'brand-new-2' })).s, 410);
  assert.equal((await a('/api/houses/' + id)).s, 401, '예전 로그인은 끊긴다');
});
test('탈퇴하면 집과 사진, 이메일이 사라지고 결제 기록만 남는다', async () => {
  const a = await person().join(), email = `t${n}@example.com`, { o, id } = await a.buy(); await a.photo(id); const k = photos();
  assert.equal((await a('/api/auth/leave', 'POST', { password: 'no' })).s, 401); assert.equal((await a('/api/auth/leave', 'POST', { password: 'pass-word-1' })).s, 200);
  assert.equal(photos(), k - 1); assert.equal((await a('/api/houses/' + id)).s, 401); assert.equal((await person()('/api/auth/login', 'POST', { email, password: 'pass-word-1' })).s, 401);
  const m = person(); await m('/api/admin', 'POST', { do: 'login', password: 'admin-pass-123' }); const t = (await m('/admin?q=' + o.orderId)).j; assert.ok(t.includes('탈퇴한 회원') && t.includes(o.orderId) && !t.includes(email));
  assert.equal((await person()('/api/auth/join', 'POST', { email, name: '새', password: 'pass-word-1', agree: true }, { 'x-forwarded-for': '10.9.9.9' })).s, 200, '같은 이메일로 다시 가입');
});
test('설치와 서버 점검', async () => {
  const p = person(), m = await p('/manifest.webmanifest'); assert.equal(m.s, 200); for (const i of m.j.icons) assert.equal((await p(i.src)).s, 200); for (const u of ['/sw.js', '/offline.html', '/apple-icon.png', '/api/health']) assert.equal((await p(u)).s, 200, u);
});
test('비밀번호와 돌아갈 주소', async () => {
  const p = person(); assert.equal((await p('/api/auth/join', 'POST', { email: 'q@example.com', name: 'q', password: 'short', agree: true })).s, 400);
  const a = await person().join(), email = `t${n}@example.com`; for (let i = 0; i < 8; i++) assert.equal((await p('/api/auth/login', 'POST', { email, password: 'wrong' })).s, 401);
  assert.equal((await p('/api/auth/login', 'POST', { email, password: 'pass-word-1' })).s, 429, '계속 틀리면 잠시 막는다');
  for (const bad of ['//evil.example', '/\\evil.example', 'https://evil.example']) assert.match((await a('/login?next=' + encodeURIComponent(bad))).loc || '', /\/my$/);
  assert.equal((await a('/my')).s, 200); await a('/api/auth/logout', 'POST'); assert.match((await a('/my')).loc, /login/);
});
