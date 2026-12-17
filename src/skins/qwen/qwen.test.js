import test from 'node:test'
import assert from 'node:assert/strict'
import { MISSION } from '../../mission.js'
import { MILESTONE_AMOUNTS, FLOOR } from '../../derive.js'
import { STRATA, EGG_TAPS, depthOf, bandIndex, bandFill, columnState, growthSince, pacePhrase, countdownPhrase, growthPhrase } from './qwen.js'

const fakeM = (amounts) => ({
  latest: amounts.length ? { amount: amounts.at(-1), date: '2025-01-01' } : null,
  milestones: MILESTONE_AMOUNTS.map((a) => ({ amount: a, reached: amounts.some((x) => x >= a), date: amounts.length ? '2025-01-01' : null })),
})

test('strata: one band per milestone, unique keys and fossils', () => {
  assert.equal(STRATA.length, MILESTONE_AMOUNTS.length)
  assert.equal(new Set(STRATA.map((s) => s.key)).size, STRATA.length)
  for (const s of STRATA) { assert.ok(s.period && s.rock && s.fact); assert.ok(s.fossil === null || typeof s.fossil === 'string') }
  assert.ok(EGG_TAPS >= 1)
})

test('depthOf: floor to target on a log scale, clamped', () => {
  assert.equal(depthOf(0), 0)
  assert.equal(depthOf(-5), 0)
  assert.equal(depthOf(null), 0)
  assert.equal(depthOf(FLOOR), 0)
  assert.equal(depthOf(MISSION.target), 1)
  assert.equal(depthOf(FLOOR / 10), 0) // below the floor clamps to 0
  assert.equal(depthOf(MISSION.target * 10), 1) // above the target clamps to 1
  let prev = -1
  for (let e = 0; e <= 10; e += 0.25) {
    const d = depthOf(FLOOR * 10 ** e)
    assert.ok(d >= prev, 'monotonic')
    prev = d
  }
})

test('bandIndex: -1 below the floor, one per milestone reached', () => {
  assert.equal(bandIndex(0), -1)
  assert.equal(bandIndex(null), -1)
  assert.equal(bandIndex(FLOOR / 2), -1)
  assert.equal(bandIndex(MILESTONE_AMOUNTS[0]), 0)
  MILESTONE_AMOUNTS.forEach((a, i) => assert.equal(bandIndex(a), i))
  assert.equal(bandIndex(MISSION.target * 3), MILESTONE_AMOUNTS.length - 1)
})

test('bandFill: fills the band the amount sits in', () => {
  assert.equal(bandFill(0), 0)
  assert.equal(bandFill(MISSION.target), 1)
  assert.equal(bandFill(MISSION.target * 2), 1)
  const lo = depthOf(FLOOR), mid = bandFill(Math.sqrt(FLOOR * MILESTONE_AMOUNTS[0]))
  assert.ok(mid > lo || mid > 0) // log midpoint is inside the band
  assert.ok(bandFill(FLOOR * 10 ** 3) >= 0 && bandFill(FLOOR * 10 ** 3) <= 1)
})

test('columnState: reached flags, dates and the current band', () => {
  const empty = columnState(fakeM([]))
  assert.equal(empty.length, STRATA.length)
  assert.ok(empty.every((b) => !b.reached && !b.current && b.date === null))
  assert.equal(empty[0].amount, MILESTONE_AMOUNTS[0])

  const mid = MILESTONE_AMOUNTS[2] * 1.5 // inside band 2: above milestone 2, below milestone 3
  const cs = columnState(fakeM([mid]))
  assert.equal(cs[2].reached, true)
  assert.equal(cs[3].reached, false)
  assert.equal(cs.filter((b) => b.current).length, 1)
  assert.equal(cs[2].current, true, 'the band holding the latest amount is current')

  const top = columnState(fakeM([MISSION.target]))
  assert.ok(top.every((b) => b.reached))
  assert.equal(top[7].current, true)
})

test('growthSince: ratio minus one, null without a baseline', () => {
  assert.equal(growthSince(100, 150), 0.5)
  assert.equal(growthSince(200, 100), -0.5)
  assert.equal(growthSince(0, 150), null)
  assert.equal(growthSince(-3, 10), null)
})

test('pacePhrase: a phrase per pace status', () => {
  assert.equal(pacePhrase({ status: 'none', diff: null }).word, 'No core sample')
  assert.equal(pacePhrase({ status: 'baseline', diff: null }).status, 'baseline')
  const ahead = pacePhrase({ status: 'ahead', diff: 1234 })
  assert.equal(ahead.status, 'ahead')
  assert.ok(ahead.detail.includes('$') || ahead.detail.length > 10)
  const behind = pacePhrase({ status: 'behind', diff: -900 })
  assert.equal(behind.status, 'behind')
})

test('countdownPhrase and growthPhrase never crash on edge input', () => {
  const c = countdownPhrase({ days: 365, years: 1, restDays: 0 })
  assert.ok(c.days.includes('365'))
  assert.ok(c.rest.includes('1 year and 0 days'))
  assert.ok(growthPhrase(null).startsWith('Not yet known'))
  assert.ok(growthPhrase(0.07).startsWith('A patient climb every year until'))
  assert.ok(growthPhrase(0.07).endsWith(MISSION.deadline.slice(0, 4)))
})