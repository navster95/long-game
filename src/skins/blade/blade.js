// Pure helpers for Way of the Blade. Everything is derived from existing mission data.
import { MILESTONE_AMOUNTS as A, FLOOR, today } from '../../derive.js'

export const RANKS = [
  { amount: A[0], name: 'First Cut', seal: '一' },
  { amount: A[1], name: 'Steady Hand', seal: '二' },
  { amount: A[2], name: 'Keen Edge', seal: '三' },
  { amount: A[3], name: 'Iron Stance', seal: '四' },
  { amount: A[4], name: 'Still Water', seal: '五' },
  { amount: A[5], name: 'Blade Master', seal: '六' },
  { amount: A[6], name: 'Grand Master', seal: '七' },
  { amount: A[7], name: 'Sword Saint', seal: '八' },
]
export const NOVICE = 'Novice'
const BASE = FLOOR

export const DISCIPLINES = {
  learn: { name: 'Study', plain: 'Learn', glyph: '学', blurb: 'Scrolls and lessons. Sharpen the mind before the steel.' },
  apply: { name: 'Practice', plain: 'Apply', glyph: '練', blurb: 'Kata repeated until they are no longer thought. Put the lessons to work.' },
  side: { name: 'Wandering', plain: 'Side Quests', glyph: '旅', blurb: 'The long road beside the road. Detours make the swordsman.' },
}

export const SPIRIT = {
  ahead: { word: 'UNBROKEN', glyph: '◆' },
  baseline: { word: 'FOCUSED', glyph: '◇' },
  behind: { word: 'WAVERING', glyph: '≈' },
  none: { word: 'AT REST', glyph: '○' },
}

// Position along the mountain path, 0 = the trailhead, 1..8 = the eight ranks. Log scale between ranks.
export function climb(amount) {
  if (!(amount > BASE)) return 0
  const marks = [BASE, ...RANKS.map((r) => r.amount)]
  for (let i = 0; i < 8; i++) {
    if (amount <= marks[i + 1]) return i + Math.log(amount / marks[i]) / Math.log(marks[i + 1] / marks[i])
  }
  return 8
}
export const rankIndex = (amount) => RANKS.filter((r) => amount >= r.amount).length // 0..8
export const rankName = (amount) => (rankIndex(amount) ? RANKS[rankIndex(amount) - 1].name : NOVICE)

// Waypoints in a 1000x560 box; [x, y, label side].
export const VW = 1000, VH = 560
export const WAYPOINTS = [[90, 506, 'r'], [330, 484, 'r'], [575, 458, 'r'], [740, 404, 'l'], [560, 342, 'l'], [330, 298, 'l'], [470, 232, 'r'], [690, 190, 'l'], [806, 138, 'l']]

// Catmull-Rom spline through the waypoints, evaluated as cubic beziers so the figure sits exactly on the drawn path.
export function pointAt(c, pts = WAYPOINTS) {
  const n = pts.length - 1
  const k = Math.min(n - 1, Math.max(0, Math.floor(c)))
  const t = Math.min(1, Math.max(0, c - k))
  const P = (i) => pts[Math.min(n, Math.max(0, i))]
  const [p0, p1, p2, p3] = [P(k - 1), P(k), P(k + 1), P(k + 2)]
  return [0, 1].map((a) => {
    const c1 = p1[a] + (p2[a] - p0[a]) / 6, c2 = p2[a] - (p3[a] - p1[a]) / 6, u = 1 - t
    return u ** 3 * p1[a] + 3 * u * u * t * c1 + 3 * u * t * t * c2 + t ** 3 * p2[a]
  })
}
export function samplePath(from, to, step = 0.1) {
  const out = []
  for (let c = from; c < to; c += step) out.push(pointAt(c))
  out.push(pointAt(to))
  return 'M' + out.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')
}

export const daysLate = (due) => Math.max(1, Math.floor((new Date(`${today()}T00:00:00Z`) - new Date(`${due}T00:00:00Z`)) / 86_400_000))
export const fmtDate = (iso) => new Date(`${iso.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
export const isOverdue = (g) => !g.done && !!g.due && g.due < today()
