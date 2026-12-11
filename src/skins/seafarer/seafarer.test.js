import test from 'node:test'
import { S } from '../../testScale.js'
import assert from 'node:assert/strict'
import { shipPos, ISLANDS, winds, ring, START, scatter } from './seafarer.js'

test('ship starts in harbour and ends at Horizon\'s End', () => {
  const s = shipPos(S(0)), e = shipPos(S(99_000_000)), last = ISLANDS.at(-1)
  assert.ok(Math.abs(s.x - START.x) < 1e-6 && Math.abs(s.y - START.y) < 1e-6)
  assert.ok(Math.abs(e.x - last.x) < 1e-6 && Math.abs(e.y - last.y) < 1e-6)
})
test('ship sits on an island exactly at each milestone and advances on a log scale', () => {
  for (const i of ISLANDS) { const p = shipPos(i.amount); assert.ok(Math.hypot(p.x - i.x, p.y - i.y) < 1e-6, i.name) }
  const a = shipPos(S(30_000)), b = shipPos(S(340_000)), c = shipPos(S(700_000))
  assert.ok(a.x < b.x && b.x < c.x)
  assert.equal(shipPos(S(340_000)).leg, 3) // between $250K and $500K
})
test('winds words', () => {
  assert.equal(winds({ status: 'none' }).label, 'UNCHARTED')
  assert.equal(winds({ status: 'baseline' }).label, 'STEADY')
  assert.equal(winds({ status: 'ahead', diff: 1, expected: 10 }).label, 'FAIR')
  assert.equal(winds({ status: 'behind', diff: -5, expected: 100 }).label, 'STEADY')
  assert.equal(winds({ status: 'behind', diff: -50, expected: 100 }).label, 'BECALMED')
})
test('bell fires on the third quick ring only', () => {
  let s = { n: 0, t: 0 }
  s = ring(s, 1000); assert.equal(s.fired, false)
  s = ring(s, 1500); assert.equal(s.fired, false)
  s = ring(s, 2000); assert.equal(s.fired, true); assert.equal(s.n, 0)
  s = ring(s, 2100); s = ring(s, 9000); assert.equal(s.n, 1) // slow rings reset
})
test('scatter is deterministic', () => assert.deepEqual(scatter(3, 8), scatter(3, 8)))
