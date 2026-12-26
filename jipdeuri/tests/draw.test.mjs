import test from 'node:test';
import assert from 'node:assert/strict';
import { MAX_OPS, parseDraw } from '../src/engine/scene.js';
import { DOORS } from '../src/engine/doors.js';
import { SAMPLE } from '../src/engine/sample.js';

test('견본 집의 모든 획을 읽는다', () => { for (const r of SAMPLE.rooms) { const { ops, bad } = parseDraw(r.scene.draw); assert.equal(bad, 0, r.name); assert.ok(ops.length > 30); } });
test('이상한 줄은 버리고 나머지는 그린다', () => {
  const { ops, bad } = parseDraw('r 0 0 160 86 #FFFFFF\nr 0 0 10\nr 1 1 1 1 red\n<script>\ne 5 5 -1 3 #000000\ng 0 0 9 9 0 #000000\nr NaN 0 1 1 #000000\nr 1e9 0 1 1 #000000\nk 2\np #112233 0 0 5 5 0 5');
  assert.equal(ops.length, 2); assert.equal(bad, 7); assert.equal(ops[1].k, 2);
});
test('획 수에 상한이 있다', () => { assert.equal(parseDraw('r 0 0 1 1 #000000\n'.repeat(5000)).ops.length, MAX_OPS); });
test('빈 글도 괜찮다', () => { assert.deepEqual(parseDraw(null), { ops: [], bad: 0 }); });
test('고를 수 있는 문의 모든 획을 읽는다', () => { for (const d of Object.values(DOORS)) { const { ops, bad } = parseDraw(d.door.scene.draw); assert.equal(bad, 0, d.name); assert.ok(ops.length > 30); } });
