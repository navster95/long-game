// Pure helpers for the Olympus skin. Everything here is derived from existing data.
import { MILESTONE_AMOUNTS as A } from '../../derive.js'
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

// The ascent is a log scale: the floor is the shore, the target the summit.
import { MISSION } from '../../mission.js'
import { FLOOR } from '../../derive.js'
export { FLOOR }
export const TOP = MISSION.target
export const climbFrac = (amount) => (amount > 0 ? clamp((Math.log10(amount) - Math.log10(FLOOR)) / (Math.log10(TOP) - Math.log10(FLOOR))) : 0)

export const W = 900
export const H = 560
// Winding mountain path, shore to summit, in SVG user units.
const WAYPOINTS = [[96, 492], [236, 478], [372, 462], [318, 420], [440, 392], [600, 384], [690, 348], [560, 318], [452, 286], [588, 254], [650, 218], [548, 188], [506, 150], [586, 118], [560, 84]]

// Catmull-Rom through the waypoints, sampled densely so position-by-fraction is arc-length true.
function sample(pts, seg = 16) {
  const out = []
  for (let i = 0; i < pts.length - 1; i++) {
    const [p0, p1, p2, p3] = [pts[Math.max(0, i - 1)], pts[i], pts[i + 1], pts[Math.min(pts.length - 1, i + 2)]]
    for (let s = 0; s < seg; s++) {
      const t = s / seg, t2 = t * t, t3 = t2 * t
      out.push([0, 1].map((k) => 0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3)))
    }
  }
  out.push(pts.at(-1))
  return out
}
export const TRAIL = sample(WAYPOINTS)
const CUM = TRAIL.reduce((a, p, i) => (a.push(i ? a[i - 1] + Math.hypot(p[0] - TRAIL[i - 1][0], p[1] - TRAIL[i - 1][1]) : 0), a), [])
export const TRAIL_LEN = CUM.at(-1)
export const trailPath = (upTo = 1) => {
  const end = clamp(upTo) * TRAIL_LEN
  const pts = TRAIL.filter((_, i) => CUM[i] <= end)
  const p = pointAt(upTo)
  return `M${[...pts, [p.x, p.y]].map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`
}
export function pointAt(f) {
  const d = clamp(f) * TRAIL_LEN
  let i = CUM.findIndex((c) => c >= d)
  if (i <= 0) return { x: TRAIL[0][0], y: TRAIL[0][1] }
  const t = (d - CUM[i - 1]) / (CUM[i] - CUM[i - 1] || 1)
  return { x: TRAIL[i - 1][0] + (TRAIL[i][0] - TRAIL[i - 1][0]) * t, y: TRAIL[i - 1][1] + (TRAIL[i][1] - TRAIL[i - 1][1]) * t }
}

// Eight shrines, one per milestone, each dedicated to a virtue.
export const SHRINES = [
  { amount: A[0], name: 'Shrine of the First Coin', virtue: 'Beginnings' },
  { amount: A[1], name: 'Altar of the Steady Hearth', virtue: 'Constancy' },
  { amount: A[2], name: 'Stoa of the Patient Hand', virtue: 'Patience' },
  { amount: A[3], name: 'Shrine of the Far-Sighted Owl', virtue: 'Foresight' },
  { amount: A[4], name: 'Temple of Golden Fortune', virtue: 'Abundance' },
  { amount: A[5], name: 'Sanctuary of the Unyielding', virtue: 'Endurance' },
  { amount: A[6], name: 'Temple of the Radiant Dawn', virtue: 'Mastery' },
  { amount: A[7], name: 'Temple of the Summit', virtue: 'Glory' },
]

// "The oracle speaks": pace in words plus a glyph name.
export function oracle(pace) {
  if (pace.status === 'ahead') return { word: 'FAVORED', glyph: 'sun', line: 'The gods smile: you walk ahead of the required pace.' }
  if (pace.status === 'behind') return { word: 'TESTED', glyph: 'bolt', line: 'The gods test you: you trail the required pace.' }
  if (pace.status === 'baseline') return { word: 'BALANCED', glyph: 'scales', line: 'Your first step is set. The scales hang level.' }
  return { word: 'SILENT', glyph: 'scales', line: 'The oracle is silent until you log a snapshot.' }
}

// The Fates' thread: share of the whole thread (elapsed + remaining) that is still unspun, and its length at 1 cm a day.
export const threadFrac = (daysLeft, daysElapsed) => (daysLeft > 0 ? daysLeft / (daysLeft + Math.max(0, daysElapsed)) : 0)
export const threadMeters = (days) => days / 100

export const LABORS = {
  learn: { plain: 'Learn', name: 'Wisdom', icon: 'owl', blurb: "Athena's craft: study, skill, insight.", cssVar: 'var(--learn)' },
  apply: { plain: 'Apply', name: 'Strength', icon: 'club', blurb: 'The labors of Heracles: put it to work.', cssVar: 'var(--apply)' },
  side: { plain: 'Side Quests', name: 'Odyssey', icon: 'ship', blurb: 'Detours over the wine-dark sea.', cssVar: 'var(--side)' },
}

export const fillPct = (g) => (g.done ? 100 : clamp(Number(g.progress) || 0, 0, 100))
