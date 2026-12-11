// The one place to change what the mission is. Set VITE_MISSION_* in .env.local (see .env.example).
const env = import.meta.env ?? {} // undefined under `node --test`
const warn = (name, v, fallback) => console.warn(`[mission] ignoring invalid ${name}="${v}", using ${fallback}`)

const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s
const validCurrency = (c) => {
  try { new Intl.NumberFormat(undefined, { style: 'currency', currency: c }); return /^[A-Za-z]{3}$/.test(c) } catch { return false }
}
const pick = (name, ok, fallback, parse = (v) => v) => {
  const raw = env[name]
  if (raw === undefined || raw === '') return fallback
  const v = parse(raw)
  if (ok(v)) return v
  warn(name, raw, fallback)
  return fallback
}

const name = pick('VITE_MISSION_NAME', (v) => v.trim() !== '', 'Long Game', (v) => String(v).trim())
const target = pick('VITE_MISSION_TARGET', (v) => Number.isFinite(v) && v > 0, 1_000_000, Number)
const deadline = pick('VITE_MISSION_DEADLINE', validDate, `${new Date().getFullYear() + 10}-12-31`)
const currency = pick('VITE_MISSION_CURRENCY', validCurrency, 'USD', (v) => String(v).toUpperCase())

const symbol = new Intl.NumberFormat(undefined, { style: 'currency', currency, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find((p) => p.type === 'currency').value

export const MISSION = { name, target, currency, symbol, deadline, year: +deadline.slice(0, 4) }

const DAY = 86_400_000
const YEAR = 365.25 * DAY
const yearsBetween = (a, b) => (new Date(b) - new Date(a)) / YEAR

export function countdown(now = new Date(), deadline = MISSION.deadline) {
  const days = Math.max(0, Math.ceil((new Date(`${deadline}T23:59:59`) - now) / DAY))
  const years = Math.floor(days / 365.25)
  return { days, years, restDays: Math.round(days - years * 365.25) }
}

// Yearly growth needed to go from `amount` on `date` to the target by the deadline.
export function requiredGrowth(amount, date, target = MISSION.target, deadline = MISSION.deadline) {
  const years = yearsBetween(date, deadline)
  if (!(amount > 0) || years <= 0) return null
  return (target / amount) ** (1 / years) - 1
}

// Where you should be on `date`, compounding steadily from the `start` snapshot to the target.
export function paceAt(date, start, target = MISSION.target, deadline = MISSION.deadline) {
  const share = yearsBetween(start.date, date) / yearsBetween(start.date, deadline)
  return start.amount * (target / start.amount) ** share
}

export const money = (v, compact = true) =>
  new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency: MISSION.currency,
    notation: compact ? 'compact' : 'standard',
    maximumFractionDigits: compact ? 2 : 0,
  }).format(v)

export const pct = (v) => `${(v * 100).toFixed(1)}%`
