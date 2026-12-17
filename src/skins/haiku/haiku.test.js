import test from 'node:test'
import assert from 'node:assert/strict'
import { towerRatio, windowsOf, stoneStage, orderStones, daysFromToday, surveyNote, paceWords, growthWords, deadlineWords, candles, ledgerRows, naveModel, WINDOW_GLASS } from './haiku.js'

test('towerRatio is 0 for nothing or a debt, 1 at the target, log-scaled between', () => {
  assert.equal(towerRatio(0, 1e6, 100), 0)
  assert.equal(towerRatio(-500, 1e6, 100), 0)
  assert.equal(towerRatio(null, 1e6, 100), 0)
  assert.equal(towerRatio(1e6, 1e6, 100), 1)
  assert.equal(towerRatio(5e6, 1e6, 100), 1)
  assert.ok(Math.abs(towerRatio(1000, 1e6, 100) - 0.25) < 1e-9) // 1K is a quarter of the way from 100 to 1M on a log scale
  assert.equal(towerRatio(50, 1e6, 100), 0) // below the floor
})

test('windowsOf sets each window at its height and keeps the glass in order', () => {
  const ms = [0.001, 0.01, 0.1, 1].map((r, i) => ({ amount: r * 1e6, reached: i < 2, date: i < 2 ? '2026-01-01' : null }))
  const ws = windowsOf(ms, 1e6)
  assert.equal(ws.length, 4)
  assert.equal(ws[0].reached, true)
  assert.equal(ws[3].reached, false)
  assert.ok(ws.every((w, i) => i === 0 || w.height > ws[i - 1].height))
  assert.equal(ws[0].glass, WINDOW_GLASS[0])
  assert.equal(windowsOf(Array.from({ length: 10 }, (_, i) => ({ amount: i + 1, reached: false, date: null })), 1e6)[9].glass, WINDOW_GLASS.at(-1))
})

test('stoneStage boundaries match the review\'s almost threshold', () => {
  assert.equal(stoneStage({ done: 0, progress: 0 }), 'quarried')
  assert.equal(stoneStage({ done: 0, progress: 1 }), 'roughed')
  assert.equal(stoneStage({ done: 0, progress: 74 }), 'roughed')
  assert.equal(stoneStage({ done: 0, progress: 75 }), 'dressed')
  assert.equal(stoneStage({ done: 1, progress: 10 }), 'keystone')
})

test('orderStones puts open stones first, soonest due first, undated last, keystones at the end', () => {
  const goals = [
    { id: 1, done: 1, progress: 100, due: '2026-01-01' },
    { id: 2, done: 0, progress: 10, due: null },
    { id: 3, done: 0, progress: 10, due: '2027-05-01' },
    { id: 4, done: 0, progress: 60, due: '2027-01-01' },
  ]
  assert.deepEqual(orderStones(goals).map((g) => g.id), [4, 3, 2, 1])
  assert.equal(goals[0].id, 1) // does not mutate the input
})

test('daysFromToday counts UTC days, positive for the past', () => {
  const now = new Date('2026-12-17T12:00:00Z')
  assert.equal(daysFromToday('2026-12-10', now), 7)
  assert.equal(daysFromToday('2026-12-20', now), -3)
  assert.equal(daysFromToday('2026-12-17', now), 0)
})

test('surveyNote reads each review kind', () => {
  const now = new Date('2026-12-17T00:00:00Z')
  assert.equal(surveyNote('overdue', { due: '2026-12-10' }, now), '7 days past due')
  assert.equal(surveyNote('stalled', { updated_at: '2026-12-01T00:00:00Z' }, now), 'untouched for 16 days')
  assert.equal(surveyNote('almost', { progress: 80 }, now), '20% left to set')
})

test('paceWords has a tone for every status and never throws', () => {
  assert.equal(paceWords({ status: 'ahead', diff: 500 }).tone, 'good')
  assert.match(paceWords({ status: 'behind', diff: -500 }).text, /behind/)
  assert.equal(paceWords({ status: 'baseline', diff: null }).tone, 'quiet')
  assert.match(paceWords({ status: 'none', diff: null }).text, /surveyed/)
})

test('growthWords is null with no measurement and never shows a negative rate', () => {
  assert.equal(growthWords(null), null)
  assert.match(growthWords(-0.1), /Hold the line/)
  assert.match(growthWords(0.12), /%/)
})

test('deadlineWords reads days, years and the leftover days', () => {
  assert.equal(deadlineWords({ years: 0, restDays: 0, days: 0 }), 'Consecration day has arrived')
  assert.equal(deadlineWords({ years: 0, restDays: 1, days: 1 }), '1 day to go')
  assert.equal(deadlineWords({ years: 2, restDays: 0, days: 730 }), '2 years to go')
  assert.equal(deadlineWords({ years: 1, restDays: 5, days: 370 }), '1 year and 5 days to go')
})

test('candles cap at max and count the rest', () => {
  assert.deepEqual(candles(3), { lit: 3, more: 0 })
  assert.deepEqual(candles(20, 12), { lit: 12, more: 8 })
  assert.deepEqual(candles(-1), { lit: 0, more: 0 })
})

test('ledgerRows are newest first with change from the snapshot before', () => {
  const rows = ledgerRows([
    { id: 1, date: '2026-01-01', amount: 100 },
    { id: 2, date: '2026-06-01', amount: 150 },
    { id: 3, date: '2026-12-01', amount: 120 },
  ])
  assert.deepEqual(rows.map((r) => r.id), [3, 2, 1])
  assert.equal(rows[0].delta, -30)
  assert.ok(Math.abs(rows[0].growth - (120 / 150 - 1)) < 1e-9)
  assert.equal(rows[2].delta, null)
  assert.equal(rows[2].growth, null)
})

test('naveModel copes with no data at all', () => {
  const empty = {
    latest: null,
    milestones: Array.from({ length: 8 }, (_, i) => ({ amount: 10 ** i, reached: false, date: null })),
    pace: { status: 'none', diff: null, expected: null },
    requiredGrowth: null,
    countdown: { days: 1100, years: 3, restDays: 0 },
    categories: { side: { total: 0 } },
  }
  const n = naveModel(empty)
  assert.equal(n.ratio, 0)
  assert.equal(n.amount, null)
  assert.equal(n.litCount, 0)
  assert.equal(n.growth, null)
  assert.equal(n.behind, false)
  assert.deepEqual(n.candles, { lit: 3, more: 0 })
  assert.equal(n.grotesques, 0)
})

test('naveModel caps grotesques at six', () => {
  const m = { latest: { amount: 5000 }, milestones: [], pace: { status: 'behind', diff: -1 }, requiredGrowth: 0.2, countdown: { days: 10, years: 0, restDays: 10 }, categories: { side: { total: 11 } } }
  const n = naveModel(m)
  assert.equal(n.grotesques, 6)
  assert.equal(n.behind, true)
  assert.ok(n.ratio > 0)
})
