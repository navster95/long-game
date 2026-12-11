import test from 'node:test'
import { S } from '../../testScale.js'
import assert from 'node:assert/strict'
import { climbFrac, pointAt, TRAIL_LEN, oracle, threadFrac, threadMeters, SHRINES, fillPct, trailPath } from './olympus.js'

test('climbFrac is log scaled and clamped', () => {
  assert.equal(climbFrac(S(0)), 0)
  assert.equal(climbFrac(S(500)), 0)
  assert.equal(climbFrac(S(10_000_000)), 1)
  assert.equal(climbFrac(S(99e9)), 1)
  assert.ok(Math.abs(climbFrac(S(100_000)) - 0.5) < 1e-9)
  assert.ok(climbFrac(S(340_000)) > climbFrac(S(250_000)))
})
test('shrines ascend and the last is the summit', () => {
  const f = SHRINES.map((s) => climbFrac(s.amount))
  assert.deepEqual([...f].sort((a, b) => a - b), f)
  assert.equal(f.at(-1), 1)
})
test('pointAt walks the trail from shore to summit', () => {
  assert.deepEqual(pointAt(0), { x: 96, y: 492 })
  const top = pointAt(1)
  assert.ok(Math.abs(top.x - 560) < 0.01 && Math.abs(top.y - 84) < 0.01)
  assert.ok(pointAt(0.5).y < pointAt(0.1).y)
  assert.ok(TRAIL_LEN > 800)
  assert.ok(trailPath(0.5).startsWith('M96'))
})
test('oracle words and glyphs', () => {
  assert.equal(oracle({ status: 'ahead' }).word, 'FAVORED')
  assert.equal(oracle({ status: 'behind' }).word, 'TESTED')
  assert.equal(oracle({ status: 'baseline' }).word, 'BALANCED')
  assert.equal(oracle({ status: 'none' }).word, 'SILENT')
  for (const s of ['ahead', 'behind', 'baseline', 'none']) assert.ok(oracle({ status: s }).glyph)
})
test('thread length', () => {
  assert.equal(threadMeters(5500), 55)
  assert.equal(threadFrac(0, 100), 0)
  assert.equal(threadFrac(300, 100), 0.75)
  assert.equal(threadFrac(300, -5), 1)
})
test('fillPct', () => {
  assert.equal(fillPct({ done: 1, progress: 3 }), 100)
  assert.equal(fillPct({ done: 0, progress: 140 }), 100)
  assert.equal(fillPct({ done: 0, progress: 35 }), 35)
})
