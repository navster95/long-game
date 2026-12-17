// Pure mapping from mission data onto the cathedral. No React, no fetch.
// The masons know they will not see the building finished: net worth is the stone raised so far, on a log scale
// so the early courses still show, and each milestone is a window set at its true height on that scale.
import { MISSION, money, short, pct, date } from '../../mission.js'
import { FLOOR } from '../../derive.js'

export const EGG_TAPS = 5
export const EGG_LINE = 'My client is not in a hurry.'
// Eight windows, bottom to top: ruby, ember, gold, emerald, teal, cobalt, violet, rose.
export const WINDOW_GLASS = ['#b3262e', '#d9641b', '#d9a80f', '#2f8f4e', '#1f7a8c', '#2c3f9a', '#6b3a94', '#b73a72']
export const STAGE_WORD = {
  quarried: 'Still in the quarry',
  roughed: 'Roughly hewn',
  dressed: 'Dressed and ready to set',
  keystone: 'Set as a keystone',
}

const DAY = 86_400_000
const isoDay = (d) => d.toISOString().slice(0, 10)

// Tower height 0..1 on a log scale from the floor (just started) to the target. Nothing or a debt: 0.
export function towerRatio(amount, target = MISSION.target, floor = FLOOR) {
  if (!(amount > 0) || !(target > floor)) return 0
  const r = Math.log(amount / floor) / Math.log(target / floor)
  return Math.min(1, Math.max(0, r))
}

// Each milestone becomes a window at the height it sits on the tower.
export function windowsOf(milestones, target = MISSION.target) {
  return milestones.map((w, i) => ({
    key: i,
    amount: w.amount,
    reached: w.reached,
    date: w.date,
    glass: WINDOW_GLASS[i] ?? WINDOW_GLASS.at(-1),
    height: towerRatio(w.amount, target),
    label: short(w.amount),
  }))
}

// Stones: quarried (no progress), roughed (some), dressed (75 and up, same bar as "almost"), keystone (done).
export function stoneStage(g) {
  if (g.done) return 'keystone'
  if (g.progress >= 75) return 'dressed'
  if (g.progress > 0) return 'roughed'
  return 'quarried'
}

// Open stones first, soonest due first (undated last), then the keystones.
export function orderStones(goals) {
  const key = (g) => g.due || '9999-12-31'
  return [...goals].sort((a, b) => a.done - b.done || key(a).localeCompare(key(b)) || b.progress - a.progress || a.id - b.id)
}

// Whole days from a YYYY-MM-DD day to today (UTC, as derive.js counts). Positive when the day is in the past.
export function daysFromToday(iso, now = new Date()) {
  return Math.round((Date.parse(`${isoDay(now)}T00:00:00Z`) - Date.parse(`${iso.slice(0, 10)}T00:00:00Z`)) / DAY)
}

// The one line under each review item.
export function surveyNote(kind, g, now = new Date()) {
  if (kind === 'overdue') return `${daysFromToday(g.due, now)} days past due`
  if (kind === 'stalled') return `untouched for ${Math.floor((now - new Date(g.updated_at)) / DAY)} days`
  if (kind === 'almost') return `${100 - g.progress}% left to set`
  return g.done_at ? `set on ${date(g.done_at.slice(0, 10))}` : 'set recently'
}

export function paceWords(pace) {
  if (pace.status === 'ahead') return { tone: 'good', text: `${money(Math.abs(pace.diff), false)} ahead of the masons' plan` }
  if (pace.status === 'behind') return { tone: 'warn', text: `${money(Math.abs(pace.diff), false)} behind the masons' plan` }
  if (pace.status === 'baseline') return { tone: 'quiet', text: 'Foundations laid. One more measurement sets the pace.' }
  return { tone: 'quiet', text: 'Nothing measured yet. The site is still being surveyed.' }
}

// Yearly growth needed from the latest measurement. null when there is no measurement or no time left.
export function growthWords(g) {
  if (g == null) return null
  if (g <= 0) return 'Already at or past the target. Hold the line.'
  return `${pct(g)} a year to reach ${money(MISSION.target, false)}`
}

export function deadlineWords({ years, restDays, days }) {
  if (days === 0) return 'Consecration day has arrived'
  if (years === 0) return `${days} ${days === 1 ? 'day' : 'days'} to go`
  return `${years} ${years === 1 ? 'year' : 'years'}${restDays ? ` and ${restDays} ${restDays === 1 ? 'day' : 'days'}` : ''} to go`
}

// One votive candle per whole year left, at most `max` shown; `more` is what is left over.
export function candles(years, max = 12) {
  const n = Math.max(0, years)
  return { lit: Math.min(n, max), more: Math.max(0, n - max) }
}

// Newest first. `delta` is the change from the snapshot before; `growth` is the same as a fraction (null if no base).
export function ledgerRows(snaps) {
  return snaps
    .map((s, i) => {
      const prev = i > 0 ? snaps[i - 1] : null
      return { ...s, delta: prev ? s.amount - prev.amount : null, growth: prev && prev.amount > 0 ? s.amount / prev.amount - 1 : null }
    })
    .reverse()
}

// Everything the nave needs, computed once from the useMission() result.
export function naveModel(m) {
  const amount = m.latest?.amount ?? null
  return {
    ratio: towerRatio(amount ?? 0),
    amount,
    windows: windowsOf(m.milestones),
    litCount: m.milestones.filter((x) => x.reached).length,
    pace: paceWords(m.pace),
    behind: m.pace.status === 'behind',
    growth: growthWords(m.requiredGrowth),
    deadline: deadlineWords(m.countdown),
    candles: candles(m.countdown.years),
    grotesques: Math.min(6, m.categories.side.total),
  }
}
