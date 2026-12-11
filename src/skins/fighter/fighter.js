// Derived arcade-fighter numbers. Pure functions, nothing is stored.
import { MISSION } from '../../mission.js'
import { FLOOR } from '../../derive.js'
export { FLOOR }
export const TARGET = MISSION.target

// Log scale from FLOOR to the target: compounding reads as steady damage instead of a hockey stick.
export const youPower = (amount, target = TARGET) =>
  amount > FLOOR ? Math.min(1, Math.log(amount / FLOOR) / Math.log(target / FLOOR)) : 0
export const bossHp = (amount, target = TARGET) => 1 - youPower(amount, target)

export function superMeter(pace) {
  if (pace.status === 'ahead') return { key: 'max', label: 'MAX', glyph: '★', level: 3 }
  if (pace.status === 'baseline') return { key: 'charging', label: 'CHARGING', glyph: '▲', level: 2 }
  if (pace.status === 'behind') {
    const ratio = (pace.expected + pace.diff) / pace.expected
    return ratio >= 0.8 ? { key: 'charging', label: 'CHARGING', glyph: '▲', level: 2 } : { key: 'low', label: 'LOW', glyph: '▼', level: 1 }
  }
  return { key: 'off', label: 'NO DATA', glyph: '–', level: 0 }
}

export const STAGE_NAMES = ['Neon Alley', 'Rooftop Rumble', 'Harbor Crane Yard', 'Magma Foundry', 'Skyline Dice Palace', 'Orbit Dock', 'Crystal Reef', "The Titan's Keep"]

// Stage ladder from derived milestones. `current` is the first stage not yet cleared.
export function stageList(milestones, latest) {
  const cur = milestones.findIndex((x) => !x.reached)
  return milestones.map((x, i) => ({ ...x, name: STAGE_NAMES[i], icon: i, current: i === cur, togo: x.reached || !latest ? null : Math.max(0, x.amount - latest.amount) }))
}

export const hits = (g) => (g.done ? 10 : Math.min(10, Math.floor(g.progress / 10)))
export const finishCall = (g, today) => (g.due && g.due >= today ? 'PERFECT!' : '+1 HIT')

export function comboRank(done) {
  return done >= 10 ? 'S' : done >= 6 ? 'A' : done >= 3 ? 'B' : done >= 1 ? 'C' : '-'
}

const MON = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']
// "2026-11-20" -> "20 NOV 26", like the three letters you tap in on a score board.
export const scoreDate = (iso) => `${iso.slice(8, 10)} ${MON[+iso.slice(5, 7) - 1]} ${iso.slice(2, 4)}`
export const rankLabel = (i) => (i === 0 ? '1ST' : i === 1 ? '2ND' : i === 2 ? '3RD' : `${i + 1}TH`)
export const scoreDigits = (amount) => (amount < 0 ? '-' + String(Math.round(-amount)).padStart(7, '0') : String(Math.round(amount)).padStart(8, '0'))
// Highest score first; ties go to the newer entry.
export const board = (snaps) => [...snaps].sort((a, b) => b.amount - a.amount || b.date.localeCompare(a.date) || b.id - a.id)

export const SECRET = ['ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowUp', 'a', 'b']
// Feeds one key; returns the new progress index (equals SECRET.length when the code completes).
export const codeStep = (i, key) => {
  const k = key.length === 1 ? key.toLowerCase() : key
  return k === SECRET[i] ? i + 1 : k === SECRET[0] ? 1 : 0
}
