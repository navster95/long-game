import { test } from 'node:test'
import assert from 'node:assert/strict'
import { S } from '../../testScale.js'
import { levelInfo, goalXp, totalXp, statInfo, streakOf, badgesOf } from './xp.js'

test('level follows tiers and the bar is log-scaled', () => {
  assert.equal(levelInfo(S(0)).level, 1)
  assert.equal(levelInfo(S(0)).frac, 0)
  assert.equal(levelInfo(S(340_000)).tier.name, 'Artisan')
  assert.equal(levelInfo(S(10_000_000)).tier.name, 'Legend')
  const f = levelInfo(Math.sqrt(S(100_000) * S(250_000))).frac // geometric midpoint
  assert.ok(Math.abs(f - 0.5) < 1e-9)
})

test('goal xp: done = 100 (+25 on time), open = half the progress', () => {
  assert.equal(goalXp({ done: 0, progress: 60 }), 30)
  assert.equal(goalXp({ done: 1, progress: 100, due: '2026-01-10', done_at: '2026-01-09T10:00:00Z' }), 125)
  assert.equal(goalXp({ done: 1, progress: 100, due: '2026-01-10', done_at: '2026-01-11T10:00:00Z' }), 100)
  assert.equal(totalXp([{ done: 1, progress: 100 }, { done: 0, progress: 20 }]), 110)
})

test('stat levels grow with sqrt of xp', () => {
  assert.equal(statInfo(0).level, 1)
  assert.equal(statInfo(60).level, 2)
  assert.equal(statInfo(240).level, 3)
  assert.equal(statInfo(30).frac, 0.5)
})

test('weekly streak counts consecutive weeks, with a grace week', () => {
  const g = (d) => ({ done: 1, done_at: `${d}T12:00:00Z` })
  const now = '2026-12-11T10:00:00Z' // Friday
  assert.deepEqual(streakOf([g('2026-12-08'), g('2026-12-01'), g('2026-11-24')], now), { current: 3, best: 3, thisWeek: true })
  assert.equal(streakOf([g('2026-12-02'), g('2026-11-26')], now).current, 2) // last week still counts
  assert.equal(streakOf([g('2026-11-10')], now).current, 0)
  assert.equal(streakOf([], now).best, 0)
})

test('badges are earned from data', () => {
  const base = { goals: [], snaps: [], milestones: [{ amount: S(10_000), reached: false }, { amount: S(100_000), reached: true }], pace: { status: 'none' }, overdue: [] }
  const by = (c) => Object.fromEntries(badgesOf(c).map((b) => [b.id, b.earned]))
  assert.equal(by(base).first, false)
  assert.equal(by(base).k100, true)
  const goals = ['learn', 'apply', 'side'].map((category) => ({ category, done: 1, progress: 100, done_at: new Date().toISOString(), created_at: '2020-01-01', updated_at: '2020-01-01' }))
  const b = by({ ...base, goals })
  assert.equal(b.first, true)
  assert.equal(b.spectrum, true)
  assert.equal(b.clear, true)
  assert.equal(b.five, false)
})
