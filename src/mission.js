// The mission lives in the database (see applyMission). VITE_MISSION_* in .env.local only pre-fill the setup form and seed MISSION_DEFAULTS.
const env = import.meta.env ?? {} // undefined under `node --test`
const warn = (name, v, fallback) => console.warn(`[mission] ignoring invalid ${name}="${v}", using ${fallback}`)

const validDate = (s) => /^\d{4}-\d{2}-\d{2}$/.test(s) && new Date(`${s}T00:00:00Z`).toISOString().slice(0, 10) === s
const validCurrency = (c) => {
  if (!/^[A-Za-z]{3}$/.test(c)) return false
  try { new Intl.NumberFormat(undefined, { style: 'currency', currency: c }); return true } catch { return false }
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

export const MISSION_DEFAULTS = { name, target, deadline, currency }

// The one place a currency picks its number locale: INR groups in lakh and crore.
export const localeOf = (c) => (c === 'INR' ? 'en-IN' : undefined)
const symbolOf = (c) => new Intl.NumberFormat(localeOf(c), { style: 'currency', currency: c, currencyDisplay: 'narrowSymbol' }).formatToParts(0).find((p) => p.type === 'currency').value

export const MISSION = { name, target, currency, locale: localeOf(currency), symbol: symbolOf(currency), deadline, year: +deadline.slice(0, 4) }

// Mutates MISSION in place so every importer sees the saved values. Call before importing modules that read it at load.
export function applyMission(s) {
  Object.assign(MISSION, { name: s.name, target: s.target, currency: s.currency, locale: localeOf(s.currency), symbol: symbolOf(s.currency), deadline: s.deadline, year: +s.deadline.slice(0, 4) })
}

// Shared by the setup form and the API. Returns normalized `value` and a field -> message map.
export function validateMission(input) {
  const b = input ?? {}
  const errors = {}
  const n = typeof b.name === 'string' ? b.name.trim() : ''
  if (n.length < 1 || n.length > 60) errors.name = 'Give it a name of 1 to 60 characters'
  const t = typeof b.target === 'number' || (typeof b.target === 'string' && b.target.trim() !== '') ? Number(b.target) : NaN
  if (!(Number.isFinite(t) && t > 0)) errors.target = 'Target must be a number above 0'
  const d = typeof b.deadline === 'string' ? b.deadline : ''
  if (!validDate(d)) errors.deadline = 'Pick a real date'
  const c = typeof b.currency === 'string' ? b.currency.trim().toUpperCase() : ''
  if (!validCurrency(c)) errors.currency = 'Use a 3-letter currency code, like USD or EUR'
  const ok = Object.keys(errors).length === 0
  return { ok, value: ok ? { name: n, target: t, deadline: d, currency: c } : null, errors }
}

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

// Negatives always show in parentheses, compact or full: (₹2.5L), ($1,234). opts: { currency } overrides MISSION, e.g. for the setup preview.
const render = (v, opts, digits) => {
  const currency = opts.currency ?? MISSION.currency
  const locale = opts.currency ? localeOf(opts.currency) : MISSION.locale
  const fmt = (x) => new Intl.NumberFormat(locale, { style: 'currency', currency, ...digits }).format(x)
  return v < 0 ? `(${fmt(-v)})` : fmt(v)
}

export const money = (v, compact = true, opts = {}) =>
  render(v, opts, compact ? { notation: 'compact', maximumFractionDigits: 2 } : { notation: 'standard', maximumFractionDigits: 0 })

export const short = (v, opts = {}) => render(v, opts, { notation: 'compact', maximumSignificantDigits: 3 })

// The one date format: "31 Dec 2036". Plain YYYY-MM-DD is read as UTC midnight so it never shifts a day. opts: Intl options (or { locale }), e.g. { year: undefined } for "31 Dec".
export const date = (v, { locale = MISSION.locale, ...opts } = {}) =>
  new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC', ...opts }).format(v instanceof Date ? v : new Date(/^\d{4}-\d{2}-\d{2}$/.test(v) ? `${v}T00:00:00Z` : v))

export const pct = (v) => `${(v * 100).toFixed(1)}%`
