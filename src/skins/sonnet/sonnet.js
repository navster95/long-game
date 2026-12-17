// Pure logic for "Deep Strata": money becomes sediment, milestones become rock layers, goals become cores.
import { MILESTONE_AMOUNTS } from '../../derive.js'

export const LAYER_H = 40
export const BASE_Y = 330
export const X0 = 36
export const X1 = 564
export const LAYER_NAMES = ['Bedrock', 'Silt', 'Clay', 'Sandstone', 'Limestone', 'Chalk', 'Marble', 'Summit']

export const MINERALS = {
  learn: { name: 'Sedimentary', verb: 'settles', note: 'Learning lays down slowly, grain by grain.' },
  apply: { name: 'Igneous', verb: 'is forged', note: 'Applied work is made under heat and pressure.' },
  side: { name: 'Metamorphic', verb: 'transforms', note: 'Detours change the stone you are made of.' },
}
export const mineralOf = (cat) => MINERALS[cat] ?? MINERALS.side

const clamp = (v, lo = 0, hi = 1) => Math.min(hi, Math.max(lo, v))

// How full each of the 8 layers is (0..1), on a log scale: layer i spans the previous milestone up to its own.
export function layerFills(amount, amounts = MILESTONE_AMOUNTS) {
  const a = amount > 0 ? amount : 0
  return amounts.map((hi, i) => {
    const lo = i === 0 ? hi / 10 : amounts[i - 1]
    if (a <= lo) return 0
    if (a >= hi) return 1
    return clamp((Math.log(a) - Math.log(lo)) / (Math.log(hi) - Math.log(lo)))
  })
}

// Total depth in layers (0..8), used to place the surveyor on the surface.
export const depthOf = (amount, amounts) => layerFills(amount, amounts).reduce((s, f) => s + f, 0)

export const layerBox = (i) => ({ top: BASE_Y - (i + 1) * LAYER_H, bottom: BASE_Y - i * LAYER_H })

// Deterministic wavy edge so strata look hand-drawn but never change between renders.
export const waveY = (i, x) => Math.round((Math.sin(x * 0.031 + i * 1.7) * 3 + Math.sin(x * 0.083 + i * 0.9) * 1.6) * 10) / 10

export function edgePoints(i, y, x0 = X0, x1 = X1, step = 22) {
  const pts = []
  for (let x = x0; x < x1; x += step) pts.push([x, Math.round((y + waveY(i, x)) * 10) / 10])
  pts.push([x1, Math.round((y + waveY(i, x1)) * 10) / 10])
  return pts
}

const line = (pts) => pts.map(([x, y], k) => `${k ? 'L' : 'M'}${x} ${y}`).join('')

// Body path for layer i filled to `frac`: wavy top edge, flat bottom.
export function layerPath(i, frac) {
  if (!(frac > 0)) return ''
  const { bottom } = layerBox(i)
  const top = bottom - frac * LAYER_H
  const pts = edgePoints(i, top)
  return `${line(pts)}L${X1} ${bottom}L${X0} ${bottom}Z`
}

export const surfacePath = (amount, amounts) => {
  const d = depthOf(amount, amounts)
  return line(edgePoints(9, BASE_Y - d * LAYER_H - 0.5))
}
export const surfaceY = (amount, amounts) => BASE_Y - depthOf(amount, amounts) * LAYER_H

// Ten slices per core sample; a done goal is a full core.
export const coreSlices = (g) => (g.done ? 10 : clamp(Math.floor((g.progress || 0) / 10), 0, 10))

// 'ahead' | 'behind' | 'blank' | 'future' for one yearly varve band.
export function varveState(t) {
  if (t.isFuture) return 'future'
  if (t.actual == null || t.pace == null) return 'blank'
  return t.actual >= t.pace ? 'ahead' : 'behind'
}

export function paceLine(pace, fmt) {
  if (pace.status === 'none') return 'No core drilled yet'
  if (pace.status === 'baseline') return 'Baseline laid. Drill again to measure the rate'
  const d = fmt(Math.abs(pace.diff))
  return pace.status === 'ahead' ? `${d} of extra sediment above the line` : `${d} of sediment missing below the line`
}

export function dueNote(g, todayIso) {
  if (g.done) return 'catalogued'
  if (!g.due) return 'no deadline'
  const days = Math.round((new Date(`${g.due}T00:00:00Z`) - new Date(`${todayIso}T00:00:00Z`)) / 86_400_000)
  if (days < 0) return `${-days}d late`
  if (days === 0) return 'due today'
  return `due in ${days}d`
}

export const EGG_TAPS = 3
export const eggLine = (years) =>
  `Trilobites held the seabed for 270 million years. You asked for ${years} ${years === 1 ? 'year' : 'years'}. Patience is only geology at human speed.`
