import test from 'node:test'
import { S } from '../../testScale.js'
import assert from 'node:assert/strict'
import { climb, markerY, realmIndex, ravens, threadLeft, runesFor, daysLate, REALMS, TRUNK_Y } from './norse.js'

test('climb is log-scaled between realms and clamped', () => {
  assert.equal(climb(S(0)), 0)
  assert.equal(climb(null), 0)
  assert.equal(climb(S(1_000)), 0)
  assert.equal(climb(S(10_000)), 1)
  assert.equal(climb(S(100_000)), 2)
  assert.equal(climb(S(10_000_000)), 8)
  assert.equal(climb(S(99_000_000)), 8)
  assert.ok(Math.abs(climb(Math.sqrt(S(10_000) * S(100_000))) - 1.5) < 1e-9)
  assert.ok(climb(S(340_000)) > 3 && climb(S(340_000)) < 4)
})
test('realmIndex and markerY follow the climb', () => {
  assert.equal(realmIndex(S(9_999)), 0)
  assert.equal(realmIndex(S(10_000)), 1)
  assert.equal(realmIndex(S(340_000)), 3)
  assert.equal(markerY(S(0)), TRUNK_Y[0])
  assert.equal(markerY(S(10_000_000)), TRUNK_Y.at(-1))
  assert.ok(markerY(S(340_000)) < markerY(S(100_000)))
  assert.equal(REALMS.length, 9)
  assert.equal(TRUNK_Y.length, 9)
})
test('ravens report in words and glyphs', () => {
  assert.equal(ravens({ status: 'none' }).word, 'AWAITING')
  assert.equal(ravens({ status: 'baseline' }).word, 'STEADY')
  assert.equal(ravens({ status: 'ahead', diff: 50_000, expected: 100_000 }).word, 'SWIFT')
  assert.equal(ravens({ status: 'behind', diff: -50_000, expected: 100_000 }).word, 'SLOW')
  assert.equal(ravens({ status: 'ahead', diff: 1_000, expected: 100_000 }).word, 'STEADY')
  assert.ok(ravens({ status: 'behind', diff: -9e4, expected: 1e5 }).glyph)
})
test('threadLeft is a clamped fraction', () => {
  assert.equal(threadLeft(100, null), 1)
  assert.equal(threadLeft(0, { date: '2030-01-01' }), 0)
  const f = threadLeft(2000, { date: '2024-01-01' })
  assert.ok(f > 0 && f < 1)
  assert.equal(threadLeft(99_999, { date: '2024-01-01' }), 1)
})
test('runesFor is stable, five long, and varies', () => {
  assert.deepEqual(runesFor(3), runesFor(3))
  assert.equal(runesFor(3).length, 5)
  assert.notDeepEqual(runesFor(3), runesFor(4))
})
test('daysLate is at least one', () => {
  assert.equal(daysLate('2026-12-10', new Date('2026-12-11T12:00:00Z')), 1)
  assert.equal(daysLate('2026-12-01', new Date('2026-12-11T12:00:00Z')), 10)
})
