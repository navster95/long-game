// Pure Heist logic: everything here is derived from existing data, nothing is stored.
import { MISSION } from '../../mission.js'
import { FLOOR } from '../../derive.js'
export const DIAL_LO = FLOOR // dial starts turning at the floor and has spent 3 full turns by the target
export const DIAL_HI = MISSION.target
export const TURNS = 3

// Dial rotation in degrees on a log scale, clamped to 0..TURNS*360.
export function dialAngle(amount) {
  if (!(amount > DIAL_LO)) return 0
  const f = (Math.log10(Math.min(amount, DIAL_HI)) - Math.log10(DIAL_LO)) / (Math.log10(DIAL_HI) - Math.log10(DIAL_LO))
  return Math.round(f * TURNS * 360)
}

// Heat is "how loud the alarm is": ahead of pace = cool, behind = warm/hot/blazing by how far (share of the expected amount).
// Every level has words and a glyph so colour is never the only signal.
export function heat(pace) {
  if (pace.status === 'none') return { level: null, label: 'NO READING', glyph: 'dash' }
  if (pace.status === 'baseline') return { level: null, label: 'BASELINE SET', glyph: 'dash' }
  if (pace.status === 'ahead') return { level: 0, label: 'COOL', glyph: 'snow' }
  const gap = -pace.diff / pace.expected
  if (gap < 0.1) return { level: 1, label: 'WARM', glyph: 'flame' }
  if (gap < 0.3) return { level: 2, label: 'HOT', glyph: 'flame' }
  return { level: 3, label: 'BLAZING', glyph: 'siren' }
}

// Every finished step is one gold bar; five bars make a crate.
export function loot(goals) {
  const bars = goals.filter((g) => g.done).length
  return { bars, crates: Math.floor(bars / 5), loose: bars % 5 }
}

// A crew member is ON ICE when something of theirs has gone dark, CLEARED when nothing is open, ACTIVE otherwise.
export function crewStatus(cat, stalled) {
  if (!cat.total) return 'UNASSIGNED'
  if (stalled.some((g) => g.category === cat.key)) return 'ON ICE'
  if (!cat.open) return 'CLEARED'
  return 'ACTIVE'
}

// Tumbler i sits i*45deg clockwise from twelve o'clock. Returns percent coordinates inside a square of side 100.
export function tumblerPos(i, r = 39.5) {
  const rad = ((i * 45 - 90) * Math.PI) / 180
  return { deg: i * 45, x: 50 + r * Math.cos(rad), y: 50 + r * Math.sin(rad) }
}

// Time left until local midnight as [HH, MM, SS] digit strings.
export function clockLeft(now = new Date()) {
  const end = new Date(now); end.setHours(24, 0, 0, 0)
  const s = Math.max(0, Math.floor((end - now) / 1000))
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60].map((n) => String(n).padStart(2, '0'))
}
