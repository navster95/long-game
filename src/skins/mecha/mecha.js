// Pure helpers for the Mecha Launch skin: everything here is derived from existing mission data.
import { STALE_DAYS, MILESTONE_AMOUNTS as AMOUNTS, FLOOR } from '../../derive.js'

// The 8 milestones bolt on as mech modules, in order.
export const MODULES = [
  { key: 'frame', name: 'Frame', sys: 'Chassis', blurb: 'Skeleton, legs and cockpit tub. Nothing launches without it.' },
  { key: 'reactor', name: 'Reactor', sys: 'Power', blurb: 'The core that makes every other module worth bolting on.' },
  { key: 'arms', name: 'Arms', sys: 'Manipulators', blurb: 'Pauldrons, actuators and fists. Now you can hold on.' },
  { key: 'thrusters', name: 'Thrusters', sys: 'Propulsion', blurb: 'Ankle boosters. Liftoff stops being theoretical.' },
  { key: 'shield', name: 'Shield', sys: 'Defense', blurb: 'Forearm barrier. A bad quarter becomes survivable.' },
  { key: 'sensors', name: 'Sensors', sys: 'Targeting', blurb: 'Visor and crest array. You can finally see the window.' },
  { key: 'wings', name: 'Wings', sys: 'Lift', blurb: 'Blade wings. Compounding starts doing the flying.' },
  { key: 'burst', name: 'Full Burst', sys: 'Ignition', blurb: 'Halo ring and full-thrust plume. Mission complete.' },
]

// Sync rate 0..1: each milestone is 1/8 of the gauge, log-interpolated between milestones (floor..first milestone for the first slot).
export function syncRate(amount) {
  if (!(amount > 0)) return 0
  if (amount >= AMOUNTS[7]) return 1
  if (amount < AMOUNTS[0]) return Math.max(0, Math.min(1, Math.log10(amount / FLOOR))) / 8
  let i = 0
  while (AMOUNTS[i + 1] <= amount) i++
  const f = (Math.log(amount) - Math.log(AMOUNTS[i])) / (Math.log(AMOUNTS[i + 1]) - Math.log(AMOUNTS[i]))
  return (i + 1 + f) / 8
}

// Pace status -> reactor output. Words always travel with a glyph.
export function reactor(pace) {
  switch (pace?.status) {
    case 'ahead': return { key: 'overdrive', label: 'OVERDRIVE', glyph: '▲' }
    case 'behind': return { key: 'unstable', label: 'UNSTABLE', glyph: '▼' }
    case 'baseline': return { key: 'nominal', label: 'NOMINAL', glyph: '◆' }
    default: return { key: 'off', label: 'OFFLINE', glyph: '○' }
  }
}

// Seven-segment map, segments a..g (a top, b upper right, c lower right, d bottom, e lower left, f upper left, g middle).
export const SEG = { 0: 'abcdef', 1: 'bc', 2: 'abdeg', 3: 'abcdg', 4: 'bcfg', 5: 'acdfg', 6: 'acdefg', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' }

// days -> 5 digit slots with a thousands comma: 5500 -> [' ', '5', ',', '5', '0', '0']. Blank slots render as ghost segments.
export function launchDigits(days) {
  const s = String(Math.max(0, Math.min(99_999, Math.round(days)))).padStart(5, ' ')
  return [...s.slice(0, 2), ',', ...s.slice(2)]
}
export const tMinus = (days) => `T-${Math.max(0, Math.round(days)).toLocaleString('en-US')} DAYS`

// One state per goal, highest priority first. todayStr is YYYY-MM-DD, nowMs for staleness.
export function systemState(g, todayStr, nowMs = Date.now()) {
  if (g.done) return { key: 'online', label: 'ONLINE', glyph: '✓' }
  if (g.due && g.due < todayStr) {
    const late = Math.max(1, Math.round((new Date(`${todayStr}T00:00`) - new Date(`${g.due}T00:00`)) / 86_400_000))
    return { key: 'fault', label: 'FAULT', glyph: '⚠', note: `${late}d overdue` }
  }
  if ((nowMs - new Date(g.updated_at)) / 86_400_000 >= STALE_DAYS) return { key: 'idle', label: 'IDLE', glyph: '◌', note: `${STALE_DAYS}+ days quiet` }
  if (g.progress >= 75) return { key: 'near', label: 'NEAR READY', glyph: '▲' }
  if (g.progress > 0) return { key: 'charging', label: 'CHARGING', glyph: '▸' }
  return { key: 'standby', label: 'STANDBY', glyph: '◦' }
}

export const SUBSYS = {
  learn: { plain: 'Learn', code: 'Neural Link', no: '01', icon: 'link' },
  apply: { plain: 'Apply', code: 'Weapons', no: '02', icon: 'cross' },
  side: { plain: 'Side Quests', code: 'Recon', no: '03', icon: 'radar' },
}
