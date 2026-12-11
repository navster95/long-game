// Pure game-layer derivations for the Quest skin: tiers, XP, stat levels, streaks, badges. No React, no fetch.
import { MILESTONE_AMOUNTS, FLOOR, short } from '../../derive.js'

const NAMES = ['Wanderer', 'Apprentice', 'Journeyman', 'Artisan', 'Captain', 'Guildmaster', 'Magnate', 'Archmage', 'Legend']
export const TIERS = [0, ...MILESTONE_AMOUNTS].map((min, i) => ({ min, name: NAMES[i], level: i + 1 }))

const clamp01 = (v) => Math.min(1, Math.max(0, v))

// Level comes from net worth; the bar fills on a log scale between this tier's floor and the next tier.
export function levelInfo(amount) {
  const a = amount > 0 ? amount : 0
  let i = 0
  TIERS.forEach((t, k) => { if (a >= t.min) i = k })
  const tier = TIERS[i], next = TIERS[i + 1] ?? null
  const floor = i === 0 ? FLOOR : tier.min // shortcut: Wanderer's bar starts at the floor, not 0 (log of 0)
  const frac = !next ? 1 : a <= floor ? 0 : clamp01((Math.log(a) - Math.log(floor)) / (Math.log(next.min) - Math.log(floor)))
  return { tier, next, level: tier.level, frac }
}

const day = (iso) => iso.slice(0, 10)
export const goalXp = (g) => (g.done ? 100 + (g.due && g.done_at && day(g.done_at) <= g.due ? 25 : 0) : Math.round((g.progress || 0) / 2))
export const totalXp = (goals) => goals.reduce((s, g) => s + goalXp(g), 0)

// Stat level n starts at 60*(n-1)^2 XP.
export function statInfo(xp) {
  const level = 1 + Math.floor(Math.sqrt(xp / 60))
  const lo = 60 * (level - 1) ** 2, hi = 60 * level ** 2
  return { xp, level, frac: clamp01((xp - lo) / (hi - lo)), toNext: Math.ceil(hi - xp) }
}
export const statsOf = (goals) => Object.fromEntries(['learn', 'apply', 'side'].map((c) => [c, statInfo(totalXp(goals.filter((g) => g.category === c)))]))

const weekIdx = (iso) => { const [y, m, d] = day(iso).split('-').map(Number); return Math.floor((Date.UTC(y, m - 1, d) / 864e5 + 3) / 7) } // Monday-based weeks
// Weekly streak: consecutive weeks with at least one completion. The current one survives until the week after last completion ends.
export function streakOf(goals, nowIso = new Date().toISOString()) {
  const weeks = [...new Set(goals.filter((g) => g.done && g.done_at).map((g) => weekIdx(g.done_at)))].sort((a, b) => a - b)
  let best = 0, run = 0
  weeks.forEach((w, i) => { run = i && w === weeks[i - 1] + 1 ? run + 1 : 1; best = Math.max(best, run) })
  const set = new Set(weeks), now = weekIdx(nowIso)
  let w = set.has(now) ? now : now - 1, current = 0
  while (set.has(w)) { current++; w-- }
  return { current, best, thisWeek: set.has(now) }
}

export function badgesOf({ goals, snaps, milestones, pace, overdue }, nowIso = new Date().toISOString()) {
  const done = goals.filter((g) => g.done)
  const st = streakOf(goals, nowIso)
  const reached = (i) => !!milestones[i]?.reached
  const at = (i) => short(MILESTONE_AMOUNTS[i])
  const cats = new Set(done.map((g) => g.category))
  const DAY = 864e5, age = (g) => (Date.parse(g.updated_at) - Date.parse(g.created_at)) / DAY
  const list = [
    ['first', 'First Blood', 'Complete your first quest.', done.length >= 1],
    ['five', 'Five Fold', 'Complete 5 quests.', done.length >= 5],
    ['roll', 'On a Roll', 'Finish quests in 3 weeks in a row.', st.best >= 3],
    ['spectrum', 'Full Spectrum', 'Complete a Learn, an Apply and a Side quest.', cats.size === 3],
    ['ontime', 'Right on Time', 'Finish a quest before its timer runs out.', done.some((g) => g.due && g.done_at && day(g.done_at) <= g.due)],
    ['wind', 'Second Wind', 'Touch a quest that is over 2 weeks old, within the last 3 days.', goals.some((g) => !g.done && age(g) >= 14 && (Date.parse(nowIso) - Date.parse(g.updated_at)) / DAY <= 3)],
    ['clear', 'Clear Skies', 'Hold 3+ quests with none overdue.', goals.length >= 3 && overdue.length === 0],
    ['scribe', 'Treasurer', 'Log your first net-worth snapshot.', snaps.length >= 1],
    ['k10', 'Pocket Change', `Reach ${at(0)} net worth.`, reached(0)],
    ['k100', 'Gaining Ground', `Reach ${at(1)} net worth.`, reached(1)],
    ['m1', 'Tenth Mark', `Reach ${at(4)} net worth.`, reached(4)],
    ['ahead', 'Ahead of the Curve', 'Be ahead of the required pace.', pace.status === 'ahead'],
  ]
  return list.map(([id, name, hint, earned]) => ({ id, name, hint, earned }))
}
