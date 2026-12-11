// Pure helpers for the Botanical Garden skin: everything is derived from existing data.
import { MILESTONE_AMOUNTS as A, FLOOR } from '../../derive.js'
export const BEDS = {
  learn: { plain: 'Learn', name: 'Herb Garden', word: 'knowledge', blurb: 'Herbs for the mind: skills and knowledge to absorb.' },
  apply: { plain: 'Apply', name: 'Kitchen Garden', word: 'harvest', blurb: 'The kitchen garden: put what you learned to work.' },
  side: { plain: 'Side Quests', name: 'Wildflower Meadow', word: 'joy', blurb: 'The meadow: detours that make the journey.' },
}

export const FLOWERS = [
  { name: 'Snowdrop', amount: A[0] }, { name: 'Sweet Pea', amount: A[1] }, { name: 'Ranunculus', amount: A[2] },
  { name: 'Peony', amount: A[3] }, { name: 'Garden Rose', amount: A[4] }, { name: 'Magnolia', amount: A[5] },
  { name: 'Orchid', amount: A[6] }, { name: 'Heirloom Garden', amount: A[7] },
]

// seed (0%), sprout (1-39%), bud (40-99%), bloom (done).
export const stageOf = (g) => (g.done ? 'bloom' : g.progress <= 0 ? 'seed' : g.progress < 40 ? 'sprout' : 'bud')
export const STAGE_WORD = { seed: 'Seed', sprout: 'Sprout', bud: 'Bud', bloom: 'In bloom' }

// Season = pace in garden words. Far behind (over 25% under the curve) reads as dormant.
export function seasonOf(pace) {
  if (pace.status === 'ahead') return { key: 'flourishing', word: 'FLOURISHING' }
  if (pace.status === 'baseline') return { key: 'growing', word: 'GROWING' }
  if (pace.status === 'behind') return pace.diff / pace.expected < -0.25 ? { key: 'dormant', word: 'DORMANT' } : { key: 'growing', word: 'GROWING' }
  return { key: 'dormant', word: 'DORMANT' }
}

// Milestone state: reached = bloom, first unreached = bud, the one after = sprout, the rest = seeds.
export function flowerStates(milestones) {
  const next = milestones.findIndex((x) => !x.reached)
  return milestones.map((x, i) => (x.reached ? 'bloom' : i === next ? 'bud' : i === next + 1 ? 'sprout' : 'seed'))
}

// Position along the plate in column units 0..8 (flower i is centred at i + 0.5), log scale between milestones.
export function colPos(amount, amounts = FLOWERS.map((f) => f.amount)) {
  const lg = Math.log10
  if (!(amount > FLOOR)) return 0
  if (amount <= amounts[0]) return (0.5 * (lg(amount) - lg(FLOOR))) / (lg(amounts[0]) - lg(FLOOR))
  for (let i = 0; i < amounts.length - 1; i++)
    if (amount <= amounts[i + 1]) return i + 0.5 + (lg(amount) - lg(amounts[i])) / (lg(amounts[i + 1]) - lg(amounts[i]))
  return amounts.length - 0.5
}

// The trellis vine: a gently rising wave across a 1000-wide plate. Returns y for any x.
export const vineY = (x) => 268 - 170 * (x / 1000) + 9 * Math.sin(x / 26)
export function vinePoints(toX, step = 8) {
  const pts = []
  for (let x = 0; x < toX; x += step) pts.push([x, vineY(x)])
  pts.push([toX, vineY(toX)])
  return pts
}

export const daysLate = (due, todayIso) => Math.max(1, Math.round((new Date(`${todayIso}T00:00`) - new Date(`${due}T00:00`)) / 86_400_000))
export const growthSince = (prev, cur) => (prev > 0 ? cur / prev - 1 : null)
