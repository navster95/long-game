import test from 'node:test'
import assert from 'node:assert/strict'
import { PIPES, count,logPos, pipeStates, octavesToGo, yearsPerOctave, tempoOf, played, intervalOf, chordChanges, scoreBars, daysLate, cardsOf, movementAt, clock, TACET_LENGTH } from './fable.js'

const near = (a, b) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not near ${b}`)
const ms = (n) => [10, 100, 250, 500, 1000, 2500, 5000, 10000].map((amount, i) => ({ amount, reached: i < n, date: i < n ? '2026-01-01' : null }))

test('eight pipes, each longer and lower than the last', () => {
  assert.equal(PIPES.length, 8)
  for (let i = 1; i < 8; i++) { assert.ok(PIPES[i].h > PIPES[i - 1].h); assert.ok(PIPES[i].hz < PIPES[i - 1].hz) }
})

test('logPos is clamped and logarithmic', () => {
  assert.equal(logPos(0, 1, 10000), 0)
  assert.equal(logPos(-5, 1, 10000), 0)
  near(logPos(100, 1, 10000), 0.5)
  assert.equal(logPos(99999, 1, 10000), 1)
})

test('pipeStates: sounding, then one filling, then silent', () => {
  assert.deepEqual(pipeStates(ms(0)).map((p) => p.state), ['filling', ...Array(7).fill('silent')])
  const mid = pipeStates(ms(4), 500 * Math.SQRT2)
  assert.deepEqual(mid.map((p) => p.state), [...Array(4).fill('sounding'), 'filling', ...Array(3).fill('silent')])
  near(mid[4].fill, 0.5)
  assert.ok(pipeStates(ms(8), 10000).every((p) => p.state === 'sounding'))
  assert.equal(pipeStates(ms(4), 300)[4].fill, 0)
})

test('octaves', () => {
  near(octavesToGo(2500, 10000), 2)
  assert.equal(octavesToGo(20000, 10000), 0)
  assert.equal(octavesToGo(0, 10000), null)
  near(yearsPerOctave(1), 1)
  assert.equal(yearsPerOctave(null), null)
  assert.equal(yearsPerOctave(-0.1), null)
})

test('tempoOf always answers', () => {
  assert.equal(tempoOf({ status: 'ahead' }).word, 'accelerando')
  assert.equal(tempoOf({ status: 'none' }).word, 'tacet')
  assert.equal(tempoOf(undefined).word, 'tacet')
})

test('played share of the piece', () => {
  assert.equal(played(null), 0)
  near(played('2026-01-01', '2026-01-11', new Date('2026-01-06')), 0.5)
  assert.equal(played('2026-01-01', '2026-01-11', new Date('2030-01-01')), 1)
  assert.equal(played('2026-01-11', '2026-01-01'), 1)
})

test('intervalOf names the change', () => {
  assert.equal(intervalOf(100, 150).text, 'up a fifth')
  assert.equal(intervalOf(100, 200).text, 'up an octave')
  assert.equal(intervalOf(200, 100).text, 'down an octave')
  assert.equal(intervalOf(100, 300).text, 'up an octave and a fifth')
  assert.equal(intervalOf(100, 400).text, 'up 2 octaves')
  assert.equal(intervalOf(100, 100).text, 'same note, held')
  assert.equal(intervalOf(0, 100), null)
  assert.equal(intervalOf(100, -5), null)
})

test('chordChanges: newest first, first one has no change', () => {
  const rows = chordChanges([{ id: 1, amount: 100 }, { id: 2, amount: 200 }, { id: 3, amount: -20 }])
  assert.deepEqual(rows.map((r) => r.no), [3, 2, 1])
  assert.equal(rows[1].change, 1)
  assert.equal(rows[2].change, null)
  assert.equal(rows[0].interval, null)
})

test('scoreBars places years and tolerates gaps', () => {
  const bars = scoreBars([{ year: 1, pace: 100, actual: null }, { year: 2, pace: null, actual: 10000 }], 1, 10000)
  near(bars[0].paceY, 0.5)
  assert.equal(bars[0].actualY, null)
  assert.equal(bars[1].paceY, null)
  assert.equal(bars[1].actualY, 1)
  assert.deepEqual(bars.map((b) => b.x), [0.25, 0.75])
  assert.deepEqual(scoreBars([]), [])
})

test('daysLate and count', () => {
  assert.equal(count(1, 'day'), '1 day')
  assert.equal(count(0, 'day'), '0 days')
  assert.equal(daysLate('2026-12-01', '2026-12-11'), 10)
  assert.equal(daysLate('2026-12-12', '2026-12-11'), 0)
})

test('cardsOf filters and orders without touching the source', () => {
  const g = [
    { id: 1, category: 'learn', done: 0, due: null, progress: 10 },
    { id: 2, category: 'learn', done: 0, due: '2026-01-01', progress: 0 },
    { id: 3, category: 'learn', done: 0, due: null, progress: 80 },
    { id: 4, category: 'learn', done: 1, done_at: '2026-01-01' },
    { id: 5, category: 'learn', done: 1, done_at: '2026-02-01' },
    { id: 6, category: 'side', done: 0, progress: 0 },
  ]
  assert.deepEqual(cardsOf(g, 'learn', false).map((x) => x.id), [2, 3, 1])
  assert.deepEqual(cardsOf(g, 'learn', true).map((x) => x.id), [5, 4])
  assert.equal(g[0].id, 1)
})

test('the silent piece', () => {
  assert.equal(movementAt(0), 'I')
  assert.equal(movementAt(33), 'II')
  assert.equal(movementAt(193), 'III')
  assert.equal(movementAt(TACET_LENGTH), null)
  assert.equal(clock(TACET_LENGTH), '4′33″')
  assert.equal(clock(5), '0′05″')
})
