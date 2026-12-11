import test from 'node:test'
import { S } from '../../testScale.js'
import assert from 'node:assert/strict'
import { youPower, bossHp, superMeter, stageList, hits, finishCall, comboRank, scoreDate, rankLabel, scoreDigits, board, codeStep, SECRET, STAGE_NAMES } from './fighter.js'
import { HERO, BOSS, STAGE_ICONS } from './sprites.js'

test('power is log-scaled and clamped; boss is the remainder', () => {
  assert.equal(youPower(S(0)), 0)
  assert.equal(youPower(S(500)), 0)
  assert.equal(youPower(S(10_000_000)), 1)
  assert.equal(youPower(S(99_000_000)), 1)
  assert.ok(Math.abs(youPower(S(100_000)) - 0.5) < 1e-9)
  assert.ok(Math.abs(bossHp(S(100_000)) - 0.5) < 1e-9)
  assert.equal(bossHp(S(10_000_000)), 0)
})
test('super meter words', () => {
  assert.equal(superMeter({ status: 'ahead' }).label, 'MAX')
  assert.equal(superMeter({ status: 'baseline' }).label, 'CHARGING')
  assert.equal(superMeter({ status: 'behind', expected: 100, diff: -10 }).label, 'CHARGING')
  assert.equal(superMeter({ status: 'behind', expected: 100, diff: -50 }).label, 'LOW')
  assert.equal(superMeter({ status: 'none' }).level, 0)
})
test('stages mark the first uncleared one as current', () => {
  const ms = [10_000, 100_000, 250_000].map((amount, i) => ({ amount, reached: i < 1, date: i < 1 ? '2025-01-01' : null }))
  const s = stageList(ms, { amount: 20_000 })
  assert.deepEqual(s.map((x) => x.current), [false, true, false])
  assert.equal(s[1].togo, 80_000)
  assert.equal(s[0].togo, null)
  assert.equal(s[0].name, STAGE_NAMES[0])
})
test('combo helpers', () => {
  assert.equal(hits({ done: 1, progress: 20 }), 10)
  assert.equal(hits({ done: 0, progress: 69 }), 6)
  assert.equal(finishCall({ due: '2026-12-31' }, '2026-12-11'), 'PERFECT!')
  assert.equal(finishCall({ due: '2026-12-01' }, '2026-12-11'), '+1 HIT')
  assert.equal(finishCall({ due: null }, '2026-12-11'), '+1 HIT')
  assert.deepEqual([0, 1, 3, 6, 10].map(comboRank), ['-', 'C', 'B', 'A', 'S'])
})
test('score board formatting', () => {
  assert.equal(scoreDate('2026-11-20'), '20 NOV 26')
  assert.deepEqual([0, 1, 2, 3].map(rankLabel), ['1ST', '2ND', '3RD', '4TH'])
  assert.equal(scoreDigits(340000.4), '00340000')
  assert.equal(scoreDigits(-250000), '-0250000')
  assert.deepEqual(board([{ id: 1, date: '2024-01-01', amount: 5 }, { id: 2, date: '2025-01-01', amount: 9 }]).map((s) => s.id), [2, 1])
})
test('secret code needs the exact sequence and restarts cleanly', () => {
  let i = 0
  for (const k of ['ArrowDown', 'x', 'ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'A', 'b']) i = codeStep(i, k)
  assert.equal(i, SECRET.length)
})
test('sprites are rectangular and only use known letters', () => {
  for (const [name, rows] of [['hero', HERO], ['boss', BOSS], ...STAGE_ICONS.map((r, i) => [`icon${i}`, r])]) {
    assert.ok(rows.every((r) => r.length === rows[0].length), `${name} widths ${rows.map((r) => r.length)}`)
    assert.ok(rows.every((r) => /^[.khswrbycegoupn]+$/.test(r)), name)
  }
  assert.equal(STAGE_ICONS.length, 8)
})
