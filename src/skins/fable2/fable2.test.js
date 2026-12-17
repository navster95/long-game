import test from 'node:test'
import assert from 'node:assert/strict'
import { frontOf, restingFront, amountAt, pipsOf, halves, lineUp, heightsOf, daysLate, changeSince, chain, layout, settle, leansAt, touchAngle, faces, hull, inside, bounds, outline, shadow, pipSpots, mosaic, RATIO, SMALLEST_M } from './fable2.js'

const MARKS = [10, 100, 250, 500, 1000, 2500, 5000, 10000]
const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not close to ${b}`)

test('frontOf counts fallen dominoes and the lean of the next', () => {
  assert.equal(frontOf(0, MARKS, 1), 0)
  assert.equal(frontOf(-50, MARKS, 1), 0)
  assert.equal(frontOf(1, MARKS, 1), 0)
  assert.equal(frontOf(10, MARKS, 1), 1)
  near(frontOf(Math.sqrt(1000), MARKS, 1), 1.5)
  assert.equal(frontOf(10000, MARKS, 1), 8)
  assert.equal(frontOf(1e9, MARKS, 1), 8)
  let prev = -1
  for (const a of [2, 9, 50, 120, 400, 800, 2000, 4000, 9000]) { const f = frontOf(a, MARKS, 1); assert.ok(f > prev); prev = f }
})

test('a fallen domino stays down when net worth dips', () => {
  const ms = MARKS.map((amount, i) => ({ amount, reached: i < 4 }))
  assert.equal(restingFront(ms, 120, 1), 4)
  assert.ok(restingFront(ms, 800, 1) > 4)
  assert.equal(restingFront(MARKS.map((amount) => ({ amount, reached: false })), null, 1), 0)
})

test('amountAt interpolates history, then follows the pace', () => {
  const snaps = [{ date: '2020-01-01', amount: 100 }, { date: '2022-01-01', amount: 400 }]
  assert.equal(amountAt(new Date('2019-01-01'), snaps).amount, 100)
  near(amountAt(new Date('2021-01-01'), snaps).amount, 200, 1)
  const later = amountAt(new Date('2024-01-01'), snaps, () => 900)
  assert.deepEqual(later, { amount: 900, known: false })
  assert.equal(amountAt(new Date('2024-01-01'), snaps, () => NaN).amount, 400)
  assert.equal(amountAt(new Date(), []).amount, null)
})

test('pips: started is never empty, unfinished is never full', () => {
  assert.equal(pipsOf(0, 0), 0)
  assert.equal(pipsOf(1, 0), 1)
  assert.equal(pipsOf(50, 0), 6)
  assert.equal(pipsOf(100, 0), 11)
  assert.equal(pipsOf(10, 1), 12)
  assert.deepEqual(halves(8), [6, 2])
  for (let n = 0; n <= 6; n++) assert.equal(pipSpots(n).length, n)
})

test('lineUp puts fallen first, then the closest to falling, within the cap', () => {
  const gs = [{ id: 1, done: 0, progress: 10 }, { id: 2, done: 1, progress: 100, done_at: '2026-02-01' }, { id: 3, done: 0, progress: 80 }, { id: 4, done: 1, progress: 100, done_at: '2026-01-01' }]
  assert.deepEqual(lineUp(gs).map((g) => g.id), [4, 2, 3, 1])
  const many = [...Array.from({ length: 20 }, (_, i) => ({ id: i, done: 0, progress: i })), ...Array.from({ length: 9 }, (_, i) => ({ id: 100 + i, done: 1, done_at: `2026-01-0${i + 1}` }))]
  const l = lineUp(many, 8)
  assert.equal(l.length, 8)
  assert.equal(l.filter((g) => g.done).length, 3)
  assert.deepEqual(lineUp([], 8), [])
})

test('heights, days late and change', () => {
  const h = heightsOf([10, 100, 1000])
  near(h[0], 0.34); near(h[2], 1); assert.ok(h[1] > h[0] && h[1] < h[2])
  assert.deepEqual(heightsOf([5]), [0.7])
  assert.equal(daysLate('2026-12-01', '2026-12-11'), 10)
  assert.equal(changeSince(100, 150), 0.5)
  assert.equal(changeSince(0, 150), null)
})

test('the chain grows by 1.5 and domino 29 out-tops the Empire State Building roof', () => {
  const c = chain(29)
  near(c[8].h / c[7].h, RATIO)
  near(c[7].h, 1)
  assert.ok(SMALLEST_M * RATIO ** 28 > 381)
})

test('settle: contact is continuous, angles grow toward the start, and corners touch the next face', () => {
  const c = chain(8)
  const just = settle(c, leansAt(3, 8)), before = settle(c, leansAt(2.999999, 8))
  near(just[2].a, touchAngle(c[2]), 1e-4)
  near(just[2].a, before[2].a, 1e-4)
  assert.equal(just[3].a, 0)
  assert.ok(just[0].a > just[1].a && just[1].a > just[2].a)
  for (const f of [1, 2.3, 4.7, 6.5, 8]) {
    for (const t of settle(c, leansAt(f, 8))) assert.ok(t.a >= 0 && t.a <= Math.PI / 2)
  }
  const p = settle(c, leansAt(5.6, 8))
  for (let i = 0; i < 5; i++) {
    const t = p[i], n = p[i + 1]
    const cx = t.x + t.t + t.h * Math.sin(t.a) - (n.x + n.t), cy = t.h * Math.cos(t.a)
    near(cx * Math.cos(n.a) - cy * Math.sin(n.a), -n.t, 1e-9)
  }
  near(settle(c, leansAt(8, 8))[7].a, Math.PI / 2)
})

test('faces, hull and hit testing', () => {
  const [t] = layout([1])
  assert.ok(faces(t).cap && !faces(t).foot)
  assert.ok(faces({ ...t, a: 1.4 }).foot)
  assert.equal(hull([[0, 0], [2, 0], [2, 2], [0, 2], [1, 1]]).length, 4)
  const b = bounds([outline(t)])
  assert.ok(inside(outline(t), [(b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2]))
  assert.ok(!inside(outline(t), [b.x1 + 1, b.y0]))
  assert.ok(shadow(t).length >= 4)
})

test('mosaic numerals', () => {
  assert.equal(mosaic('1').cols, 5)
  assert.equal(mosaic('1,2').cols, 14)
  assert.ok(mosaic('$1,234').cells.length > 30)
  assert.equal(mosaic('K1').text.length, 1)
  assert.equal(mosaic('').cols, 1)
})
