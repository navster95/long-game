import test from 'node:test'
import { S } from '../../testScale.js'
import assert from 'node:assert/strict'
import { climb, heroPos, rankNow, resolve, grade, daysLate, roofX, roofY, RANKS } from './shinobi.js'

test('climb is log-scaled and clamped', () => {
  assert.equal(climb(S(0)), 0); assert.equal(climb(-5), 0); assert.equal(climb(null), 0)
  assert.equal(climb(S(10_000)), 1); assert.equal(climb(S(10_000_000)), 8); assert.equal(climb(S(9e9)), 8)
  assert.ok(Math.abs(climb(Math.sqrt(S(1e4) * S(1e5))) - 1.5) < 1e-9)
  assert.ok(climb(S(340_000)) > 3 && climb(S(340_000)) < 4)
})
test('heroPos starts at the gate, lands on the last roof, rises with money', () => {
  assert.equal(heroPos(S(0)).x, 22)
  assert.equal(Math.round(heroPos(S(10_000_000)).x), roofX(7))
  assert.ok(heroPos(S(340_000)).x > heroPos(S(50_000)).x && heroPos(S(340_000)).y < heroPos(S(50_000)).y)
  assert.ok(roofY(7) < roofY(0))
})
test('rankNow follows reached milestones', () => {
  assert.deepEqual(rankNow([{ reached: false }]).held, null)
  const ms = RANKS.map((_, i) => ({ reached: i < 3 }))
  assert.equal(rankNow(ms).held.name, 'Wind Scout'); assert.equal(rankNow(ms).next.name, 'Shadow Adept')
  assert.equal(rankNow(RANKS.map(() => ({ reached: true }))).next, null)
})
test('resolve words', () => {
  assert.equal(resolve({ status: 'none' }).word, 'AWAITING')
  assert.equal(resolve({ status: 'baseline' }).word, 'STEADY')
  assert.equal(resolve({ status: 'ahead', diff: 50, expected: 100 }).word, 'UNSTOPPABLE')
  assert.equal(resolve({ status: 'ahead', diff: 1, expected: 100 }).word, 'STEADY')
  assert.equal(resolve({ status: 'behind', diff: -5, expected: 100 }).word, 'TESTED')
})
test('grade and daysLate', () => {
  assert.equal(grade({ done: 1, progress: 100 }), 'A'); assert.equal(grade({ done: 0, progress: 80 }), 'B')
  assert.equal(grade({ done: 0, progress: 50 }), 'C'); assert.equal(grade({ done: 0, progress: 30 }), 'D'); assert.equal(grade({ done: 0, progress: 0 }), 'E')
  assert.equal(daysLate('2026-12-10', new Date('2026-12-11T12:00:00')), 1)
  assert.equal(daysLate('2026-12-01', new Date('2026-12-11T12:00:00')), 10)
})
