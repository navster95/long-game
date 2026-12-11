import test from 'node:test'
import { S } from '../../testScale.js'
import assert from 'node:assert/strict'
import { stageOf, seasonOf, flowerStates, colPos, vinePoints, vineY, daysLate, growthSince } from './garden.js'

test('stageOf boundaries', () => {
  assert.equal(stageOf({ done: 0, progress: 0 }), 'seed')
  assert.equal(stageOf({ done: 0, progress: 1 }), 'sprout')
  assert.equal(stageOf({ done: 0, progress: 39 }), 'sprout')
  assert.equal(stageOf({ done: 0, progress: 40 }), 'bud')
  assert.equal(stageOf({ done: 0, progress: 100 }), 'bud')
  assert.equal(stageOf({ done: 1, progress: 10 }), 'bloom')
})

test('seasonOf', () => {
  assert.equal(seasonOf({ status: 'ahead' }).word, 'FLOURISHING')
  assert.equal(seasonOf({ status: 'baseline' }).word, 'GROWING')
  assert.equal(seasonOf({ status: 'none' }).word, 'DORMANT')
  assert.equal(seasonOf({ status: 'behind', diff: -10, expected: 100 }).word, 'GROWING')
  assert.equal(seasonOf({ status: 'behind', diff: -40, expected: 100 }).word, 'DORMANT')
})

test('flowerStates: bloom, bud, sprout, seeds', () => {
  const ms = (n) => Array.from({ length: 8 }, (_, i) => ({ reached: i < n }))
  assert.deepEqual(flowerStates(ms(0)), ['bud', 'sprout', 'seed', 'seed', 'seed', 'seed', 'seed', 'seed'])
  assert.deepEqual(flowerStates(ms(3)).slice(0, 6), ['bloom', 'bloom', 'bloom', 'bud', 'sprout', 'seed'])
  assert.deepEqual(flowerStates(ms(8)), Array(8).fill('bloom'))
})

test('colPos is monotonic, log-spaced and clamped', () => {
  assert.equal(colPos(S(0)), 0)
  assert.equal(colPos(S(10_000)), 0.5)
  assert.equal(colPos(S(100_000)), 1.5)
  assert.equal(colPos(S(10_000_000)), 7.5)
  assert.equal(colPos(S(99_000_000)), 7.5)
  let prev = -1
  for (const a of [2000, 9000, 20_000, 150_000, 340_000, 800_000, 3e6, 7e6]) { const p = colPos(S(a)); assert.ok(p > prev); prev = p }
  const p = colPos(S(340_000))
  assert.ok(p > 2.5 && p < 3.5)
})

test('vinePoints ends at the tip', () => {
  const pts = vinePoints(400)
  assert.deepEqual(pts.at(-1), [400, vineY(400)])
  assert.equal(pts[0][0], 0)
})

test('daysLate and growthSince', () => {
  assert.equal(daysLate('2026-12-01', '2026-12-11'), 10)
  assert.equal(daysLate('2026-12-11', '2026-12-11'), 1)
  assert.equal(growthSince(100, 150), 0.5)
  assert.equal(growthSince(0, 150), null)
})
