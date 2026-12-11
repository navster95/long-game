import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countdown, requiredGrowth, paceAt, validateMission } from './mission.js'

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

const good = { name: 'Freedom', target: 2_000_000, deadline: '2032-06-30', currency: 'eur' }

test('validateMission accepts good input and normalizes it', () => {
  const r = validateMission({ ...good, name: '  Freedom  ', target: '2000000' })
  assert.equal(r.ok, true)
  assert.deepEqual(r.value, { name: 'Freedom', target: 2_000_000, deadline: '2032-06-30', currency: 'EUR' })
  assert.deepEqual(r.errors, {})
})

test('validateMission flags each bad field', () => {
  const bad = (patch) => Object.keys(validateMission({ ...good, ...patch }).errors)
  assert.deepEqual(bad({ name: '   ' }), ['name'])
  assert.deepEqual(bad({ name: 'x'.repeat(61) }), ['name'])
  for (const target of [0, -5, NaN, Infinity, '', 'abc', null]) assert.deepEqual(bad({ target }), ['target'])
  for (const deadline of ['2032-02-31', '2032-6-30', '', 'soon', 20320630]) assert.deepEqual(bad({ deadline }), ['deadline'])
  for (const currency of ['EURO', 'E1R', 'ZZZ1', '', 5]) assert.deepEqual(bad({ currency }), ['currency'])
  assert.equal(validateMission(null).ok, false)
})
