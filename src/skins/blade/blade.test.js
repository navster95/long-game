import test from 'node:test'
import { S } from '../../testScale.js'
import assert from 'node:assert/strict'
import { climb, rankIndex, rankName, pointAt, samplePath, WAYPOINTS, RANKS, daysLate } from './blade.js'

test('climb is log-scaled between ranks and clamped', () => {
  assert.equal(climb(S(0)), 0)
  assert.equal(climb(null), 0)
  assert.equal(climb(S(10_000)), 1)
  assert.equal(climb(S(100_000)), 2)
  assert.equal(climb(S(10_000_000)), 8)
  assert.equal(climb(S(99_000_000)), 8)
  assert.ok(Math.abs(climb(Math.sqrt(S(10_000) * S(100_000))) - 1.5) < 1e-9)
  assert.ok(climb(S(340_000)) > 3 && climb(S(340_000)) < 4)
})
test('rankIndex and rankName follow the milestones', () => {
  assert.equal(rankIndex(S(9_999)), 0)
  assert.equal(rankName(S(9_999)), 'Novice')
  assert.equal(rankIndex(S(340_000)), 3)
  assert.equal(rankName(S(340_000)), 'Keen Edge')
  assert.equal(rankName(S(10_000_000)), 'Sword Saint')
  assert.equal(RANKS.length, 8)
})
test('pointAt passes through every waypoint and stays continuous', () => {
  WAYPOINTS.forEach(([x, y], i) => { const p = pointAt(i); assert.ok(Math.abs(p[0] - x) < 1e-9 && Math.abs(p[1] - y) < 1e-9, `waypoint ${i}`) })
  const a = pointAt(2.999), b = pointAt(3.001)
  assert.ok(Math.hypot(a[0] - b[0], a[1] - b[1]) < 3)
  assert.deepEqual(pointAt(99), pointAt(8))
})
test('samplePath draws a polyline that ends on the target', () => {
  const d = samplePath(0, 2)
  assert.ok(d.startsWith('M90.0 506.0L'))
  assert.ok(d.endsWith('575.0 458.0'))
})
test('daysLate is at least one day', () => {
  assert.ok(daysLate('2000-01-01') > 1000)
  assert.equal(daysLate('2999-01-01'), 1)
})
