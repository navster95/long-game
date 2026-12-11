import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { MISSION, requiredGrowth, money, pct, date as fmtDate } from '../../mission.js'
import { today, short, STALE_DAYS, MILESTONE_AMOUNTS } from '../../derive.js'
import { popXY } from '../../popover.js'
import WealthChart from '../../WealthChart.jsx'
import Books from '../../Books.jsx'
import './voyage.css'

// Decks: the plain name always stays visible next to the ship-board name.
const CATS = {
  learn: { label: 'Learn', deck: 'Navigation', code: 'NAV', hint: 'Skills and knowledge to absorb', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM15.5 8.5l-2 5-5 2 2-5z' },
  apply: { label: 'Apply', deck: 'Engineering', code: 'ENG', hint: 'Put what you learned to work', icon: 'M13 2 4 14h7l-1 8 9-12h-7z' },
  side: { label: 'Side Quests', deck: 'Exploration', code: 'EXP', hint: 'Detours that make the journey', icon: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM2.5 12a9.5 3 0 1 0 19 0 9.5 3 0 1 0-19 0' },
}
const VIEWS = {
  dashboard: { label: 'Mission', sub: 'Flight deck', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zm0 5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z' },
  review: { label: 'Review', sub: 'Systems check', icon: 'M9 11l3 3 8-8M20 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11' },
  wealth: { label: 'Wealth', sub: 'Ship’s log', icon: 'M3 17l6-6 4 4 8-8M15 7h6v6' },
  books: { label: 'Books', sub: 'Ship’s library', icon: 'M4 5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2zM4 20a2 2 0 0 1 2-2h13v3H6a2 2 0 0 1-2-1z' },
}
const BOOK_LABELS = { eyebrow: 'Ship’s library', title: 'Books', sub: 'The order to read them in, and what each one is for', queue: 'Reading order', next: 'Up next', finished: 'Read' }
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))

const Icon = ({ d, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={d} /></svg>
)

// Completion burst. Fired through a window event so it survives the row unmounting when a filter hides it.
const launch = (el, cat) => {
  if (reduced() || !el) return
  const r = el.getBoundingClientRect()
  dispatchEvent(new CustomEvent('voy-launch', { detail: { x: r.left + r.width / 2, y: r.top + r.height / 2, cat } }))
}

export default function Voyage({ m }) {
  const { goals, snaps, goal, snap, error, clearError, loaded } = m
  const [view, setViewRaw] = useState('dashboard')
  const [sel, setSel] = useState(null)
  const [fx, setFx] = useState(null)

  const setView = (v) => { setViewRaw(v); setSel(null); scrollTo(0, 0) }
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && setSel(null)
    let t
    const burst = (e) => { clearTimeout(t); setFx({ ...e.detail, key: Date.now() }); t = setTimeout(() => setFx(null), 850) }
    addEventListener('keydown', esc)
    addEventListener('voy-launch', burst)
    return () => { removeEventListener('keydown', esc); removeEventListener('voy-launch', burst); clearTimeout(t) }
  }, [])

  const selected = goals.find((g) => g.id === sel)
  const rowProps = { goal, sel, onSelect: (id) => setSel(id) }
  const navItem = (key, { label, sub, icon }, count, cls = '') => (
    <button key={key} className={`nav ${view === key ? 'active' : ''} ${cls}`} aria-current={view === key ? 'page' : undefined} onClick={() => setView(key)}>
      <Icon d={icon} size={18} />
      <span className="nav-t"><span className="nav-l">{label}</span><span className="nav-s">{sub}</span></span>
      {count != null && <span className="count" aria-label={`${count} open`}>{count}</span>}
    </button>
  )

  return (
    <div className="skin-voyage">
      <Sky />
      <div className={`shell ${selected ? 'has-inspector' : ''}`}>
        <header className="bridge">
          <div className="brand">
            <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="13" fill="none" stroke="currentColor" strokeOpacity=".35" /><ellipse cx="15" cy="15" rx="13" ry="5" fill="none" stroke="currentColor" strokeOpacity=".6" transform="rotate(-28 15 15)" /><circle cx="15" cy="15" r="4.2" fill="var(--accent)" /></svg>
            <span><b>{MISSION.name}</b><small>{money(MISSION.target)} by {MISSION.year}</small></span>
          </div>
          <nav aria-label="Mission">
            <div className="nav-group">{Object.entries(VIEWS).map(([k, v]) => navItem(k, v))}</div>
            <div className="nav-group decks" role="group" aria-label="Decks">
              {Object.entries(CATS).map(([k, v]) => navItem(k, { label: v.label, sub: v.deck, icon: v.icon }, m.categories[k].open, k))}
            </div>
          </nav>
        </header>

        <div className="stage">
          <main className="page">
            {error && (
              <div className="toast" role="alert">
                {error} <button className="link" onClick={clearError}>Dismiss</button>
              </div>
            )}
            {!loaded ? <div className="empty">Powering up…</div>
              : view === 'dashboard' ? <Dashboard m={m} go={setView} {...rowProps} />
              : view === 'review' ? <Review m={m} {...rowProps} />
              : view === 'wealth' ? <Wealth snaps={snaps} snap={snap} />
              : view === 'books' ? <Books m={m} labels={BOOK_LABELS} />
              : <GoalList key={view} cat={view} m={m} goals={goals.filter((g) => g.category === view)} {...rowProps} />}
          </main>
          {selected && <Inspector g={selected} goal={goal} onClose={() => setSel(null)} />}
        </div>
      </div>
      {fx && (
        <div key={fx.key} className={`launch ${fx.cat}`} style={{ left: fx.x, top: fx.y }} aria-hidden="true">
          <i className="ring" />
          {Array.from({ length: 10 }, (_, i) => <b key={i} style={{ '--a': `${i * 36}deg`, '--d': `${26 + (i % 3) * 8}px` }} />)}
          <svg className="rocket" width="20" height="34" viewBox="0 0 20 34"><path className="flame" d="M6 22q4 14 8 0z" /><path d="M10 1c5 5 6 12 5 20H5C4 13 5 6 10 1z" fill="currentColor" /><path d="M5 14 1 22h4zM15 14l4 8h-4z" fill="currentColor" /><circle cx="10" cy="11" r="2.2" fill="var(--bg-0)" /></svg>
        </div>
      )}
    </div>
  )
}

// Two canvases drawn once (seeded, so redraws match); the drift and twinkle are CSS transforms, so there is no per-frame JS.
function Sky() {
  const far = useRef(), near = useRef()
  useEffect(() => {
    const draw = () => {
      const root = far.current.closest('.skin-voyage')
      const col = getComputedStyle(root).getPropertyValue('--star').trim()
      const dpr = Math.min(2, devicePixelRatio || 1)
      ;[[far.current, 170, 0.9, 0.7, 7], [near.current, 55, 1.5, 1, 19]].forEach(([c, n, size, maxA, seed]) => {
        c.width = innerWidth * 1.1 * dpr; c.height = innerHeight * 1.1 * dpr
        const g = c.getContext('2d'); g.scale(dpr, dpr)
        let s = seed * 9973
        const rnd = () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
        for (let i = 0; i < n; i++) {
          const x = rnd() * c.width / dpr, y = rnd() * c.height / dpr, r = size * (0.45 + rnd() * 0.75)
          g.fillStyle = `rgba(${col},${(0.25 + rnd() * 0.75) * maxA})`
          g.beginPath(); g.arc(x, y, r, 0, 7); g.fill()
        }
      })
    }
    let raf
    const again = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(draw) }
    draw()
    const mq = matchMedia('(prefers-color-scheme: dark)')
    addEventListener('resize', again); mq.addEventListener('change', again)
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', again); mq.removeEventListener('change', again) }
  }, [])
  return (
    <div className="sky" aria-hidden="true">
      <i className="glow" />
      <canvas ref={far} className="stars far" />
      <canvas ref={near} className="stars near" />
      <i className="limb" />
    </div>
  )
}

function Header({ title, eyebrow, sub, children, aside }) {
  return (
    <header className="toolbar">
      <div>
        {eyebrow && <div className="eyebrow">{eyebrow}</div>}
        <h1>{title}</h1>
        {sub && <p className="sub">{sub}</p>}
      </div>
      <div className="toolbar-actions">{children}</div>
      {aside}
    </header>
  )
}

function Segmented({ value, options, onChange, label }) {
  return (
    <div className="segmented" role="radiogroup" aria-label={label}>
      {options.map(([k, l]) => (
        <button key={k} role="radio" aria-checked={value === k} className={value === k ? 'on' : ''} onClick={() => onChange(k)}>{l}</button>
      ))}
    </div>
  )
}

// A small orbit: track ring, travelled arc, and a planet riding the end of the arc.
function Orbit({ value, size = 34, stroke = 2.5, cat, children }) {
  const r = (size - stroke) / 2 - 2, c = size / 2, len = 2 * Math.PI * r, v = clamp(value / 100)
  const a = -Math.PI / 2 + v * 2 * Math.PI
  return (
    <svg className={`orbit ${cat || ''}`} width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      <circle className="o-track" cx={c} cy={c} r={r} strokeWidth={stroke} />
      <circle className="o-arc" cx={c} cy={c} r={r} strokeWidth={stroke} strokeDasharray={`${len * v} ${len}`} transform={`rotate(-90 ${c} ${c})`} />
      {v > 0 && v < 1 && <circle className="o-planet" cx={c + r * Math.cos(a)} cy={c + r * Math.sin(a)} r={stroke * 1.15} />}
      {children}
    </svg>
  )
}

let counted = false // the hero number counts up once per page load
function useCountUp(v) {
  const [n, setN] = useState(counted ? v : 0)
  useEffect(() => {
    if (!v || counted || reduced()) { if (v) counted = true; setN(v); return }
    counted = true
    const t0 = performance.now()
    let raf
    const step = (t) => {
      const k = Math.min(1, (t - t0) / 900)
      setN(v * (1 - (1 - k) ** 3))
      if (k < 1) raf = requestAnimationFrame(step)
    }
    raf = requestAnimationFrame(step)
    return () => cancelAnimationFrame(raf)
  }, [v])
  return n
}

function Dashboard({ m, go, goal, sel, onSelect }) {
  const { snap, latest, countdown: cd, upNext, pace, requiredGrowth: growth, totals } = m
  const [start, setStart] = useState('')
  const shown = useCountUp(latest?.amount || 0)
  const dateLabel = fmtDate(new Date(), { weekday: 'long', month: 'long', year: undefined, timeZone: undefined })
  const submit = (e) => {
    e.preventDefault()
    const n = Number(start)
    if (start === '' || !(n > 0)) return
    snap.add({ date: today(), amount: n })
    setStart('')
  }
  const paceWord = pace.status === 'ahead' ? '▲ Ahead of pace' : pace.status === 'behind' ? '▼ Behind pace' : pace.status === 'baseline' ? '● Baseline set' : '○ Awaiting data'
  const paceNote = pace.diff == null ? (pace.status === 'baseline' ? 'Log another snapshot to measure pace' : 'Log a positive net worth') : `${short(Math.abs(pace.diff))} ${pace.diff >= 0 ? 'above' : 'below'} the required course`
  const sShip = latest ? logPos(latest.amount, m.first) : 0

  return (
    <>
      <div className="cockpit">
      <section className="hero" aria-label={latest ? 'Net worth' : 'Starting point'}>
        <div className="hero-main">
          <div className="eyebrow">{dateLabel}</div>
          {latest ? (
            <>
              <div className="big">{money(shown, false)}</div>
              <div className="of"><b>{pct(Math.max(0, latest.amount) / MISSION.target)}</b> of {money(MISSION.target, false)} · logged {fmtDate(latest.date)}</div>
            </>
          ) : (
            <>
              <h1 className="ask">Where does the voyage begin?</h1>
              <p className="line">Log your net worth today and your course to {money(MISSION.target, false)} by {MISSION.deadline.slice(0, 4)} lights up.</p>
              <form className="start" onSubmit={submit}>
                <span aria-hidden="true">{MISSION.symbol}</span>
                <input type="number" step="any" min="0" aria-label={`Net worth today in ${MISSION.currency}`} placeholder="Net worth today" value={start} onChange={(e) => setStart(e.target.value)} />
                <button className="btn primary" disabled={!(Number(start) > 0)}>Log</button>
              </form>
            </>
          )}
        </div>
        <div className="mclock">
          <div className="eyebrow">Mission clock</div>
          <div className="t">T–{cd.years}y {cd.restDays}d</div>
          <div className="of">{cd.days.toLocaleString()} days to arrival</div>
        </div>
      </section>

      <FlightPath m={m} />
      </div>

      <section className="telemetry" aria-label="Telemetry">
        <div className={`tel ${pace.status}`}><span className="k">Pace</span><b>{paceWord}</b><span className="n">{paceNote}</span></div>
        <div className="tel"><span className="k">Required growth</span><b className="mono">{growth != null ? `${pct(growth)} / yr` : '—'}</b><span className="n">to arrive on {fmtDate(MISSION.deadline)}</span></div>
        <div className="tel"><span className="k">Course flown</span><b className="mono">{latest ? `${Math.round(sShip * 100)}%` : '—'}</b><span className="n">of the log-scale route</span></div>
        <div className="tel"><span className="k">Objectives</span><b className="mono">{totals.done}<i> / {totals.goals}</i></b><span className="n">{totals.open} still open</span></div>
      </section>

      <h2 className="sec"><span>Decks</span></h2>
      <ul className="decks-grid">
        {Object.entries(CATS).map(([k, c]) => {
          const cat = m.categories[k]
          return (
            <li key={k}>
              <button className={`deck ${k}`} onClick={() => go(k)} aria-label={`${c.label}, ${c.deck} deck: ${cat.done} of ${cat.total} done, ${cat.avgProgress}% average progress`}>
                <Orbit value={cat.avgProgress} size={64} stroke={4} cat={k}><g className="o-glyph" transform="translate(20 20)"><path d={c.icon} transform="scale(.9)" /></g></Orbit>
                <span className="deck-t">
                  <span className="eyebrow">{c.deck} deck</span>
                  <span className="deck-n">{c.label}</span>
                  <span className="deck-m">{cat.done} of {cat.total} done · {cat.open} open</span>
                </span>
                <span className="mono deck-p">{cat.avgProgress}%</span>
              </button>
            </li>
          )
        })}
      </ul>

      <h2 className="sec"><span>Up next</span></h2>
      {upNext.length ? <ul className="log">{upNext.map((g) => <Row key={g.id} g={g} goal={goal} sel={sel} onSelect={onSelect} showCat />)}</ul>
        : <div className="empty-card">Nothing open. Pick a deck above and chart your next objective.</div>}
    </>
  )
}

// Position along the course (0..1) for a net worth, on one log scale shared by milestones, ship and ghost.
const HI = Math.log10(MISSION.target)
const LO0 = Math.log10(MILESTONE_AMOUNTS[0])
const loOf = (first) => Math.log10(Math.min(first?.amount || MILESTONE_AMOUNTS[0], MILESTONE_AMOUNTS[0]) / 2)
const logPos = (v, first) => clamp((Math.log10(Math.max(v, 1)) - loOf(first)) / (HI - loOf(first)))

function useWidth(ref) {
  const [w, setW] = useState(900)
  useLayoutEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.round(e.contentRect.width)))
    ro.observe(ref.current); setW(ref.current.clientWidth)
    return () => ro.disconnect()
  }, [ref])
  return w
}

function FlightPath({ m }) {
  const { milestones, timeline, latest, first, pace } = m
  const box = useRef()
  const w = Math.max(280, useWidth(box))
  const [hov, setHov] = useState(null)
  const [pin, setPin] = useState(null)
  const narrow = w < 600
  const H = narrow ? 320 : 480
  const padL = narrow ? 26 : 50, padR = narrow ? 44 : 78
  const sOf = (v) => logPos(v, first)
  const pt = (s) => ({ x: padL + s * (w - padL - padR), y: H * 0.9 - s * H * 0.56 + Math.sin(s * Math.PI * 2.4 + 0.5) * H * 0.07 })
  const ang = (s) => { const a = pt(Math.max(0, s - 0.004)), b = pt(Math.min(1, s + 0.004)); return Math.atan2(b.y - a.y, b.x - a.x) }
  const at = (s, off) => { const p = pt(s), a = ang(s); return { x: p.x + Math.sin(a) * off, y: p.y - Math.cos(a) * off } } // off > 0: above the course
  const trace = (s0, s1) => { const n = Math.max(2, Math.ceil((s1 - s0) * 140)); return Array.from({ length: n + 1 }, (_, i) => { const p = pt(s0 + ((s1 - s0) * i) / n); return `${i ? 'L' : 'M'}${p.x.toFixed(1)} ${p.y.toFixed(1)}` }).join('') }

  const hasData = !!latest && latest.amount > 0
  const sShip = hasData ? sOf(latest.amount) : 0
  const ship = pt(sShip), shipA = ang(sShip)
  const ghost = pace.status === 'ahead' || pace.status === 'behind' ? { s: sOf(pace.expected), v: pace.expected } : null

  const ms = milestones.map((x, i) => {
    const s = sOf(x.amount), r = 5 + (11 * (Math.log10(x.amount) - LO0)) / (HI - LO0)
    return { ...x, s, r, i, p: pt(s), last: x.amount === MISSION.target }
  })
  // Year waypoints: where the required course sits at each year-end. Before any data, spread them evenly.
  const way = !first ? [] : timeline.map((c, i) => ({ ...c, s: c.pace > 0 ? sOf(c.pace) : (i + 1) / timeline.length }))
  const wayLabels = []
  for (const c of [...way].reverse()) {
    const p = pt(c.s)
    if ((MISSION.year - c.year) % 5 === 0 || c.isNow) if (wayLabels.every((o) => Math.hypot(o.x - p.x, o.y - p.y) > 54)) wayLabels.push({ ...c, ...p })
  }

  const reachedList = ms.filter((x) => x.reached)
  const hots = [
    ...ms.map((x) => ({
      id: `m${x.amount}`, p: x.p, size: Math.max(28, x.r * 2 + 10),
      title: x.last ? `${money(x.amount)} · Arrival` : money(x.amount),
      lines: x.reached ? [`Reached ${fmtDate(x.date)}`] : [x.last ? `Due ${fmtDate(MISSION.deadline)}` : 'Not yet reached', hasData ? `${(x.amount / latest.amount).toFixed(x.amount / latest.amount < 10 ? 1 : 0)}× current net worth` : 'Log a snapshot to measure the distance'],
      label: `${money(x.amount)} ${x.last ? 'arrival' : 'station'}: ${x.reached ? `reached ${fmtDate(x.date)}` : 'not yet reached'}`,
    })),
    ...(ghost ? [{ id: 'ghost', p: pt(ghost.s), size: 30, title: 'Required pace today', lines: [money(ghost.v, false), `${pace.diff >= 0 ? '▲' : '▼'} you are ${short(Math.abs(pace.diff))} ${pace.diff >= 0 ? 'ahead' : 'behind'}`], label: `Required pace today: ${money(ghost.v)}` }] : []),
    ...(hasData ? [{ id: 'ship', p: ship, size: 36, title: 'Your ship', lines: [money(latest.amount, false), `Logged ${fmtDate(latest.date)}`, `${Math.round(sShip * 100)}% of the course flown`], label: `Your ship at ${money(latest.amount)}, ${Math.round(sShip * 100)} percent of the course flown` }] : []),
  ]
  const shownId = hov ?? pin
  const sh = hots.find((h) => h.id === shownId)
  useEffect(() => {
    if (!pin) return
    const away = (e) => !e.target.closest?.('.hot') && setPin(null)
    const esc = (e) => e.key === 'Escape' && setPin(null)
    addEventListener('pointerdown', away); addEventListener('keydown', esc)
    return () => { removeEventListener('pointerdown', away); removeEventListener('keydown', esc) }
  }, [pin])

  const alt = `Flight path: ${hasData ? `net worth ${money(latest.amount)}, ${Math.round(sShip * 100)} percent of the course to ${money(MISSION.target)}` : 'no snapshot logged yet'}. ${reachedList.length} of ${ms.length} stations reached.`
  return (
    <figure className="flight" role="group" aria-label={`Flight path to ${MISSION.year}`}>
      <div className="flight-box" ref={box} style={{ height: H }}>
        <svg width={w} height={H} viewBox={`0 0 ${w} ${H}`} aria-hidden="true" focusable="false">
          <defs>
            <linearGradient id="voy-trail" x1="0" x2="1"><stop offset="0" stopColor="var(--accent)" stopOpacity=".15" /><stop offset="1" stopColor="var(--accent)" /></linearGradient>
            <radialGradient id="voy-lit" cx=".35" cy=".3" r=".85"><stop offset="0" stopColor="var(--planet-hi)" /><stop offset="1" stopColor="var(--accent)" /></radialGradient>
            <radialGradient id="voy-halo"><stop offset="0" stopColor="var(--accent)" stopOpacity=".45" /><stop offset="1" stopColor="var(--accent)" stopOpacity="0" /></radialGradient>
          </defs>
          <path className="fp-course" d={trace(0, 1)} />
          {hasData && sShip > 0 && <path className="fp-trail-glow" d={trace(0, sShip)} />}
          {hasData && sShip > 0 && <path className="fp-trail" d={trace(0, sShip)} stroke="url(#voy-trail)" />}

          {way.map((c) => { const p = pt(c.s); return <circle key={c.year} className={`fp-way ${c.isNow ? 'now' : c.isFuture ? 'future' : 'past'}`} cx={p.x} cy={p.y} r={c.isNow ? 3.4 : 2.2} /> })}
          {wayLabels.filter((c) => ![hasData && ship, ghost && pt(ghost.s)].some((o) => o && Math.hypot(o.x - c.x, o.y - c.y) < 40)).map((c) => { const near = ms.find((x) => Math.hypot(x.p.x - c.x, x.p.y - c.y) < x.r + 22); const t = at(c.s, -(near ? near.r + 16 : 17)); return <text key={c.year} className="fp-year" x={t.x} y={t.y + 3} textAnchor="middle">{narrow ? `’${String(c.year).slice(2)}` : c.year}</text> })}

          {ms.map((x) => {
            const l = at(x.s, x.r + 14 + (narrow ? x.i % 3 : x.i % 2) * (narrow ? 13 : 17))
            return (
              <g key={x.amount} className={`fp-ms ${x.reached ? 'lit' : 'dim'} ${shownId === `m${x.amount}` ? 'on' : ''}`}>
                {x.reached && <circle cx={x.p.x} cy={x.p.y} r={x.r * 2.4} fill="url(#voy-halo)" />}
                {x.last && <ellipse className="ring" cx={x.p.x} cy={x.p.y} rx={x.r * 1.9} ry={x.r * 0.55} transform={`rotate(-24 ${x.p.x} ${x.p.y})`} />}
                <circle className="body" cx={x.p.x} cy={x.p.y} r={x.r} />
                <text className="lbl" x={l.x} y={l.y} textAnchor="middle">{x.last ? (narrow ? short(MISSION.target) : `Arrival · ${short(MISSION.target)}`) : short(x.amount)}</text>
                {!narrow && <text className="sub" x={l.x} y={l.y + 12} textAnchor="middle">{x.reached ? fmtDate(x.date) : x.last ? fmtDate(MISSION.deadline) : ''}</text>}
              </g>
            )
          })}

          {ghost && (() => { const p = pt(ghost.s); return <g className="fp-ghost"><circle cx={p.x} cy={p.y} r="11" /><text x={at(ghost.s, -26).x} y={at(ghost.s, -26).y + 3} textAnchor="middle">required</text></g> })()}

          <g className={`fp-ship ${hasData ? '' : 'idle'}`} transform={`translate(${ship.x} ${ship.y}) rotate(${(shipA * 180) / Math.PI})`}>
            {hasData && <circle className="pulse" r="15" />}
            <path className="flame" d="M-9 0 Q-17 -3.5 -24 0 Q-17 3.5 -9 0z" />
            <path className="hull" d="M12 0C6 -4 0 -5 -8 -6.5L-5 0 -8 6.5C0 5 6 4 12 0z" />
            <circle className="cabin" cx="3" cy="0" r="1.8" />
          </g>
          {!hasData && <text className="fp-pad" x={ship.x + 16} y={ship.y + 24}>launch pad</text>}
          {hasData && <text className="fp-you" x={at(sShip, -30).x} y={at(sShip, -30).y + 3} textAnchor="middle">YOU</text>}
        </svg>

        {hots.map((h) => (
          <button key={h.id} className={`hot ${shownId === h.id ? 'on' : ''} ${pin === h.id ? 'pinned' : ''}`} aria-label={h.label} aria-pressed={pin === h.id}
            style={{ left: h.p.x, top: h.p.y, width: h.size, height: h.size }}
            onMouseEnter={() => setHov(h.id)} onMouseLeave={() => setHov(null)} onFocus={() => setHov(h.id)} onBlur={() => setHov(null)}
            onClick={() => setPin(pin === h.id ? null : h.id)} />
        ))}
        {sh && (
          <div className="fp-pop" aria-hidden="true" style={{ left: sh.p.x, top: sh.p.y, ...popXY(sh.p.x / w, sh.p.y / H) }}>
            <b>{sh.title}</b>
            {sh.lines.map((l) => <div key={l}>{l}</div>)}
          </div>
        )}
      </div>
      <figcaption className="fp-cap">
        <span><i className="k trail" /> Distance flown</span>
        <span><i className="k course" /> Course ahead</span>
        <span><i className="k planet" /> Station reached</span>
        <span><i className="k outline" /> Station ahead</span>
        {ghost && <span><i className="k ghost" /> Required pace today</span>}
        <span className="grow">Log scale: equal distances mean equal multiples of wealth.</span>
      </figcaption>
      <div className="sr">
        <p>{alt} {pace.status === 'ahead' || pace.status === 'behind' ? `You are ${short(Math.abs(pace.diff))} ${pace.status === 'ahead' ? 'ahead of' : 'behind'} the required pace.` : ''}</p>
        <ul>{ms.map((x) => <li key={x.amount}>{money(x.amount)}: {x.reached ? `reached ${fmtDate(x.date)}` : 'not yet reached'}</li>)}</ul>
      </div>
    </figure>
  )
}

const Readout = ({ value }) => <span className="readout mono">{value}%</span>

function Row({ g, goal, sel, onSelect, showCat }) {
  const overdue = !g.done && g.due && g.due < today()
  const c = CATS[g.category]
  return (
    <li className={`row ${g.category} ${g.done ? 'done' : ''} ${sel === g.id ? 'sel' : ''}`}>
      <button role="checkbox" aria-checked={!!g.done} aria-label={`Mark "${g.title}" ${g.done ? 'not done' : 'done'}`} className="check"
        onClick={(e) => { if (!g.done) launch(e.currentTarget, g.category); goal.toggle(g) }}>
        <Orbit value={g.done ? 100 : g.progress} size={36} stroke={2.6} cat={g.category}>
          <path className="o-tick" d="M12.5 18.5l4 4 7-8" />
        </Orbit>
      </button>
      <button className="row-body" aria-current={sel === g.id ? 'true' : undefined} onClick={() => onSelect(sel === g.id ? null : g.id)}>
        <span className="row-text">
          <span className="row-title">{g.title}</span>
          <span className="row-meta">
            <span className="code">{c.code}-{String(g.id).padStart(2, '0')}</span>
            {showCat && <span className="chip"><Icon d={c.icon} size={12} />{c.label}</span>}
            {g.due && <span className={overdue ? 'overdue' : ''}>{overdue ? '⚠ Overdue · ' : 'Due '}{fmtDate(g.due)}</span>}
            {g.notes && <span className="note-preview">{g.notes}</span>}
          </span>
        </span>
        <Readout value={g.done ? 100 : g.progress} />
      </button>
    </li>
  )
}

function GoalList({ cat, m, goals, goal, sel, onSelect }) {
  const [filter, setFilter] = useState('active')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const input = useRef(null)
  const c = CATS[cat], stat = m.categories[cat]
  const shown = goals.filter((g) => (filter === 'all' ? true : filter === 'done' ? g.done : !g.done))
  const submit = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    goal.add({ title, category: cat, due: due || null })
    setTitle('')
    setDue('')
  }
  return (
    <div className={`deckpage ${cat}`}>
      <Header title={c.label} eyebrow={`${c.deck} deck`} sub={c.hint}
        aside={<div className="deck-gauge"><Orbit value={stat.avgProgress} size={76} stroke={5} cat={cat}><text className="o-num" x="38" y="43" textAnchor="middle">{stat.avgProgress}%</text></Orbit><span>{stat.done} of {stat.total} done</span></div>}>
        <Segmented label="Show" value={filter} onChange={setFilter} options={[['active', 'Active'], ['done', 'Done'], ['all', 'All']]} />
        <button className="btn" onClick={() => input.current?.focus()}>+ New Goal</button>
      </Header>
      <ul className="log">
        {shown.map((g) => <Row key={g.id} g={g} goal={goal} sel={sel} onSelect={onSelect} />)}
        <li className="row new">
          <form onSubmit={submit}>
            <span className="plus" aria-hidden="true">+</span>
            <input ref={input} aria-label="New goal" placeholder="New Goal" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} />
            <input type="date" aria-label="Due date" value={due} onChange={(e) => setDue(e.target.value)} />
          </form>
        </li>
      </ul>
      {!shown.length && <p className="hint">{filter === 'done' ? 'Nothing landed on this deck yet. Keep burning.' : 'No open objectives. Type one above and press Return.'}</p>}
    </div>
  )
}

function Inspector({ g, goal, onClose }) {
  const [progress, setProgress] = useState(g.progress)
  const [title, setTitle] = useState(g.title)
  const [notes, setNotes] = useState(g.notes)
  useEffect(() => { setProgress(g.progress); setTitle(g.title); setNotes(g.notes) }, [g])
  const saveProgress = (e) => {
    if (progress === g.progress) return
    if (progress === 100 && !g.done) launch(e.currentTarget, g.category)
    goal.patch(g.id, { progress, done: progress === 100 })
  }
  const saveTitle = () => (title.trim() && title !== g.title ? goal.patch(g.id, { title }) : setTitle(g.title))
  const c = CATS[g.category]

  return (
    <aside className={`inspector ${g.category}`} aria-label="Goal details">
      <div className="insp-head">
        <span className="insp-cat"><Icon d={c.icon} size={14} />{c.deck} · {c.label}</span>
        <button className="icon-btn" aria-label="Close inspector" onClick={onClose}><Icon d="M6 6l12 12M18 6L6 18" size={14} /></button>
      </div>
      <div className="insp-body" key={g.id}>
        <input className="insp-title" aria-label="Goal title" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        <Segmented label="Category" value={g.category} onChange={(k) => k !== g.category && goal.patch(g.id, { category: k })}
          options={Object.entries(CATS).map(([k, v]) => [k, v.label])} />
        <h3 className="sec"><span>Progress</span></h3>
        <div className="pad prog">
          <Orbit value={progress} size={58} stroke={4} cat={g.category} />
          <div className="insp-pct mono">{progress}%</div>
        </div>
        <input type="range" style={{ '--p': `${progress}%` }} min="0" max="100" step="5" value={progress} aria-label="Progress" onChange={(e) => setProgress(Number(e.target.value))}
          onPointerUp={saveProgress} onKeyUp={saveProgress} onBlur={saveProgress} />
        <h3 className="sec"><span>Due</span></h3>
        <div className="pad due">
          <input type="date" aria-label="Due date" value={g.due || ''} onChange={(e) => goal.patch(g.id, { due: e.target.value || null })} />
          {g.due && <button className="link" onClick={() => goal.patch(g.id, { due: null })}>Clear</button>}
        </div>
        <h3 className="sec"><span>Notes</span></h3>
        <textarea aria-label="Notes" placeholder="Notes, links, what done looks like…" value={notes} maxLength={2000} rows={5}
          onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== g.notes && goal.patch(g.id, { notes })} />
        <div className="insp-actions">
          <button className="btn primary wide" onClick={(e) => { if (!g.done) launch(e.currentTarget, g.category); goal.toggle(g) }}>
            {g.done ? 'Mark as Incomplete' : 'Mark as Complete'}
          </button>
          <button className="btn danger wide" onClick={() => confirm(`Delete "${g.title}"?`) && goal.remove(g.id)}>Delete Goal</button>
        </div>
      </div>
    </aside>
  )
}

function Review({ m, goal, sel, onSelect }) {
  const sections = [
    ['Overdue', 'Missed windows', 'Past their due date', m.overdue, 'Nothing overdue. Every window made.'],
    ['Stalled', 'Drifting', `No update in ${STALE_DAYS}+ days`, m.stalled, 'Nothing stalled. Everything is under thrust.'],
    ['Almost there', 'Final approach', '75% or more, finish these', m.almost, 'Nothing on final approach yet.'],
    ['Recent wins', 'Landings', 'Completed in the last 30 days', m.recent, 'No landings in the last 30 days, yet.'],
  ]
  return (
    <>
      <Header title="Review" eyebrow="Systems check" sub="Where things stand, what needs a push" />
      {sections.map(([title, eyebrow, sub, list, none]) => (
        <section key={title}>
          <h2 className="sec"><span>{title}</span><em>{eyebrow}</em><span className="count">{list.length}</span><span className="sec-sub">{sub}</span></h2>
          {list.length ? <ul className="log">{list.map((g) => <Row key={g.id} g={g} goal={goal} sel={sel} onSelect={onSelect} showCat />)}</ul>
            : <div className="empty-card small">{none}</div>}
        </section>
      ))}
    </>
  )
}

function Wealth({ snaps, snap }) {
  const [date, setDate] = useState(today())
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const n = Number(amount)
    if (amount === '' || !Number.isFinite(n)) return
    snap.add({ date, amount: n, note })
    setAmount('')
    setNote('')
  }
  return (
    <>
      <Header title="Wealth" eyebrow="Ship’s log" sub={`Net-worth snapshots toward ${money(MISSION.target)} (${MISSION.currency})`} />
      <h2 className="sec"><span>Log a snapshot</span></h2>
      <form className="panel form" onSubmit={submit}>
        <label className="frow">Date<input type="date" aria-label="Snapshot date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
        <label className="frow">Net worth<input type="number" step="any" aria-label={`Net worth in ${MISSION.currency}`} placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} required /></label>
        <label className="frow">Note<input aria-label="Note" placeholder="Optional" value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} /></label>
        <div className="frow end"><button className="btn primary">Log</button></div>
      </form>
      <h2 className="sec"><span>Trajectory</span></h2>
      <section className="panel chart-panel"><WealthChart snaps={snaps} /></section>
      <h2 className="sec"><span>Snapshots</span></h2>
      {snaps.length ? (
        <section className="panel tbl">
          <table className="table">
            <thead><tr><th>Date</th><th className="num">Net worth</th><th className="num hide-n">Needed / yr</th><th className="hide-n">Note</th><th><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {[...snaps].reverse().map((s) => {
                const g = requiredGrowth(s.amount, s.date)
                return (
                  <tr key={s.id}>
                    <td className="mono">{fmtDate(s.date)}</td>
                    <td className="num mono">{money(s.amount, false)}</td>
                    <td className="num mono hide-n">{g != null ? pct(g) : '—'}</td>
                    <td className="muted hide-n">{s.note}</td>
                    <td><button className="icon-btn danger" aria-label={`Delete snapshot ${fmtDate(s.date)}`} onClick={() => confirm(`Delete snapshot from ${fmtDate(s.date)}?`) && snap.remove(s.id)}>
                      <Icon d="M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14" size={15} /></button></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </section>
      ) : <div className="empty-card">No snapshots yet. Log your net worth above and the trajectory to {money(MISSION.target)} appears.</div>}
    </>
  )
}
