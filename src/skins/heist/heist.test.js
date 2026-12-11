import test from 'node:test'
import { S } from '../../testScale.js'
import assert from 'node:assert/strict'
import { dialAngle, heat, loot, crewStatus, tumblerPos, clockLeft } from './heist.js'

test('dialAngle is log-scaled and clamped', () => {
  assert.equal(dialAngle(S(0)), 0)
  assert.equal(dialAngle(S(500)), 0)
  assert.equal(dialAngle(S(10_000_000)), 1080)
  assert.equal(dialAngle(S(99_000_000)), 1080)
  assert.equal(dialAngle(S(1_000_000)), 810) // 3 of 4 decades
  assert.ok(dialAngle(S(340_000)) > dialAngle(S(100_000)))
})
test('heat words and levels', () => {
  assert.equal(heat({ status: 'none' }).level, null)
  assert.equal(heat({ status: 'baseline' }).label, 'BASELINE SET')
  assert.deepEqual([heat({ status: 'ahead', diff: 5, expected: 100 }).label], ['COOL'])
  assert.equal(heat({ status: 'behind', diff: -5, expected: 100 }).label, 'WARM')
  assert.equal(heat({ status: 'behind', diff: -20, expected: 100 }).label, 'HOT')
  assert.equal(heat({ status: 'behind', diff: -50, expected: 100 }).label, 'BLAZING')
  for (const s of ['ahead', 'behind']) assert.ok(heat({ status: s, diff: s === 'ahead' ? 1 : -1, expected: 10 }).glyph)
})
test('loot counts done goals into crates', () => {
  assert.deepEqual(loot([{ done: 1 }, { done: 0 }]), { bars: 1, crates: 0, loose: 1 })
  assert.deepEqual(loot(Array(7).fill({ done: 1 })), { bars: 7, crates: 1, loose: 2 })
})
test('crewStatus', () => {
  const c = { key: 'learn', total: 3, open: 2 }
  assert.equal(crewStatus({ ...c, total: 0 }, []), 'UNASSIGNED')
  assert.equal(crewStatus(c, []), 'ACTIVE')
  assert.equal(crewStatus(c, [{ category: 'learn' }]), 'ON ICE')
  assert.equal(crewStatus(c, [{ category: 'apply' }]), 'ACTIVE')
  assert.equal(crewStatus({ ...c, open: 0 }, []), 'CLEARED')
})
test('tumblers circle the dial from the top', () => {
  const t = tumblerPos(0), u = tumblerPos(2)
  assert.ok(Math.abs(t.x - 50) < 1e-9 && t.y < 20)
  assert.ok(u.x > 85 && Math.abs(u.y - 50) < 1e-9)
})
test('clockLeft', () => {
  assert.deepEqual(clockLeft(new Date(2030, 0, 1, 23, 59, 58)), ['00', '00', '02'])
})
