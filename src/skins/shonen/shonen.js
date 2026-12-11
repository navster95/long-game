// Pure Training Arc logic: everything is derived from existing data, nothing is stored.
export const STAGES = ['First Steps', 'Iron Habit', 'Rising Spark', 'Second Wind', 'Breaking Form', 'Storm Vessel', 'Unbound', 'Limit Break']
export const DISCIPLINES = {
  learn: { name: 'Mind', plain: 'Learn', sub: 'study scrolls', glyph: 'scroll', sfx: 'SHHH' },
  apply: { name: 'Body', plain: 'Apply', sub: 'sparring', glyph: 'fist', sfx: 'WHAM' },
  side: { name: 'Spirit', plain: 'Side Quests', sub: 'wandering', glyph: 'leaf', sfx: 'WISP' },
}

// Stage = how many milestones are reached (0 = untrained .. 8 = Limit Break).
export const stageOf = (milestones) => milestones.filter((x) => x.reached).length
export const stageName = (n) => (n <= 0 ? 'Untrained' : STAGES[Math.min(n, STAGES.length) - 1])

// Momentum words always come with a glyph. Behind by under 10% of the expected amount still counts as steady.
export function momentum(pace) {
  if (pace.status === 'none') return { key: 'untested', label: 'UNTESTED', glyph: 'diamond', text: 'No readings yet' }
  if (pace.status === 'baseline') return { key: 'steady', label: 'STEADY', glyph: 'dot', text: 'Baseline set. The clock is running.' }
  if (pace.status === 'ahead') return { key: 'surging', label: 'SURGING', glyph: 'up', text: 'Ahead of the required pace' }
  return -pace.diff / pace.expected < 0.1
    ? { key: 'steady', label: 'STEADY', glyph: 'dot', text: 'Just behind the required pace' }
    : { key: 'faltering', label: 'FALTERING', glyph: 'down', text: 'Behind the required pace' }
}

// Charging-bar wording for a technique.
export function charge(progress, done) {
  if (done) return 'MASTERED'
  if (progress >= 75) return 'PRIMED'
  if (progress >= 50) return 'SURGING'
  if (progress >= 25) return 'GATHERING'
  return 'CHARGING'
}

export function dueInfo(g, todayIso, nowMs = Date.now()) {
  if (!g.due) return { kind: 'none', text: 'No deadline' }
  const diff = Math.round((new Date(`${g.due}T00:00`) - new Date(`${todayIso}T00:00`)) / 86_400_000)
  const date = new Date(`${g.due}T00:00`).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
  if (!g.done && diff < 0) return { kind: 'late', text: `OVERDUE ${-diff}d`, date }
  return { kind: 'ok', text: `Due ${date}`, date }
}

// Jagged aura outline: n spikes alternating between r1 and r2, deterministic per seed.
export function spikes(n, r1, r2, seed = 0, cx = 120, cy = 150) {
  return Array.from({ length: n * 2 }, (_, i) => {
    const a = (Math.PI * i) / n + seed
    const r = i % 2 ? r1 : r2 * (1 + 0.22 * Math.sin(i * 12.9898 + seed * 78.233))
    return `${(cx + Math.cos(a) * r).toFixed(1)},${(cy + Math.sin(a) * r * 1.1).toFixed(1)}`
  }).join(' ')
}
