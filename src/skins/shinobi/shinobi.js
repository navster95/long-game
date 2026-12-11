// Pure helpers for the Hidden Village skin: rank ladder, log-scale leap, resolve words, mission grades.
import { MILESTONE_AMOUNTS as A, FLOOR as F } from '../../derive.js'
export const FLOOR = F // at or below this the hero stands at the village gate

export const RANKS = [
  { amount: A[0], name: 'Academy Rookie' },
  { amount: A[1], name: 'Rooftop Runner' },
  { amount: A[2], name: 'Wind Scout' },
  { amount: A[3], name: 'Shadow Adept' },
  { amount: A[4], name: 'Lantern Captain' },
  { amount: A[5], name: 'Cliff Warden' },
  { amount: A[6], name: 'Council Elder' },
  { amount: A[7], name: 'Village Guardian' },
]
const STOPS = [FLOOR, ...RANKS.map((r) => r.amount)]

// 0 = village gate, k = standing on rooftop k (1..8). Log-scaled between neighbouring stops.
export function climb(amount) {
  if (!(amount > FLOOR)) return 0
  if (amount >= STOPS.at(-1)) return STOPS.length - 1
  let i = 0
  while (STOPS[i + 1] <= amount) i++
  return i + Math.log(amount / STOPS[i]) / Math.log(STOPS[i + 1] / STOPS[i])
}

// Panorama geometry in a 1000x400 viewBox.
export const roofX = (i) => 80 + i * 92
export const roofY = (i) => 332 - i * 27
const ANCHORS = [{ x: 22, y: 350 }, ...RANKS.map((_, i) => ({ x: roofX(i), y: roofY(i) - 18 }))]
export function heroPos(amount) {
  const c = climb(amount), i = Math.min(Math.floor(c), ANCHORS.length - 2), f = c - i
  const a = ANCHORS[i], b = ANCHORS[i + 1]
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f - Math.sin(Math.PI * f) * 34 }
}
// The rank you hold (highest reached) and the next one to leap for.
export function rankNow(milestones) {
  const n = milestones.filter((x) => x.reached).length
  return { held: n ? RANKS[n - 1] : null, next: RANKS[n] ?? null, index: n }
}

export function resolve(pace) {
  if (pace.status === 'behind') return { word: 'TESTED', glyph: '⚑', line: 'Behind the pace. Dig in and leap again.' }
  if (pace.status === 'ahead' && pace.diff >= pace.expected * 0.1) return { word: 'UNSTOPPABLE', glyph: '★', line: 'Well ahead of the pace.' }
  if (pace.status === 'ahead' || pace.status === 'baseline') return { word: 'STEADY', glyph: '●', line: pace.status === 'baseline' ? 'First step taken. The pace is set.' : 'Right on the pace.' }
  return { word: 'AWAITING', glyph: '○', line: 'No snapshot yet.' }
}

// Mission grade from progress: A is a finished mission, E has barely begun.
export function grade(g) {
  if (g.done) return 'A'
  return g.progress >= 75 ? 'B' : g.progress >= 50 ? 'C' : g.progress >= 25 ? 'D' : 'E'
}
export const daysLate = (due, now = new Date()) => Math.max(1, Math.floor((now - new Date(`${due}T23:59:59`)) / 86_400_000) + 1)
export const fmtDate = (d) => new Date(`${d}T12:00:00`).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
export const ZONES = {
  learn: { name: 'Scroll Study' },
  apply: { name: 'Training Yard' },
  side: { name: 'Missions' },
}
