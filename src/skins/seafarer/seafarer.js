// Pure Grand Voyage logic: everything is derived from existing data, nothing is stored.
// The chart is 1000x480. Islands are the 8 milestones; the ship sails a quadratic-bezier route on a log scale.
import { MILESTONE_AMOUNTS as A, FLOOR } from '../../derive.js'
export const START = { amount: FLOOR, name: 'Home Harbor', x: 76, y: 410 }
export const ISLANDS = [
  { amount: A[0], name: 'Driftwood Cove', x: 140, y: 330 },
  { amount: A[1], name: 'Tidepool Isle', x: 235, y: 215 },
  { amount: A[2], name: 'Lantern Key', x: 350, y: 345 },
  { amount: A[3], name: 'Coral Crown', x: 465, y: 215 },
  { amount: A[4], name: 'Sunrise Atoll', x: 580, y: 345 },
  { amount: A[5], name: "Whale's Rest", x: 695, y: 215 },
  { amount: A[6], name: 'Starfall Reef', x: 800, y: 330 },
  { amount: A[7], name: "Horizon's End", x: 900, y: 150 },
]
export const CHART = { w: 1000, h: 480 }
const STOPS = [START, ...ISLANDS]

// Control point bows the leg sideways, alternating, so the dotted route winds like a hand-drawn course.
function leg(i) {
  const a = STOPS[i], b = STOPS[i + 1]
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1
  const bow = (i % 2 ? 1 : -1) * 34
  return { a, b, c: { x: (a.x + b.x) / 2 - (dy / len) * bow, y: (a.y + b.y) / 2 + (dx / len) * bow } }
}
function at(i, t) {
  const { a, b, c } = leg(i), u = 1 - t
  return {
    x: u * u * a.x + 2 * u * t * c.x + t * t * b.x,
    y: u * u * a.y + 2 * u * t * c.y + t * t * b.y,
    angle: (Math.atan2(2 * u * (c.y - a.y) + 2 * t * (b.y - c.y), 2 * u * (c.x - a.x) + 2 * t * (b.x - c.x)) * 180) / Math.PI,
  }
}
export const legPath = (i) => { const { a, b, c } = leg(i); return `M${a.x} ${a.y}Q${c.x} ${c.y} ${b.x} ${b.y}` }
export const LEGS = ISLANDS.length

// Ship position for a net worth. Below the floor it stays in harbour; at/after the target it sits at the last island.
export function shipPos(amount) {
  const v = Math.max(Number(amount) || 0, START.amount)
  let i = STOPS.findIndex((s, k) => k < STOPS.length - 1 && v < STOPS[k + 1].amount)
  if (i < 0) return { leg: LEGS - 1, ...at(LEGS - 1, 1) }
  const t = (Math.log(v) - Math.log(STOPS[i].amount)) / (Math.log(STOPS[i + 1].amount) - Math.log(STOPS[i].amount))
  return { leg: i, ...at(i, t) }
}

// Winds: words and a glyph, never colour alone.
export function winds(pace) {
  if (pace.status === 'none') return { key: 'none', label: 'UNCHARTED', glyph: 'compass' }
  if (pace.status === 'baseline') return { key: 'steady', label: 'STEADY', glyph: 'wind' }
  if (pace.status === 'ahead') return { key: 'fair', label: 'FAIR', glyph: 'sun' }
  return -pace.diff / pace.expected < 0.1 ? { key: 'steady', label: 'STEADY', glyph: 'wind' } : { key: 'becalmed', label: 'BECALMED', glyph: 'calm' }
}

// Three rings of the bell within `gap` ms of each other fire the wave. Returns the next state.
export function ring(state, now, gap = 1500) {
  const n = now - state.t > gap ? 1 : state.n + 1
  return n >= 3 ? { n: 0, t: now, fired: true } : { n, t: now, fired: false }
}

// Tiny deterministic scatter for the LAND HO! gulls and spray.
export const scatter = (i, n) => {
  const a = (i / n) * Math.PI * 2 + (i % 2) * 0.4
  const r = 90 + ((i * 37) % 70)
  return { dx: Math.round(Math.cos(a) * r * 1.5), dy: Math.round(Math.sin(a) * r - 40) }
}
