import test from 'node:test'
import assert from 'node:assert/strict'
import { S } from '../../testScale.js'
import { layerFills, depthOf, layerPath, edgePoints, coreSlices, varveState, paceLine, dueNote, mineralOf, eggLine, surfaceY, BASE_Y, LAYER_H } from './sonnet.js'

const A = [10, 100, 250, 500, 1000, 2500, 5000, 10000]

test('layerFills: nothing, partial, and everything', () => {
  assert.deepEqual(layerFills(0, A), Array(8).fill(0))
  assert.deepEqual(layerFills(-5, A), Array(8).fill(0))
  assert.deepEqual(layerFills(1e9, A), Array(8).fill(1))
  const f = layerFills(50, A)
  assert.equal(f[0], 1)
  assert.ok(f[1] > 0 && f[1] < 1)
  assert.equal(f[2], 0)
})

test('layerFills fills in order and works with the real milestones', () => {
  const f = layerFills(S(2_000_000))
  for (let i = 1; i < f.length; i++) assert.ok(f[i] <= f[i - 1])
  assert.ok(depthOf(S(2_000_000)) > 4)
})

test('depthOf and surfaceY agree', () => {
  assert.equal(depthOf(10000, A), 8)
  assert.equal(surfaceY(0, A), BASE_Y)
  assert.equal(surfaceY(10000, A), BASE_Y - 8 * LAYER_H)
})

test('layerPath is empty for 0 and closed otherwise', () => {
  assert.equal(layerPath(3, 0), '')
  assert.match(layerPath(3, 0.5), /^M.*Z$/)
})

test('edgePoints is deterministic and spans the block', () => {
  assert.deepEqual(edgePoints(2, 100), edgePoints(2, 100))
  const p = edgePoints(2, 100)
  assert.equal(p[0][0], 36)
  assert.equal(p.at(-1)[0], 564)
})

test('coreSlices', () => {
  assert.equal(coreSlices({ done: 0, progress: 0 }), 0)
  assert.equal(coreSlices({ done: 0, progress: 49 }), 4)
  assert.equal(coreSlices({ done: 0, progress: 100 }), 10)
  assert.equal(coreSlices({ done: 1, progress: 10 }), 10)
})

test('varveState', () => {
  assert.equal(varveState({ isFuture: true, actual: 1, pace: 1 }), 'future')
  assert.equal(varveState({ actual: null, pace: 5 }), 'blank')
  assert.equal(varveState({ actual: 6, pace: 5 }), 'ahead')
  assert.equal(varveState({ actual: 4, pace: 5 }), 'behind')
})

test('paceLine handles null diff statuses', () => {
  const f = (v) => `#${v}`
  assert.match(paceLine({ status: 'none', diff: null }, f), /No core/)
  assert.match(paceLine({ status: 'baseline', diff: null }, f), /Baseline/)
  assert.match(paceLine({ status: 'ahead', diff: 5 }, f), /#5 of extra/)
  assert.match(paceLine({ status: 'behind', diff: -7 }, f), /#7 of sediment missing/)
})

test('dueNote', () => {
  assert.equal(dueNote({ done: 1 }, '2026-01-01'), 'catalogued')
  assert.equal(dueNote({ done: 0, due: null }, '2026-01-01'), 'no deadline')
  assert.equal(dueNote({ done: 0, due: '2026-01-01' }, '2026-01-01'), 'due today')
  assert.equal(dueNote({ done: 0, due: '2026-01-04' }, '2026-01-01'), 'due in 3d')
  assert.equal(dueNote({ done: 0, due: '2025-12-30' }, '2026-01-01'), '2d late')
})

test('mineralOf falls back, eggLine pluralises', () => {
  assert.equal(mineralOf('learn').name, 'Sedimentary')
  assert.equal(mineralOf('nope').name, 'Metamorphic')
  assert.match(eggLine(1), /1 year\./)
  assert.match(eggLine(10), /10 years\./)
})
