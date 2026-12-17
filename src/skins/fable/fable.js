// The Long Note: pure logic. Net worth is a chord held in a pipe organ for years. Every doubling is an octave.
import { MISSION } from '../../mission.js'
import { FLOOR } from '../../derive.js'

// Smallest milestone to largest: short high pipe to long low pipe.
// Pipes 1 to 7 spell E minor seventh (E G B D). The eighth, the target, adds the C underneath and turns the chord major.
export const PIPES = [
  { note: 'D5', hz: 587.33, h: 21, w: 1 },
  { note: 'B4', hz: 493.88, h: 24, w: 1.1 },
  { note: 'G4', hz: 392.0, h: 28, w: 1.2 },
  { note: 'E4', hz: 329.63, h: 34, w: 1.35 },
  { note: 'B3', hz: 246.94, h: 42, w: 1.5 },
  { note: 'G3', hz: 196.0, h: 56, w: 1.7 },
  { note: 'E3', hz: 164.81, h: 77, w: 1.95 },
  { note: 'C2', hz: 65.41, h: 100, w: 2.3 },
]

// `plain` is what the app calls it, `name` is the organ's own word for that keyboard.
export const MANUALS = {
  learn: { plain: 'Learn', name: 'Choir manual', blurb: 'Skills and knowledge, practised quietly until they carry.', ask: 'What are you learning?' },
  apply: { plain: 'Apply', name: 'Great manual', blurb: 'What you already know, played at full volume.', ask: 'What are you putting to work?' },
  side: { plain: 'Side Quests', name: 'Echo manual', blurb: 'Faint, far-off pipes. The piece would be duller without them.', ask: 'Which detour is worth it?' },
}

const clamp01 = (v) => Math.min(1, Math.max(0, v))

// Where an amount sits between the floor (0) and the target (1), in octaves rather than money.
export function logPos(amount, floor = FLOOR, target = MISSION.target) {
  if (!(amount > floor)) return 0
  return clamp01(Math.log(amount / floor) / Math.log(target / floor))
}

// Reached pipes sound, the first unreached one is filling with wind, the rest are silent.
export function pipeStates(milestones, amount = 0) {
  const next = milestones.findIndex((ms) => !ms.reached)
  return milestones.map((ms, i) => {
    if (ms.reached) return { ...ms, state: 'sounding', fill: 1 }
    if (i !== next) return { ...ms, state: 'silent', fill: 0 }
    return { ...ms, state: 'filling', fill: logPos(amount, i ? milestones[i - 1].amount : ms.amount / 10, ms.amount) }
  })
}

// Doublings left. null when there is nothing to double yet.
export const octavesToGo = (amount, target = MISSION.target) => (amount > 0 ? Math.max(0, Math.log2(target / amount)) : null)

// Years one doubling takes at a yearly growth rate. null when nothing is growing.
export const yearsPerOctave = (growth) => (growth > 0 ? Math.LN2 / Math.log1p(growth) : null)

const TEMPO = {
  ahead: { word: 'accelerando', plain: 'Ahead of pace' },
  behind: { word: 'ritardando', plain: 'Behind pace' },
  baseline: { word: 'a tempo', plain: 'Pace starts here' },
  none: { word: 'tacet', plain: 'No pace yet' },
}
export const tempoOf = (pace) => TEMPO[pace?.status] ?? TEMPO.none

// Share of the piece already played, 0 to 1, from the first snapshot to the deadline.
export function played(start, end = MISSION.deadline, now = new Date()) {
  if (!start) return 0
  const a = +new Date(start), b = +new Date(end)
  return b > a ? clamp01((+now - a) / (b - a)) : 1
}

const STEPS = ['', 'a minor second', 'a major second', 'a minor third', 'a major third', 'a fourth', 'a tritone', 'a fifth', 'a minor sixth', 'a major sixth', 'a minor seventh', 'a major seventh']

// The change between two snapshots as a musical interval: 1.5x is a fifth, 2x an octave.
export function intervalOf(prev, cur) {
  if (!(prev > 0) || !(cur > 0)) return null
  const semis = Math.round(12 * Math.log2(cur / prev)), n = Math.abs(semis)
  if (n === 0) return { semis: 0, text: 'same note, held' }
  const oct = Math.floor(n / 12)
  const parts = [oct === 1 ? 'an octave' : oct ? `${oct} octaves` : '', STEPS[n % 12]].filter(Boolean)
  return { semis, text: `${semis > 0 ? 'up' : 'down'} ${parts.join(' and ')}` }
}

// Newest first, each with the change since the snapshot before it.
export const chordChanges = (snaps) => snaps.map((s, i) => {
  const prev = snaps[i - 1]
  return { ...s, no: i + 1, interval: prev ? intervalOf(prev.amount, s.amount) : null, change: prev && prev.amount > 0 ? s.amount / prev.amount - 1 : null }
}).reverse()

// One bar per year for the score. x runs 0 to 1 over the whole piece, y runs 0 (floor) to 1 (target).
export const scoreBars = (timeline, floor = FLOOR, target = MISSION.target) => timeline.map((t, i) => ({
  ...t,
  x: (i + 0.5) / timeline.length,
  paceY: t.pace > 0 ? logPos(t.pace, floor, target) : null,
  actualY: t.actual > 0 ? logPos(t.actual, floor, target) : null,
}))

// "1 day", "2 days"
export const count = (n, word) => `${n} ${word}${n === 1 ? '' : 's'}`

const DAY = 86_400_000
export const daysLate = (due, now) => Math.max(0, Math.round((new Date(now) - new Date(due)) / DAY))

// Goals in the order the book feeds through the reader: due first, then the furthest along. Done ones, latest first.
export function cardsOf(goals, category, done) {
  const list = goals.filter((g) => g.category === category && !!g.done === done)
  return done
    ? list.sort((a, b) => (b.done_at || '').localeCompare(a.done_at || ''))
    : list.sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || b.progress - a.progress)
}

// Easter egg: the movements of 4'33" at the premiere's timings, all of them silent.
export const TACET_LENGTH = 273
const MOVES = [['I', 33], ['II', 160], ['III', 80]]
export function movementAt(sec) {
  let end = 0
  for (const [name, len] of MOVES) { end += len; if (sec < end) return name }
  return null
}
export const clock = (sec) => `${Math.floor(sec / 60)}′${String(Math.floor(sec % 60)).padStart(2, '0')}″`
