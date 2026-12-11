// Pure Storm Avenger logic: everything is derived from existing data, nothing is stored.
import { MISSION } from '../../mission.js'
import { MILESTONE_AMOUNTS as A, FLOOR } from '../../derive.js'
export const POWER_LO = FLOOR // the bolt starts charging at the floor and is full at the target
export const POWER_HI = MISSION.target

export const SEALS = [
  { amount: A[0], name: 'First Spark' },
  { amount: A[1], name: 'Gathering Clouds' },
  { amount: A[2], name: 'Rolling Thunder' },
  { amount: A[3], name: 'Rising Tempest' },
  { amount: A[4], name: 'Storm Surge' },
  { amount: A[5], name: 'Skybreaker' },
  { amount: A[6], name: 'Tempest Crown' },
  { amount: A[7], name: 'Eye of the Storm' },
]
export const sealName = (amount) => SEALS.find((s) => s.amount === amount)?.name ?? ''
// Highest seal an amount has reached, or null.
export const sealFor = (amount) => [...SEALS].reverse().find((s) => amount >= s.amount) ?? null

export const VOWS = {
  learn: { name: 'Insight', plain: 'Learn', blurb: 'Sharpen the mind in the quiet between thunderclaps.' },
  apply: { name: 'Precision', plain: 'Apply', blurb: 'One clean cut. Turn what you know into what you do.' },
  side: { name: 'Wandering', plain: 'Side Quests', blurb: 'Detours off the lone road that make the journey yours.' },
}

// Bolt charge 0..1 on a log scale between POWER_LO and POWER_HI.
export function powerFill(amount) {
  if (!(amount > POWER_LO)) return 0
  const f = (Math.log10(Math.min(amount, POWER_HI)) - Math.log10(POWER_LO)) / (Math.log10(POWER_HI) - Math.log10(POWER_LO))
  return Math.round(f * 1000) / 1000
}

// Resolve = pace in words plus a glyph name, never colour alone.
export function resolve(pace) {
  if (pace.status === 'none') return { key: 'none', label: 'UNSPOKEN', glyph: 'dash', line: 'No reading yet. Log your power to begin.' }
  if (pace.status === 'baseline') return { key: 'controlled', label: 'CONTROLLED', glyph: 'hex', line: 'Baseline set. The race begins.' }
  if (pace.status === 'ahead') return { key: 'relentless', label: 'RELENTLESS', glyph: 'bolt', line: 'Ahead of the required pace.' }
  const gap = -pace.diff / pace.expected
  if (gap < 0.15) return { key: 'controlled', label: 'CONTROLLED', glyph: 'hex', line: 'Just behind the required pace. Hold the line.' }
  return { key: 'clouded', label: 'CLOUDED', glyph: 'cloud', line: 'Well behind the required pace. Clear the sky.' }
}

// The rival's progress line is the required pace. f is its place on the bolt (0..1) or null.
export function rival(pace) {
  if (pace.status === 'none') return { f: null, msg: 'Your rival waits in the dark.', gap: 0 }
  if (pace.status === 'baseline') return { f: powerFill(pace.expected), msg: 'Your rival stands level with you at the start.', gap: 0 }
  if (pace.status === 'ahead') return { f: powerFill(pace.expected), msg: "You've overtaken your rival.", gap: pace.diff }
  return { f: powerFill(pace.expected), msg: 'Your rival leads. Close the gap.', gap: pace.diff }
}

export const daysLate = (due, now = new Date()) => Math.max(1, Math.floor((now - new Date(`${due}T23:59:59`)) / 86_400_000) + 1)
export const fmtDate = (d) => new Date(`${d.slice(0, 10)}T12:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })

// Deterministic scatter vectors for the crow flock (dx, dy in px, rotation-free so it stays transform-only).
export function crowVectors(n = 9) {
  return Array.from({ length: n }, (_, i) => {
    const a = (-0.95 + (i / (n - 1)) * 1.9) * Math.PI / 1.1 - Math.PI / 2
    const r = 150 + ((i * 53) % 90)
    return { dx: Math.round(Math.cos(a) * r), dy: Math.round(Math.sin(a) * r * 0.8), delay: (i % 3) * 40 }
  })
}

// Zigzag filament path across a 100x10 box, used for the thin vow meters.
export const FILAMENT = (() => {
  const ys = [5, 1.5, 8, 2.5, 7, 1.5, 8.5, 3, 6.5, 2]
  let d = 'M0 5'
  for (let x = 4, i = 0; x < 100; x += 4, i++) d += ` L${x} ${ys[i % ys.length]}`
  return `${d} L100 5`
})()
