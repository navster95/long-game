// Pure helpers for the Yggdrasil skin: realm ladder, log-scale climb, raven reports, rune carvings.
import { MILESTONE_AMOUNTS as A, FLOOR } from '../../derive.js'
import { MISSION } from '../../mission.js'
export const SEED_FLOOR = FLOOR // the roots: anything at or below this sits at the base of the trunk

// Roots to crown. amount === the milestone that opens the realm (Helheim opens with the first snapshot).
export const REALMS = [
  { key: 'hel', name: 'Helheim', epithet: 'the roots', amount: SEED_FLOOR, rune: 'ᚺ' },
  { key: 'nif', name: 'Niflheim', epithet: 'land of mist', amount: A[0], rune: 'ᛁ' },
  { key: 'svart', name: 'Svartalfheim', epithet: 'the dark forges', amount: A[1], rune: 'ᚲ' },
  { key: 'mus', name: 'Muspelheim', epithet: 'realm of fire', amount: A[2], rune: 'ᛊ' },
  { key: 'jot', name: 'Jotunheim', epithet: 'land of giants', amount: A[3], rune: 'ᚦ' },
  { key: 'mid', name: 'Midgard', epithet: 'the middle yard', amount: A[4], rune: 'ᛗ' },
  { key: 'van', name: 'Vanaheim', epithet: 'home of the Vanir', amount: A[5], rune: 'ᚠ' },
  { key: 'alf', name: 'Alfheim', epithet: 'light of the elves', amount: A[6], rune: 'ᛞ' },
  { key: 'asg', name: 'Asgard', epithet: 'Valhalla at the crown', amount: A[7], rune: 'ᚨ' },
]

// Position on the ladder, 0..8, log-scaled between neighbouring realms. 3.5 = halfway (in log terms) from realm 3 to realm 4.
export function climb(amount) {
  if (!(amount > SEED_FLOOR)) return 0
  const top = REALMS.length - 1
  if (amount >= REALMS[top].amount) return top
  let i = 0
  while (REALMS[i + 1].amount <= amount) i++
  const [lo, hi] = [REALMS[i].amount, REALMS[i + 1].amount]
  return i + Math.log(amount / lo) / Math.log(hi / lo)
}

// Trunk heights (viewBox units, 0 = top) where each realm's branch leaves the trunk; the marker interpolates between them.
export const TRUNK_Y = [716, 640, 560, 480, 400, 325, 250, 175, 95]
export function markerY(amount) {
  const c = climb(amount), i = Math.min(Math.floor(c), TRUNK_Y.length - 2)
  return TRUNK_Y[i] + (TRUNK_Y[i + 1] - TRUNK_Y[i]) * (c - i)
}
// Highest realm index whose threshold the amount has passed (0 until the first milestone).
export const realmIndex = (amount) => Math.floor(climb(amount) + 1e-9)

// "The ravens report": words + glyph, never colour alone. Within 3% of the required path counts as steady.
export function ravens(pace) {
  const { status, diff, expected } = pace
  if (status === 'none') return { word: 'AWAITING', glyph: '…', level: 'none', line: 'The ravens have not yet flown.' }
  if (status === 'baseline') return { word: 'STEADY', glyph: '=', level: 'steady', line: 'Your seed is planted. The ravens set out.' }
  if (Math.abs(diff) <= expected * 0.03) return { word: 'STEADY', glyph: '=', level: 'steady', line: 'You hold the path the Norns wove.' }
  return diff > 0
    ? { word: 'SWIFT', glyph: '▲', level: 'swift', line: 'You fly ahead of the required path.' }
    : { word: 'SLOW', glyph: '▼', level: 'slow', line: 'You trail the required path.' }
}

// Fraction of the Norns' thread still unspun, 0..1, measured from the first snapshot (or all of it when none).
export function threadLeft(daysLeft, first, deadline = MISSION.deadline) {
  const total = first ? (new Date(`${deadline}T00:00`) - new Date(`${first.date}T00:00`)) / 86_400_000 : daysLeft
  return total > 0 ? Math.min(1, Math.max(0, daysLeft / total)) : 0
}

const FUTHARK = [...'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ']
// Five runes carved on a saga's stone, stable per goal id so every stone is its own.
export const runesFor = (id) => Array.from({ length: 5 }, (_, i) => FUTHARK[(Math.abs(Math.trunc(id)) * 7 + i * 5 + (i * i)) % FUTHARK.length])

export const daysLate = (due, now = new Date()) => Math.max(1, Math.round((new Date(`${now.toISOString().slice(0, 10)}T00:00`) - new Date(`${due}T00:00`)) / 86_400_000))
export const fmtDate = (d) => new Date(`${d.slice(0, 10)}T00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
export const PATHS = {
  learn: { name: 'Wisdom', plain: 'Learn', place: 'The Well', blurb: 'Drink at the well and keep what you learn.' },
  apply: { name: 'Battle', plain: 'Apply', place: 'The Shield Wall', blurb: 'Stand in the line and put it to work.' },
  side: { name: 'Voyage', plain: 'Side Quests', place: 'The Longship', blurb: 'Row for far shores and good stories.' },
}
