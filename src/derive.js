// Pure derived numbers: no React, no fetch. Skins read these from useMission() and should not recompute them.
import { MISSION, countdown, requiredGrowth, paceAt } from './mission.js'

export const STALE_DAYS = 14
export const CATEGORIES = {
  learn: { label: 'Learn', hint: 'Skills and knowledge to absorb' },
  apply: { label: 'Apply', hint: 'Put what you learned to work' },
  side: { label: 'Side Quests', hint: 'Detours that make the journey' },
}
// Eight milestones as fractions of the target (10M: 10K, 100K, 250K, 500K, 1M, 2.5M, 5M, 10M).
export const MILESTONE_AMOUNTS = [0.001, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1].map((r) => Math.round(MISSION.target * r * 100) / 100)
// Log-scale floor for charts and heroes: where "just started" sits (1K for a 10M target).
export const FLOOR = MISSION.target / 10_000

export const today = () => new Date().toISOString().slice(0, 10)
export const daysSince = (iso) => (Date.now() - new Date(iso)) / 86_400_000
export const short = (v) => new Intl.NumberFormat(undefined, { style: 'currency', currency: MISSION.currency, notation: 'compact', maximumSignificantDigits: 3 }).format(v)

export function deriveMission(goals, snaps, now = new Date()) {
  const positive = snaps.filter((s) => s.amount > 0)
  const first = positive[0] ?? null
  const latest = snaps.at(-1) ?? null
  const last = positive.at(-1) ?? null
  const year = now.getFullYear()
  const endYear = +MISSION.deadline.slice(0, 4)

  let pace = { status: 'none', diff: null, expected: null }
  if (positive.length === 1) pace = { status: 'baseline', diff: null, expected: first.amount }
  if (positive.length > 1) {
    const expected = paceAt(last.date, first)
    const diff = last.amount - expected
    pace = { status: diff >= 0 ? 'ahead' : 'behind', diff, expected }
  }

  const open = goals.filter((g) => !g.done)
  const categories = Object.fromEntries(Object.entries(CATEGORIES).map(([key, c]) => {
    const list = goals.filter((g) => g.category === key)
    const done = list.filter((g) => g.done).length
    const avg = list.length ? list.reduce((s, g) => s + (g.done ? 100 : g.progress), 0) / list.length : 0
    return [key, { key, ...c, total: list.length, done, open: list.length - done, avgProgress: Math.round(avg) }]
  }))

  const startYear = Math.min(year, first ? +first.date.slice(0, 4) : year)
  const timeline = Array.from({ length: endYear - startYear + 1 }, (_, i) => {
    const y = startYear + i
    const inYear = positive.filter((s) => s.date.startsWith(String(y))).at(-1)
    return { year: y, pace: first ? paceAt(`${y}-12-31`, first) : null, actual: inYear?.amount ?? null, isNow: y === year, isFuture: y > year }
  })

  return {
    countdown: countdown(now),
    latest, // newest snapshot (any amount) or null
    first, // first snapshot with amount > 0, the pace baseline, or null
    progress: Math.min(1, Math.max(0, (latest?.amount || 0) / MISSION.target)),
    requiredGrowth: latest ? requiredGrowth(latest.amount, latest.date) : null,
    pace,
    categories,
    totals: { goals: goals.length, done: goals.length - open.length, open: open.length },
    overdue: open.filter((g) => g.due && g.due < today()),
    stalled: open.filter((g) => daysSince(g.updated_at) >= STALE_DAYS),
    almost: open.filter((g) => g.progress >= 75),
    recent: goals.filter((g) => g.done && g.done_at && daysSince(g.done_at) <= 30),
    upNext: [...open].sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || b.progress - a.progress).slice(0, 5),
    timeline,
    milestones: MILESTONE_AMOUNTS.map((amount) => {
      const hit = positive.find((s) => s.amount >= amount)
      return { amount, reached: !!hit, date: hit?.date ?? null }
    }),
  }
}
