import test from 'node:test'
import { S } from '../../testScale.js'
import assert from 'node:assert/strict'
import { powerFill, resolve, rival, sealFor, SEALS, daysLate, crowVectors, fmtDate } from './storm.js'

test('powerFill is log scaled and clamped', () => {
  assert.equal(powerFill(S(0)), 0)
  assert.equal(powerFill(S(1000)), 0)
  assert.equal(powerFill(S(10_000_000)), 1)
  assert.equal(powerFill(S(99_000_000)), 1)
  assert.equal(powerFill(S(100_000)), 0.5)
  assert.ok(powerFill(S(340_000)) > powerFill(S(100_000)))
})
test('resolve words and glyphs', () => {
  assert.equal(resolve({ status: 'none' }).label, 'UNSPOKEN')
  assert.equal(resolve({ status: 'baseline' }).label, 'CONTROLLED')
  assert.equal(resolve({ status: 'ahead', diff: 1, expected: 10 }).label, 'RELENTLESS')
  assert.equal(resolve({ status: 'behind', diff: -1, expected: 100 }).label, 'CONTROLLED')
  assert.equal(resolve({ status: 'behind', diff: -50, expected: 100 }).label, 'CLOUDED')
  for (const p of [{ status: 'none' }, { status: 'ahead', diff: 1, expected: 2 }, { status: 'behind', diff: -9, expected: 10 }]) assert.ok(resolve(p).glyph)
})
test('rival follows the required pace', () => {
  assert.equal(rival({ status: 'none' }).f, null)
  assert.match(rival({ status: 'ahead', diff: 5, expected: S(100_000) }).msg, /overtaken/)
  assert.equal(rival({ status: 'behind', diff: -5, expected: S(100_000) }).f, 0.5)
})
test('sealFor picks the highest reached seal', () => {
  assert.equal(sealFor(S(5000)), null)
  assert.equal(sealFor(S(340_000)).name, 'Rolling Thunder')
  assert.equal(sealFor(S(1e9)).name, 'Eye of the Storm')
  assert.equal(SEALS.length, 8)
})
test('daysLate counts at least one day', () => {
  assert.equal(daysLate('2026-01-01', new Date('2026-01-01T12:00:00')), 1)
  assert.equal(daysLate('2026-01-01', new Date('2026-01-11T12:00:00')), 10)
})
test('crow vectors are deterministic', () => {
  assert.deepEqual(crowVectors(5), crowVectors(5))
  assert.equal(crowVectors(9).length, 9)
})
test('fmtDate accepts timestamps', () => assert.match(fmtDate('2026-03-04T10:00:00Z'), /2026/))
