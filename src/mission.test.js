import { test } from 'node:test'
import assert from 'node:assert/strict'
import { countdown, requiredGrowth, paceAt, validateMission, money, short, date, MISSION, applyMission } from './mission.js'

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

const inr = { currency: 'INR' }
const usd = { currency: 'USD' }

test('INR uses lakh and crore with Indian grouping', () => {
  assert.equal(money(10_000_000, false, inr), '₹1,00,00,000')
  assert.equal(money(250_000, true, inr), '₹2.5L')
  assert.equal(money(13_000_000, true, inr), '₹1.3Cr')
  assert.equal(short(250_000, inr), '₹2.5L')
  assert.equal(short(10_000_000, inr), '₹1Cr')
  assert.equal(money(10_000_000, true, usd), '$10M')
})

test('negatives show in parentheses, compact and full; full amounts keep 0 decimals', () => {
  assert.equal(money(1234.56, false, usd), '$1,235')
  assert.equal(money(-1234, false, usd), '($1,234)')
  assert.equal(money(-2500, true, usd), '($2.5K)')
  assert.equal(short(-2500, usd), '($2.5K)')
  assert.equal(money(-250_000, true, inr), '(₹2.5L)')
  assert.equal(money(-250_000, false, inr), '(₹2,50,000)')
  assert.equal(short(-250_000, inr), '(₹2.5L)')
})

test('applyMission sets the locale on MISSION', () => {
  const saved = { ...MISSION }
  try {
    applyMission({ name: 'x', target: 1e7, deadline: '2036-12-31', currency: 'INR' })
    assert.equal(MISSION.locale, 'en-IN')
    assert.equal(money(-250_000), '(₹2.5L)')
    applyMission(saved)
    assert.equal(MISSION.locale, undefined)
  } finally { Object.assign(MISSION, saved) }
})

test('date formats plain dates as UTC with no off-by-one', () => {
  const en = (v, o) => date(v, { locale: 'en-GB', ...o })
  assert.equal(en('2036-12-31'), '31 Dec 2036')
  assert.equal(en('2036-01-01'), '1 Jan 2036')
  assert.equal(en('2036-12-31T23:59:59Z'), '31 Dec 2036')
  assert.equal(en('2037-01-01T00:00:00Z'), '1 Jan 2037')
  assert.equal(en(new Date('2036-06-30T00:00:00Z')), '30 Jun 2036')
})

test('date opts shorten the form and en-IN works', () => {
  assert.equal(date('2036-12-31', { locale: 'en-GB', year: undefined }), '31 Dec')
  assert.equal(date('2036-12-31', { locale: 'en-GB', day: undefined }), 'Dec 2036')
  assert.equal(date('2036-12-31', { locale: 'en-IN' }), '31 Dec 2036')
})
