import test from 'node:test'
import assert from 'node:assert/strict'
import { stageOf, stageName, momentum, charge, dueInfo, spikes, STAGES } from './shonen.js'

test('stage counts reached milestones and names them', () => {
  assert.equal(stageOf([{ reached: true }, { reached: true }, { reached: false }]), 2)
  assert.equal(stageName(0), 'Untrained')
  assert.equal(stageName(1), 'First Steps')
  assert.equal(stageName(8), STAGES[7])
  assert.equal(stageName(99), 'Limit Break')
})

test('momentum has word + glyph for every pace status', () => {
  assert.equal(momentum({ status: 'none' }).label, 'UNTESTED')
  assert.equal(momentum({ status: 'baseline' }).label, 'STEADY')
  assert.equal(momentum({ status: 'ahead', diff: 5, expected: 100 }).label, 'SURGING')
  assert.equal(momentum({ status: 'behind', diff: -5, expected: 100 }).label, 'STEADY')
  const f = momentum({ status: 'behind', diff: -50, expected: 100 })
  assert.deepEqual([f.label, f.glyph], ['FALTERING', 'down'])
})

test('charge tiers', () => {
  assert.equal(charge(0, 0), 'CHARGING')
  assert.equal(charge(30, 0), 'GATHERING')
  assert.equal(charge(60, 0), 'SURGING')
  assert.equal(charge(80, 0), 'PRIMED')
  assert.equal(charge(40, 1), 'MASTERED')
})

test('dueInfo flags overdue open goals only', () => {
  assert.equal(dueInfo({ due: null }, '2026-12-11').kind, 'none')
  assert.equal(dueInfo({ due: '2026-12-01' }, '2026-12-11').text, 'OVERDUE 10d')
  assert.equal(dueInfo({ due: '2026-12-01', done: 1 }, '2026-12-11').kind, 'ok')
  assert.equal(dueInfo({ due: '2026-12-20' }, '2026-12-11').kind, 'ok')
})

test('spikes is deterministic with 2n points', () => {
  assert.equal(spikes(10, 50, 80, 1), spikes(10, 50, 80, 1))
  assert.equal(spikes(10, 50, 80, 1).split(' ').length, 20)
})
