// One Small Push: pure logic. A domino can topple one 1.5 times its size, so the eight milestones
// are eight dominoes, each 1.5 times the last, and net worth is how far the fall has travelled.
import { paceAt } from '../../mission.js'

export const RATIO = 1.5
export const SMALLEST_M = 0.005 // the first domino, 5 mm tall, as in the classic demonstration
const DAY = 86_400_000
const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))

/* ---------- data to dominoes ---------- */

// How many dominoes are down, plus how far the next one is leaning (log scale between milestones).
export function frontOf(amount, marks, floor) {
  if (!(amount > floor)) return 0
  let lo = floor
  for (let i = 0; i < marks.length; i++) {
    if (amount < marks[i]) return i + (marks[i] > lo ? clamp(Math.log(amount / lo) / Math.log(marks[i] / lo), 0, 1) : 0)
    lo = Math.max(lo, marks[i])
  }
  return marks.length
}

// A fallen domino stays down: the front never drops below the milestones already reached.
export function restingFront(milestones, amount, floor) {
  const down = milestones.filter((x) => x.reached).length
  return Math.max(down, frontOf(amount ?? 0, milestones.map((x) => x.amount), floor))
}

// Net worth at a moment: recorded history up to the last snapshot, then the steady growth needed to hit the target.
export function amountAt(time, snaps, pace = paceAt) {
  const pts = snaps.filter((s) => s.amount > 0)
  if (!pts.length) return { amount: null, known: false }
  const at = (s) => +new Date(s.date), t = +time
  const last = pts.at(-1)
  if (t <= at(pts[0])) return { amount: pts[0].amount, known: true }
  if (t >= at(last)) {
    const v = pace(new Date(t), last)
    return { amount: Number.isFinite(v) ? Math.max(v, last.amount) : last.amount, known: t - at(last) < DAY }
  }
  const j = pts.findIndex((s) => at(s) > t), a = pts[j - 1], b = pts[j]
  const share = (t - at(a)) / (at(b) - at(a))
  return { amount: a.amount * (b.amount / a.amount) ** share, known: true }
}

// Progress as pips on a double six: never empty once started, never full until it is done.
export function pipsOf(progress, done) {
  if (done) return 12
  if (!(progress > 0)) return 0
  return clamp(Math.round((progress * 12) / 100), 1, 11)
}
export const halves = (pips) => [Math.min(6, pips), Math.max(0, pips - 6)]

// The order goals stand in a room: fallen first (oldest first), then the ones closest to going over.
// Returns at most `cap`, keeping up to three fallen ones so the push is always visible.
export function lineUp(items, cap = 12) {
  const down = items.filter((g) => g.done).sort((a, b) => (a.done_at || '').localeCompare(b.done_at || '') || a.id - b.id)
  const up = items.filter((g) => !g.done)
  if (up.length && 'progress' in up[0]) up.sort((a, b) => b.progress - a.progress || a.id - b.id)
  const keepDown = Math.min(down.length, Math.max(Math.min(3, cap - 1), cap - up.length))
  return [...(keepDown ? down.slice(-keepDown) : []), ...up.slice(0, cap - keepDown)]
}

// Snapshot dominoes: height follows the log of the amount, between 0.34 and 1.
export function heightsOf(amounts) {
  const logs = amounts.map((a) => Math.log(Math.max(a, 1)))
  const lo = Math.min(...logs), hi = Math.max(...logs)
  return logs.map((l) => (hi - lo < 1e-9 ? 0.7 : 0.34 + (0.66 * (l - lo)) / (hi - lo)))
}

export const daysLate = (due, now) => Math.max(1, Math.round((new Date(now) - new Date(due)) / DAY))
export const changeSince = (a, b) => (a > 0 ? b / a - 1 : null)

/* ---------- geometry: x runs along the line, y is up, z comes toward the viewer ---------- */

const YAW = (35 * Math.PI) / 180, TILT = (22 * Math.PI) / 180
const ca = Math.cos(YAW), sa = Math.sin(YAW), ce = Math.cos(TILT), se = Math.sin(TILT)
const LIGHT = [0.12, 0.62] // where the top of a 1-tall domino throws its shadow on the floor

// Orthographic, so every face is an exact affine image of a flat rectangle. Screen y points down.
export const proj = (x, y, z) => [x * ca + z * sa, -(y * ce + x * sa * se - z * ca * se)]

// Lay out dominoes of the given heights. thick, wide and gap are shares of each height.
export function layout(heights, { thick = 0.16, wide = 0.5, gap = 0.5 } = {}) {
  let x = 0
  return heights.map((h) => {
    const t = { x, h, t: h * thick, w: h * wide, gap: h * gap, a: 0 }
    x += t.t + t.gap
    return t
  })
}
export const chain = (n) => layout(Array.from({ length: n }, (_, i) => RATIO ** (i - 7)))

// The angle at which a domino first touches an upright neighbour.
export const touchAngle = (t) => Math.asin(clamp(t.gap / t.h, 0, 1))

// Angle of a fallen domino whose top corner rests on the back of the next one, itself at angle `phi`.
export function restOn(tile, next, phi) {
  const d = next.x + next.t - (tile.x + tile.t)
  return clamp(phi + Math.asin(clamp((d * Math.cos(phi) - next.t) / tile.h, -1, 1)), 0, Math.PI / 2)
}

// Pose a whole line. leans[i] is 1 for fallen, or 0..1 as a share of the way to touching the next one.
export function settle(tiles, leans) {
  const out = tiles.map((t) => ({ ...t }))
  for (let i = out.length - 1; i >= 0; i--) {
    const v = leans[i] ?? 0
    if (v >= 1) out[i].a = i + 1 < out.length ? restOn(out[i], out[i + 1], out[i + 1].a) : Math.PI / 2
    else out[i].a = v * (i + 1 < out.length ? touchAngle(out[i]) : Math.PI / 2)
  }
  return out
}
export const leansAt = (front, n) => Array.from({ length: n }, (_, i) => clamp(front - i, 0, 1))

// Point on a tile: u across the thickness from the pivot, v up its height, z across its width.
const at = (t, u, v, z) => {
  const s = Math.sin(t.a), c = Math.cos(t.a)
  return [t.x + t.t - u * c + v * s, u * s + v * c, z]
}
export const topOf = (t) => proj(...at(t, t.t / 2, t.h, 0))
export const baseOf = (t) => proj(t.x + t.t / 2, 0, 0)

// Visible faces as { m: [a, b, c, d, e, f], w, h }: a flat w by h rectangle plus the matrix that puts it in the scene.
export function faces(t) {
  const s = Math.sin(t.a), c = Math.cos(t.a)
  const right = proj(0, 0, 1), down = proj(-s, -c, 0), back = proj(c, -s, 0)
  const top = proj(...at(t, t.t, t.h, -t.w / 2)), near = proj(...at(t, t.t, t.h, t.w / 2)), foot = proj(...at(t, t.t, 0, -t.w / 2))
  const out = {
    pips: { m: [...right, ...down, ...top], w: t.w, h: t.h },
    spine: { m: [...back, ...down, ...near], w: t.t, h: t.h },
  }
  const end = c * se - s * sa * ce // which end of the domino faces us
  if (end > 0) out.cap = { m: [...right, ...back, ...top], w: t.w, h: t.t }
  else out.foot = { m: [...right, ...back, ...foot], w: t.w, h: t.t }
  return out
}

const corners = (t) => [0, t.t].flatMap((u) => [0, t.h].flatMap((v) => [-t.w / 2, t.w / 2].map((z) => at(t, u, v, z))))

// Convex hull (monotone chain), always wound the same way so overlapping shadows merge in one fill.
export function hull(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1])
  const cross = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
  const half = (list) => {
    const h = []
    for (const q of list) { while (h.length > 1 && cross(h.at(-2), h.at(-1), q) <= 0) h.pop(); h.push(q) }
    return h.slice(0, -1)
  }
  return [...half(p), ...half([...p].reverse())]
}
export const outline = (t) => hull(corners(t).map((p) => proj(...p)))
export const shadow = (t) => hull(corners(t).map(([x, y, z]) => proj(x + Math.max(0, y) * LIGHT[0], 0, z + Math.max(0, y) * LIGHT[1])))

export const inside = (poly, [x, y]) => {
  let hit = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [ax, ay] = poly[i], [bx, by] = poly[j]
    if (ay > y !== by > y && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) hit = !hit
  }
  return hit
}

export function bounds(polys) {
  const p = polys.flat(), xs = p.map((q) => q[0]), ys = p.map((q) => q[1])
  return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys) }
}

/* ---------- pips ---------- */

const SPOTS = {
  0: [], 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]],
  5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]],
}
// Pip centres in a unit square.
export const pipSpots = (n) => SPOTS[n].map(([x, y]) => [0.25 + x * 0.25, 0.25 + y * 0.25])
export const MILESTONE_PIPS = [[0, 1], [1, 1], [1, 2], [2, 2], [3, 3], [4, 4], [5, 5], [6, 6]]

/* ---------- numerals built from fallen dominoes: 5 by 7, one tile per cell ---------- */

const G = {
  0: '01110 10001 10001 10001 10001 10001 01110', 1: '00100 01100 00100 00100 00100 00100 01110',
  2: '01110 10001 00001 00110 01000 10000 11111', 3: '01110 10001 00001 00110 00001 10001 01110',
  4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
  6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000',
  8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100',
  $: '00100 01111 10100 01110 00101 11110 00100', '€': '00110 01001 11100 01000 11100 01001 00110',
  '£': '00110 01001 01000 11100 01000 01000 11111', '¥': '10001 01010 11111 00100 11111 00100 00100',
  '₹': '11111 00010 11111 00010 11100 01000 00100',
  ',': '00 00 00 00 01 01 10', '.': '0 0 0 0 0 0 1', "'": '1 1 0 0 0 0 0', '’': '1 1 0 0 0 0 0',
  '(': '01 10 10 10 10 10 01', ')': '10 01 01 01 01 01 10', '-': '000 000 000 111 000 000 000', ' ': '00 00 00 00 00 00 00',
}
// Returns { cols, cells: [[col, row]], text: [[col, char]] }; characters without a glyph come back as text.
export function mosaic(str) {
  const cells = [], text = []
  let col = 0
  for (const raw of String(str)) {
    const ch = /\s/.test(raw) ? ' ' : raw
    const glyph = G[ch]?.split(' ')
    if (!glyph) { text.push([col, ch]); col += 6; continue }
    glyph.forEach((row, r) => [...row].forEach((v, c) => { if (v === '1') cells.push([col + c, r]) }))
    col += glyph[0].length + 1
  }
  return { cols: Math.max(1, col - 1), cells, text }
}
