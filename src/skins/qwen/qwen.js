// Deep Time: pure logic mapping the mission onto geological strata. No React, no DOM.
import { MISSION, money } from '../../mission.js'
import { MILESTONE_AMOUNTS, FLOOR } from '../../derive.js'

// How many taps on the buried fossil wake the easter egg.
export const EGG_TAPS = 3

// Eight strata, base to capstone: each milestone is a layer of geological time.
export const STRATA = [
  { key: 'basalt', period: 'Hadean', rock: 'Impact Basalt', fossil: null, fact: 'Cooling crust over a molten beginning' },
  { key: 'iron', period: 'Archean', rock: 'Banded Iron', fossil: 'stromatolite', fact: 'The oldest living structures on Earth' },
  { key: 'redbed', period: 'Proterozoic', rock: 'Red Bed Sandstone', fossil: 'ripple', fact: 'Tides recorded in stone' },
  { key: 'shale', period: 'Cambrian', rock: 'Burgess Shale', fossil: 'trilobite', fact: 'The first arms, eyes and shells' },
  { key: 'limestone', period: 'Jurassic', rock: 'Ammonite Limestone', fossil: 'ammonite', fact: 'Coiled navigators of a warm sea' },
  { key: 'chalk', period: 'Cretaceous', rock: 'Chalk', fossil: 'urchin', fact: 'A white cliff written in shells' },
  { key: 'oil', period: 'Paleogene', rock: 'Oil Shale', fossil: 'fern', fact: 'Patient pressure becomes fuel' },
  { key: 'alluvium', period: 'Quaternary', rock: 'Alluvium', fossil: 'footprint', fact: 'The epoch that is paying attention: you' },
]

const clamp01 = (t) => Math.min(1, Math.max(0, t))

// Log-scale depth of an amount through the column: 0 at the floor (FLOOR), 1 at the target.
export function depthOf(amount) {
  if (!(amount > 0)) return 0
  const t = (Math.log(Math.max(amount, FLOOR)) - Math.log(FLOOR)) / (Math.log(MISSION.target) - Math.log(FLOOR))
  return clamp01(t)
}

// Index of the highest milestone reached by `amount`, or -1 below the first.
export function bandIndex(amount) {
  if (!(amount > 0)) return -1
  let k = -1
  for (let i = 0; i < MILESTONE_AMOUNTS.length; i += 1) if (amount >= MILESTONE_AMOUNTS[i]) k = i
  return k
}

// Log-scale fill (0..1) of the band the amount sits in, for the in-band meter.
export function bandFill(amount) {
  if (!(amount > 0)) return 0
  if (amount >= MISSION.target) return 1
  const k = bandIndex(amount)
  const lo = k < 0 ? FLOOR : MILESTONE_AMOUNTS[k]
  const hi = k < 0 ? MILESTONE_AMOUNTS[0] : MILESTONE_AMOUNTS[k + 1]
  const t = (Math.log(amount) - Math.log(lo)) / (Math.log(hi) - Math.log(lo))
  return clamp01(t)
}

// The eight bands with their reached state, ready to draw. `current` is the band holding the latest amount.
export function columnState(m) {
  const amount = m.latest?.amount ?? 0
  const k = bandIndex(amount)
  return STRATA.map((s, i) => ({
    ...s,
    amount: MILESTONE_AMOUNTS[i],
    reached: !!m.milestones[i]?.reached,
    date: m.milestones[i]?.date ?? null,
    current: i === k,
  }))
}

// Growth between two consecutive snapshots: null when there is no positive baseline.
export function growthSince(prev, next) {
  return prev > 0 ? next / prev - 1 : null
}

// The pace curve, in words.
export function pacePhrase(pace) {
  switch (pace.status) {
    case 'none': return { status: 'none', word: 'No core sample', detail: 'The column waits for its first deposit.' }
    case 'baseline': return { status: 'baseline', word: 'First deposit', detail: 'One stratum laid; the pace curve begins here.' }
    case 'ahead': return { status: 'ahead', word: 'Ahead of the curve', detail: `${money(Math.abs(pace.diff ?? 0))} of extra sediment.` }
    default: return { status: 'behind', word: 'Behind the curve', detail: `${money(Math.abs(pace.diff ?? 0))} of sediment short.` }
  }
}

// The countdown, in words: raw days and a human split of years and days.
export function countdownPhrase(c) {
  const yrs = `${c.years} year${c.years === 1 ? '' : 's'} and ${c.restDays} day${c.restDays === 1 ? '' : 's'} of deep time remain`
  return { days: `${c.days.toLocaleString()} days`, rest: yrs }
}

// The yearly climb still required, in words, or null before there is anything to grow from.
export function growthPhrase(rg) {
  if (rg == null) return 'Not yet known — the column awaits its first deposit.'
  return `A patient climb every year until ${MISSION.deadline.slice(0, 4)}`
}