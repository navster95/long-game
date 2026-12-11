import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countdown, requiredGrowth, paceAt } from './mission.js'

test('countdown counts whole days to the deadline', () => {
  assert.equal(countdown(new Date('2041-12-30T12:00:00'), '2041-12-31').days, 2)
  assert.equal(countdown(new Date('2042-06-01'), '2041-12-31').days, 0)
  assert.equal(countdown(new Date('2031-12-31T23:59:59'), '2041-12-31').years, 10)
})

test('required growth doubles 5M to 10M over ~1 year', () => {
  const g = requiredGrowth(5_000_000, '2040-12-31', 10_000_000, '2041-12-31')
  assert.ok(Math.abs(g - 1) < 0.01, `got ${g}`)
  assert.equal(requiredGrowth(0, '2030-01-01'), null)
  assert.equal(requiredGrowth(100, '2042-01-01'), null)
})

test('pace path starts at the snapshot and ends at the target', () => {
  const start = { date: '2026-12-31', amount: 100_000 }
  assert.equal(paceAt('2026-12-31', start, 10_000_000, '2041-12-31'), 100_000)
  assert.ok(Math.abs(paceAt('2041-12-31', start, 10_000_000, '2041-12-31') - 10_000_000) < 1)
})
