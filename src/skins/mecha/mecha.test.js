import test from 'node:test'
import { S } from '../../testScale.js'
import assert from 'node:assert/strict'
import { syncRate, reactor, launchDigits, tMinus, systemState, SEG, MODULES } from './mecha.js'

test('syncRate is log-scaled, monotonic and slot-aligned', () => {
  assert.equal(syncRate(S(0)), 0)
  assert.equal(syncRate(-5), 0)
  assert.equal(syncRate(S(10_000)), 0.125)
  assert.equal(syncRate(S(100_000)), 0.25)
  assert.equal(syncRate(S(10_000_000)), 1)
  assert.equal(syncRate(S(99_000_000)), 1)
  const mid = syncRate(Math.sqrt(S(100_000) * S(250_000)))
  assert.ok(Math.abs(mid - 0.3125) < 1e-9)
  let prev = -1
  for (const a of [500, 5_000, 12_000, 340_000, 1e6, 9e6]) { const s = syncRate(S(a)); assert.ok(s > prev); prev = s }
})

test('reactor words and glyphs', () => {
  assert.deepEqual(['ahead', 'behind', 'baseline', 'none'].map((s) => reactor({ status: s }).label), ['OVERDRIVE', 'UNSTABLE', 'NOMINAL', 'OFFLINE'])
  assert.ok(reactor({ status: 'ahead' }).glyph)
})

test('launch digits and seven segments', () => {
  assert.deepEqual(launchDigits(5500), [' ', '5', ',', '5', '0', '0'])
  assert.deepEqual(launchDigits(12), [' ', ' ', ',', ' ', '1', '2'])
  assert.equal(tMinus(5500), 'T-5,500 DAYS')
  assert.equal(SEG[8].length, 7)
  assert.equal(SEG[1], 'bc')
  assert.equal(MODULES.length, 8)
})

test('systemState priority: online > fault > idle > near > charging > standby', () => {
  const now = new Date('2026-12-11T12:00:00Z').getTime()
  const base = { done: 0, progress: 10, due: null, updated_at: '2026-12-10T00:00:00Z' }
  assert.equal(systemState({ ...base, done: 1, due: '2020-01-01' }, '2026-12-11', now).key, 'online')
  const f = systemState({ ...base, due: '2026-12-08' }, '2026-12-11', now)
  assert.equal(f.key, 'fault'); assert.equal(f.note, '3d overdue')
  assert.equal(systemState({ ...base, updated_at: '2026-11-01T00:00:00Z', progress: 90 }, '2026-12-11', now).key, 'idle')
  assert.equal(systemState({ ...base, progress: 80 }, '2026-12-11', now).key, 'near')
  assert.equal(systemState(base, '2026-12-11', now).key, 'charging')
  assert.equal(systemState({ ...base, progress: 0 }, '2026-12-11', now).key, 'standby')
})
