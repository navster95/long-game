import test from 'node:test'
import assert from 'node:assert/strict'
import { areaColors, areaCounts, cleanAreas, mergeAreas, reorder, step, dropIndex, GRAY } from './books.js'

const bk = (id, ...areas) => ({ id, areas })

test('cleanAreas trims, dedupes case-insensitively keeping first spelling, and validates', () => {
  assert.deepEqual(cleanAreas([' Investing ', 'investing', 'Leadership']).value, ['Investing', 'Leadership'])
  assert.ok(cleanAreas(['a', 'b', 'c', 'd', 'e', 'f', 'g']).error)
  assert.ok(cleanAreas(['  ']).error)
  assert.ok(cleanAreas(['x'.repeat(31)]).error)
  assert.ok(cleanAreas('nope').error)
  assert.ok(cleanAreas([1]).error)
  assert.equal(cleanAreas(Array(6).fill(0).map((_, i) => `a${i}`)).value.length, 6)
})

test('areaColors follows first appearance by id, not queue order, and overflows to gray', () => {
  const books = [bk(3, 'Zeta'), bk(1, 'Alpha', 'Beta'), bk(2, 'beta', 'Gamma')]
  assert.deepEqual(areaColors(books), { alpha: 0, beta: 1, gamma: 2, zeta: 3 })
  const many = [bk(1, 'a', 'b', 'c', 'd', 'e', 'f'), bk(2, 'g', 'h')]
  const c = areaColors(many)
  assert.equal(c.f, 5)
  assert.equal(c.g, GRAY)
  assert.equal(c.h, GRAY)
})

test('areaCounts counts per area, first spelling, first-appearance order', () => {
  assert.deepEqual(areaCounts([bk(1, 'Money', 'Mind'), bk(2, 'mind')]), [{ name: 'Money', count: 1 }, { name: 'Mind', count: 2 }])
})

test('reorder without a filter', () => {
  const all = [1, 2, 3, 4, 5]
  assert.deepEqual(reorder(all, all, 5, 1), [1, 5, 2, 3, 4])
  assert.deepEqual(reorder(all, all, 1, 4), [2, 3, 4, 5, 1])
  assert.deepEqual(reorder(all, all, 3, 2), all)
  assert.deepEqual(reorder(all, all, 3, 99), [1, 2, 4, 5, 3])
  assert.deepEqual(reorder(all, all, 3, -4), [3, 1, 2, 4, 5])
})

test('reorder in a filtered view lands next to its visible neighbor in the full order', () => {
  const all = [1, 2, 3, 4, 5, 6]
  const vis = [2, 4, 6] // hidden: 1, 3, 5
  assert.deepEqual(reorder(all, vis, 6, 0), [1, 6, 2, 3, 4, 5]) // before visible 2
  assert.deepEqual(reorder(all, vis, 2, 1), [1, 3, 4, 5, 2, 6]) // immediately before visible 6
  assert.deepEqual(reorder(all, vis, 2, 2), [1, 3, 4, 5, 6, 2]) // after last visible
  assert.deepEqual(reorder(all, [4], 4, 0), all) // alone: unchanged
})

test('step moves one visible position, null at the edges', () => {
  const all = [1, 2, 3, 4]
  assert.deepEqual(step(all, all, 3, -1), [1, 3, 2, 4])
  assert.deepEqual(step(all, all, 3, 1), [1, 2, 4, 3])
  assert.equal(step(all, all, 1, -1), null)
  assert.equal(step(all, all, 4, 1), null)
  assert.deepEqual(step([1, 2, 3, 4], [1, 4], 1, 1), [2, 3, 4, 1])
})

test('dropIndex counts rows above the pointer', () => {
  assert.equal(dropIndex([10, 30, 50], 5), 0)
  assert.equal(dropIndex([10, 30, 50], 35), 2)
  assert.equal(dropIndex([10, 30, 50], 99), 3)
})

test('mergeAreas splits on commas, skips duplicates, caps at six', () => {
  assert.deepEqual(mergeAreas(['Money'], ' money, Mind ,, '), ['Money', 'Mind'])
  assert.equal(mergeAreas(['a', 'b', 'c', 'd', 'e'], 'f, g, h').length, 6)
  assert.equal(mergeAreas([], 'x'.repeat(40))[0].length, 30)
})
