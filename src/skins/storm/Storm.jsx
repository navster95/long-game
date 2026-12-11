import { useEffect, useRef, useState } from 'react'
import { MISSION, money, pct } from '../../mission.js'
import { today, daysSince, STALE_DAYS, short, FLOOR } from '../../derive.js'
import { popX } from '../../popover.js'
import WealthChart from '../../WealthChart.jsx'
import { SEALS, VOWS, powerFill, resolve, rival, sealFor, daysLate, fmtDate, crowVectors, FILAMENT } from './storm.js'
import Books from '../../Books.jsx'
import './storm.css'

const useReduced = () => {
  const [r, setR] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion: reduce)'), f = () => setR(q.matches)
    q.addEventListener('change', f)
    return () => q.removeEventListener('change', f)
  }, [])
  return r
}
const ZIG = `M0 20${Array.from({ length: 39 }, (_, i) => ` L${(i + 1) * 10} ${[8, 31, 12, 28, 6, 33, 15, 26, 10][i % 9]}`).join('')} L400 20`
const isBroken = (g) => !g.done && g.due && g.due < today()

/* ---------- hand-drawn 24px icons ---------- */
const ICONS = {
  bolt: 'M13 2L5 14h6l-1 8 9-13h-6z',
  cliff: 'M2 21l6-11 4 6 3-4 7 9zM17 3.500a2.500 2.500 0 1 0 .01 0',
  learn: 'M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6',
  apply: 'M5 19L19 5M15 5h4v4M3 21l2.500-2.500M6.500 14.500l3 3',
  side: 'M12 3a9 9 0 1 0 .01 0zM15.500 8.500l-2 5-5 2 2-5z',
  reckon: 'M12 3v18M5 7h14M5 7l-3 7a3 3 0 0 0 6 0zM19 7l-3 7a3 3 0 0 0 6 0zM8 21h8',
  tome: 'M6 3h12v15H6a2 2 0 0 0 0 3h12M6 3v15M10 8h5M10 11h5',
  power: 'M12 2l8.500 5v10L12 22l-8.500-5V7zM13 7l-4 6h3l-1 4 4-6h-3z',
  check: 'M5 12.500l4.500 4.500L19 7',
  plus: 'M12 5v14M5 12h14',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5',
  pencil: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  close: 'M6 6l12 12M18 6L6 18',
  broken: 'M13 2L7 11h3M15 11h3l-7 11 1-8',
  faded: 'M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.500 4.500 0 0 1-.5 9z',
  almost: 'M20 9a9 9 0 1 0 1.500 6M13 6l-4 6h3l-1 5 4-6h-3z',
  lock: 'M6 11h12v9H6zM8 11V8a4 4 0 0 1 8 0v3',
  dash: 'M5 12h14',
  hex: 'M12 3l7.800 4.500v9L12 21l-7.800-4.500v-9z',
  cloud: 'M7 18a4 4 0 0 1-.5-8A6 6 0 0 1 18 9a4.500 4.500 0 0 1-.5 9zM9 21l1-2M14 21l1-2',
}
const Ic = ({ n, size = 18, className }) => (
  <svg className={`ic ${className || ''}`} viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={ICONS[n]} /></svg>
)
const VOW_ICON = { learn: 'learn', apply: 'apply', side: 'side' }
const CatChip = ({ cat }) => (
  <span className={`chip c-${cat}`}><Ic n={VOW_ICON[cat]} size={14} />{VOWS[cat].name}<small>{VOWS[cat].plain}</small></span>
)

/* ---------- the filament: a thin lightning meter ---------- */
function Filament({ p, label, big }) {
  const zig = <path d={FILAMENT} fill="none" vectorEffect="non-scaling-stroke" />
  return (
    <div className={`fil ${big ? 'big' : ''}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-valuetext={`${p}%`}>
      <svg className="fil-dim" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false">{zig}</svg>
      <svg className="fil-lit" viewBox="0 0 100 10" preserveAspectRatio="none" aria-hidden="true" focusable="false" style={{ clipPath: `inset(0 ${100 - p}% 0 0)` }}>{zig}</svg>
      <span className="fil-pct" aria-hidden="true">{p}%</span>
    </div>
  )
}

/* ---------- the storm scene ---------- */
const FIG = (
  <g>
    <g className="fig-tail"><path d="M-9 -96C-30 -94-54 -82-80 -88l16 10-16 7 20 6-14 8 18 5C-44 -46-34 -22-28 0L-12 0z" /></g>
    <path d="M-9 -96C-12 -70-20 -30-24 0H18C15 -30 13 -70 9 -96z" />
    <path d="M-9 -94C-10 -108-3 -120 8 -117 15 -114 15 -104 12 -96L9 -91H-9zM-4 -118L-24 -113-8 -106z" />
    <path className="fig-sword" d="M3 -50L-42 -38" />
    <path className="fig-hilt" d="M3 -50l10 -3M8 -56l-2 10" />
    <path className="fig-rim" d="M9 -96C12 -70 14 -30 18 0M8 -117C14 -113 15 -104 12 -97" />
  </g>
)
function Crow({ x, y, s = 1, d, delay }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="crow" style={{ animationDuration: `${d}s`, animationDelay: `${delay}s` }}><path d="M0 0c3-6 7-6 10-1 3-5 7-5 10 1-4-2-7-1-10 3-3-4-6-5-10-3z" /></g>
    </g>
  )
}
function Scene() {
  return (
    <svg className="scene" viewBox="0 0 1000 560" preserveAspectRatio="xMidYMax slice" role="img" aria-label="A moonlit cliff in a storm. A lone cloaked figure stands on the edge facing a distant glow on the horizon, with a faint rival silhouette on a far spire and crows drifting through the clouds.">
      <defs>
        <linearGradient id="stm-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sky-a)" /><stop offset=".72" stopColor="var(--sky-b)" /><stop offset="1" stopColor="var(--sky-c)" /></linearGradient>
        <radialGradient id="stm-glow"><stop offset="0" stopColor="var(--moon-glow)" stopOpacity=".8" /><stop offset="1" stopColor="var(--moon-glow)" stopOpacity="0" /></radialGradient>
        <radialGradient id="stm-beacon"><stop offset="0" stopColor="var(--beacon)" stopOpacity=".9" /><stop offset="1" stopColor="var(--beacon)" stopOpacity="0" /></radialGradient>
        <filter id="stm-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="13" /></filter>
        <g id="stm-fig">{FIG}</g>
      </defs>
      <rect width="1000" height="560" fill="url(#stm-sky)" />
      <g transform="translate(0 120)">
      <circle cx="790" cy="96" r="200" fill="url(#stm-glow)" />
      <g filter="url(#stm-soft)" className="clouds">
        <g className="cl-a"><ellipse cx="120" cy="70" rx="190" ry="34" /><ellipse cx="400" cy="46" rx="230" ry="38" /><ellipse cx="690" cy="62" rx="170" ry="30" /><ellipse cx="930" cy="40" rx="150" ry="32" /></g>
        <g className="cl-b"><ellipse cx="220" cy="140" rx="210" ry="30" /><ellipse cx="560" cy="130" rx="200" ry="28" /><ellipse cx="880" cy="150" rx="170" ry="26" /></g>
      </g>
      <circle className="moon-disc" cx="790" cy="96" r="38" />
      <circle className="moon-pit" cx="777" cy="86" r="8" /><circle className="moon-pit" cx="803" cy="108" r="6" /><circle className="moon-pit" cx="798" cy="80" r="3.500" />
      <g className="clouds"><g filter="url(#stm-soft)"><ellipse className="cl-front" cx="830" cy="170" rx="120" ry="12" /><ellipse className="cl-front" cx="470" cy="104" rx="150" ry="12" /></g></g>
      <path className="far" d="M0 318l60-26 50 14 70-34 60 30 80-22 70 24 90-30 70 22 100-26 90 24 70-18 100 22 80-20 100 30v70H0z" />
      <ellipse cx="925" cy="316" rx="90" ry="40" fill="url(#stm-beacon)" className="beacon" />
      <path className="beam" d="M925 316V150" />
      <path className="sea" d="M0 330h1000v110H0z" />
      <g className="glints"><path d="M840 340h60M880 350h70M820 362h46M900 372h80M860 388h50M770 404h70M930 410h50" /></g>
      <g className="spire"><path d="M690 332l8-52 6 16 8-36 8 40 8-12 6 44z" /><g transform="translate(718 284) scale(-.5 .5)" className="rival-fig"><use href="#stm-fig" /></g></g>
      <g className="bolt"><path d="M598 58l-14 54 22-8-18 66 26-12-20 88 12-6" /><path d="M606 104l30 28-12 4 22 30" /></g>
      <path className="cliff" d="M0 430V292l70-6 90-4 110-6 100-2 40-6 30 4 14 22-16 20 18 30-14 26 20 28-12 28z" />
      <path className="strata" d="M20 330l120-10 180-6M0 372l90-8 150-4 90 6M30 410l140-6 120 4" />
      <path className="cliff-rim" d="M0 292l70-6 90-4 110-6 100-2 40-6 30 4 14 22" />
      <g className="deadtree"><path d="M96 286c-2-30 4-52-2-84M94 240c-14-8-26-22-30-34M96 224c10-8 18-10 28-26M95 256c10-4 14-10 20-20" /></g>
      <g transform="translate(440 276) scale(1.5)" className="hero-fig">{FIG}</g>
      </g>
      <g className="crows" aria-hidden="true">
        <Crow x={-60} y={190} s={1.200} d={46} delay={-8} /><Crow x={-60} y={228} s={0.900} d={58} delay={-30} /><Crow x={-60} y={270} s={1} d={52} delay={-44} />
      </g>
    </svg>
  )
}

function Flock({ onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 1050); return () => clearTimeout(t) }, [onDone])
  return (
    <div className="flock stm-fx" aria-hidden="true">
      {crowVectors(9).map((v, i) => (
        <svg key={i} className="fl-crow" viewBox="0 0 20 8" width="22" height="9" style={{ '--dx': `${v.dx}px`, '--dy': `${v.dy}px`, animationDelay: `${v.delay}ms` }}><path d="M0 4c3-6 7-6 10-1 3-5 7-5 10 1-4-2-7-1-10 3-3-4-6-5-10-3z" /></svg>
      ))}
    </div>
  )
}

/* ---------- seals ---------- */
function Sigil({ i, reached }) {
  return (
    <svg className="sigil" viewBox="0 0 40 40" width="40" height="40" aria-hidden="true" focusable="false">
      <path className="sg-hex" d="M20 2l15 9v18l-15 9-15-9V11z" />
      <path className="sg-bolt" d="M22 9l-8 13h6l-2 9 9-14h-6z" />
      {Array.from({ length: Math.min(i + 1, 8) }, (_, k) => <path key={k} className="sg-tick" d={`M${20 - (i * 2.200) + k * 4.400} 5.500v3`} />)}
      {reached && <path className="sg-arc" d="M6 26l5-3-3-5 6-2M34 14l-5 3 3 5-6 2" />}
    </svg>
  )
}
function Seals({ milestones }) {
  const [hover, setHover] = useState(null)
  const [focus, setFocus] = useState(null)
  const [pin, setPin] = useState(null)
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && (setPin(null), setHover(null))
    const away = (e) => !e.target.closest?.('.seals') && setPin(null)
    addEventListener('keydown', esc); addEventListener('pointerdown', away)
    return () => { removeEventListener('keydown', esc); removeEventListener('pointerdown', away) }
  }, [])
  const reached = milestones.filter((x) => x.reached).length
  return (
    <div className="seals">
      <h3 className="eyebrow">Seals of the storm <span className="count">{reached}/8</span></h3>
      <ol className="chain">
        {milestones.map((ms, i) => {
          const s = SEALS[i]
          const show = hover === i || focus === i || pin === i
          return (
            <li key={s.amount} className={ms.reached ? 'on' : 'off'}>
              <button type="button" className="seal" aria-describedby={`stm-tip-${i}`} aria-expanded={show}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setHover(i)} onPointerLeave={() => setHover(null)}
                onFocus={() => setFocus(i)} onBlur={() => setFocus(null)} onClick={() => setPin(pin === i ? null : i)}>
                <Sigil i={i} reached={ms.reached} />
                <span className="seal-txt"><b>{s.name}</b><span className="amt">{money(s.amount)}</span></span>
                <span className="seal-state"><Ic n={ms.reached ? 'bolt' : 'lock'} size={14} />{ms.reached ? 'AWAKENED' : 'SEALED'}</span>
              </button>
              <div id={`stm-tip-${i}`} role="tooltip" className={`tip ${show ? 'show' : ''}`} style={{ left: '50%', ...popX(0.5) }}>
                <b>{s.name}</b> · {money(s.amount, false)}<br />{ms.reached ? `Awakened ${fmtDate(ms.date)}` : 'Still sealed. Keep gathering power.'}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/* ---------- empty-state spark ---------- */
function Spark({ m }) {
  const [v, setV] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (busy || v === '' || !(+v >= 0)) return
    setBusy(true); await m.snap.add({ date: today(), amount: +v }); setBusy(false)
  }
  return (
    <div className="plate p-spark">
      <h3 id="spark-h">Power begins with a single spark.</h3>
      <p>Enter your starting net worth.</p>
      <form onSubmit={submit} className="inline-form">
        <label>Net worth today<span className="money-in"><b aria-hidden="true">{MISSION.symbol}</b><input type="number" inputMode="decimal" min="0" step="any" required value={v} onChange={(e) => setV(e.target.value)} placeholder="0" /></span></label>
        <button type="submit" className="btn primary" disabled={busy}><Ic n="bolt" />Strike the spark</button>
      </form>
    </div>
  )
}

/* ---------- dashboard ---------- */
function Hero({ m, say }) {
  const { latest, progress, countdown, milestones, pace } = m
  const reduce = useReduced()
  const [taps, setTaps] = useState(0)
  const [flock, setFlock] = useState(false)
  const tapTimer = useRef(0)
  useEffect(() => () => clearTimeout(tapTimer.current), [])
  const tapMoon = () => {
    clearTimeout(tapTimer.current)
    if (taps + 1 >= 3) { setTaps(0); say('The crows scatter into the storm.'); if (!reduce) setFlock(true); return }
    setTaps(taps + 1); tapTimer.current = setTimeout(() => setTaps(0), 1500)
  }
  const res = resolve(pace)
  const reached = milestones.filter((x) => x.reached).length
  const summary = latest
    ? `Net worth ${money(latest.amount, false)} of ${money(MISSION.target, false)}, ${pct(progress)} of the way. ${reached} of 8 seals awakened. Resolve: ${res.label}. The Reckoning is ${fmtDate(MISSION.deadline)}, ${countdown.days.toLocaleString()} days away.`
    : `No net worth logged yet. The Reckoning is ${fmtDate(MISSION.deadline)}, ${countdown.days.toLocaleString()} days away.`
  return (
    <section className="hero panel flat" aria-labelledby="hero-h">
      <div className="hero-scene">
        <h2 id="hero-h" className="sr">The lone path</h2>
        <p className="sr">{summary}</p>
        <div className="scene-box">
          <Scene />
          <div className="rain in" aria-hidden="true" />
          {!reduce && <i className="flash" aria-hidden="true" />}
          <button type="button" className="moon" aria-label="The moon. Click it three times to scatter the crows." onClick={tapMoon} />
          {flock && <Flock onDone={() => setFlock(false)} />}
        </div>
        <div className="plates">
          {latest ? (
            <div className="plate p-power">
              <span className="eyebrow">Gathered power</span>
              <b className="big">{money(latest.amount, false)}</b>
              <span className="sub">of {money(MISSION.target)} · {pct(progress)} · as of {fmtDate(latest.date)}</span>
            </div>
          ) : <Spark m={m} />}
          <div className="plate p-reckon">
            <span className="eyebrow">The Reckoning</span>
            <b className="date">{fmtDate(MISSION.deadline)} · {countdown.days.toLocaleString()} days</b>
            <span className="sub">{countdown.years}y {countdown.restDays}d to go</span>
          </div>
        </div>
      </div>
      <Seals milestones={milestones} />
    </section>
  )
}

function Dashboard({ m, go }) {
  const { latest, first, pace, requiredGrowth, categories, upNext, totals } = m
  const f = latest ? powerFill(latest.amount) : 0
  const res = resolve(pace), riv = rival(pace)
  const ticks = [0, 1, 2, 3, 4].map((k) => [FLOOR * 10 ** k, short(FLOOR * 10 ** k)])
  return (
    <>
      <Hero m={m} say={m.say} />
      <div className="dash-grid">
        <section className="panel charge" aria-labelledby="ch-h">
          <h3 id="ch-h" className="eyebrow">The bolt · power on a log scale</h3>
          <div className="meter" role="progressbar" aria-label={`Power charge on a log scale from ${short(FLOOR)} to ${short(MISSION.target)}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(f * 100)} aria-valuetext={latest ? `${money(latest.amount, false)} of ${money(MISSION.target, false)}, log scale` : 'No power gathered yet'}>
            <div className="m-track" aria-hidden="true">
              <svg className="m-dim" viewBox="0 0 400 40" preserveAspectRatio="none" focusable="false"><path className="zz" d={ZIG} vectorEffect="non-scaling-stroke" fill="none" /></svg>
              <svg className="m-lit" viewBox="0 0 400 40" preserveAspectRatio="none" focusable="false" style={{ clipPath: `inset(0 ${100 - f * 100}% 0 0)` }}><path className="zz" d={ZIG} vectorEffect="non-scaling-stroke" fill="none" /></svg>
              {SEALS.map((s) => <i key={s.amount} className="m-notch" style={{ left: `${powerFill(s.amount) * 100}%` }} />)}
              {latest && <i className="m-spark" style={{ left: `${f * 100}%` }} />}
              {riv.f != null && <span className="m-rival" style={{ left: `${riv.f * 100}%` }}>
                <svg viewBox="-85 -125 110 125" width="42" height="48" focusable="false" aria-hidden="true">{FIG}</svg>
              </span>}
            </div>
            {latest && <span className="m-you" style={{ left: `${f * 100}%`, ...popX(f) }}>You · {money(latest.amount)}</span>}
            {riv.f != null && <span className="m-rv-label" style={{ left: `${riv.f * 100}%`, ...popX(riv.f) }}>Rival · {money(pace.expected)}</span>}
            <div className="m-scale" aria-hidden="true">{ticks.map(([v, l]) => <span key={v} style={{ left: `${powerFill(v) * 100}%`, ...popX(powerFill(v)) }}>{l}</span>)}</div>
          </div>
          <p className={`rival-line r-${pace.status}`}><Ic n={pace.status === 'ahead' ? 'bolt' : pace.status === 'behind' ? 'cloud' : 'hex'} size={16} />{riv.msg}
            {pace.status === 'ahead' || pace.status === 'behind' ? <span className="muted"> {pace.status === 'ahead' ? 'Lead' : 'Gap'}: {money(Math.abs(pace.diff))}</span> : null}</p>
        </section>

        <section className={`panel resolve r-${res.key}`} aria-labelledby="rs-h">
          <h3 id="rs-h" className="eyebrow">Resolve</h3>
          <p className="res-word"><Ic n={res.glyph} size={26} />{res.label}</p>
          <p className="muted">{res.line}</p>
          <dl className="facts">
            <div><dt>Required growth</dt><dd>{requiredGrowth != null ? `${pct(requiredGrowth)} / year` : 'needs a snapshot'}</dd></div>
            <div><dt>Required by now</dt><dd>{pace.expected != null ? money(pace.expected, false) : 'n/a'}</dd></div>
            <div><dt>Starting power</dt><dd>{first ? money(first.amount, false) : 'n/a'}</dd></div>
            <div><dt>Vows</dt><dd>{totals.done} fulfilled · {totals.open} open</dd></div>
          </dl>
        </section>
      </div>

      <div className="tiles">
        {Object.keys(VOWS).map((k) => {
          const c = categories[k], v = VOWS[k]
          return (
            <button key={k} type="button" className={`panel tile c-${k}`} onClick={() => go(k)}>
              <span className="tile-top"><CatChip cat={k} /></span>
              <b className="tile-big">{c.avgProgress}%<small> avg</small></b>
              <Filament p={c.avgProgress} label={`${v.name} average progress`} />
              <span className="muted">{c.open} open · {c.done} fulfilled · {v.blurb}</span>
            </button>
          )
        })}
      </div>

      <section className="panel" aria-labelledby="nx-h">
        <h3 id="nx-h" className="eyebrow">Next vows</h3>
        {upNext.length === 0 ? <p className="empty small"><Ic n="bolt" size={16} />No open vows. Swear one on any path.</p> : (
          <ul className="nextlist">
            {upNext.map((g) => (
              <li key={g.id} className={`c-${g.category}`}>
                <button type="button" className="next-open" onClick={() => go(g.category, g.id)}>
                  <CatChip cat={g.category} /><span className="lt">{g.title}</span>
                  {isBroken(g) ? <span className="oath"><Ic n="broken" size={13} />VOW BROKEN</span> : g.due ? <span className="muted">due {fmtDate(g.due)}</span> : null}
                  <span className="np">{g.progress}%</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

/* ---------- vows ---------- */
function Editor({ g, m, onClose, onMove }) {
  const [title, setTitle] = useState(g.title)
  const [notes, setNotes] = useState(g.notes || '')
  const [prog, setProg] = useState(g.progress)
  const box = useRef(null)
  useEffect(() => setTitle(g.title), [g.title])
  useEffect(() => setNotes(g.notes || ''), [g.notes])
  useEffect(() => setProg(g.progress), [g.progress])
  useEffect(() => { box.current?.scrollIntoView?.({ block: 'nearest' }) }, [])
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(true); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  const saveTitle = () => { const t = title.trim(); if (!t) return setTitle(g.title); if (t !== g.title) m.goal.patch(g.id, { title: t }) }
  const saveProg = (e) => { const v = +e.currentTarget.value; if (v !== g.progress) m.goal.patch(g.id, { progress: v }) }
  const del = async () => { if (confirm(`Delete "${g.title}"? This cannot be undone.`)) { await m.goal.remove(g.id); onClose(false) } }
  return (
    <div className="editor" role="group" aria-label={`Edit vow: ${g.title}`} ref={box}>
      <label className="f-title">Vow title
        <input value={title} autoFocus onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </label>
      <fieldset className="f-cat"><legend>Path</legend>
        <div className="seg">
          {Object.entries(VOWS).map(([k, p]) => (
            <label key={k} className={`c-${k}`}><input type="radio" name={`cat-${g.id}`} checked={g.category === k} onChange={async () => { if (await m.goal.patch(g.id, { category: k })) onMove(k) }} /><Ic n={VOW_ICON[k]} size={15} />{p.name}<small>{p.plain}</small></label>
          ))}
        </div>
      </fieldset>
      <label className="f-prog">Charge: <output>{prog}%</output>
        <input type="range" min="0" max="100" step="1" value={prog} onChange={(e) => setProg(+e.target.value)} onPointerUp={saveProg} onKeyUp={saveProg} onBlur={saveProg} />
      </label>
      <label className="f-due">Due date
        <input type="date" value={g.due || ''} onChange={(e) => m.goal.patch(g.id, { due: e.target.value || null })} />
      </label>
      <label className="f-notes">Notes
        <textarea rows="3" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (g.notes || '') && m.goal.patch(g.id, { notes })} />
      </label>
      <div className="f-actions">
        <button type="button" className="btn danger" onClick={del}><Ic n="trash" />Delete vow</button>
        <button type="button" className="btn" onClick={() => onClose(true)}><Ic n="close" />Close</button>
      </div>
    </div>
  )
}

function Vow({ g, m, open, setOpen, onClose, onMove, fulfil, fx, showCat }) {
  const broken = isBroken(g)
  const p = g.done ? 100 : g.progress
  return (
    <li className={`vow c-${g.category} ${g.done ? 'is-done' : ''} ${broken ? 'is-broken' : ''} ${open ? 'is-open' : ''}`}>
      <div className="vow-row">
        <div className="vow-main">
          <button type="button" id={`vow-t-${g.id}`} className="vow-title" aria-expanded={open} onClick={() => setOpen(open ? null : g.id)}>
            {g.title}<Ic n="pencil" size={14} className="pen" />
          </button>
          <div className="vow-meta">
            {showCat && <CatChip cat={g.category} />}
            {g.done ? <span className="tag ok"><Ic n="check" size={13} />FULFILLED</span> : broken ? <span className="oath"><Ic n="broken" size={13} />VOW BROKEN<small>{daysLate(g.due)}d late</small></span> : null}
            {g.due && !broken && <span className="muted">due {fmtDate(g.due)}</span>}
            {broken && <span className="muted">was due {fmtDate(g.due)}</span>}
            {g.notes && !open && <span className="muted note">{g.notes}</span>}
          </div>
          <Filament p={p} label={`${g.title} progress`} />
        </div>
        <button type="button" className={`fbtn ${g.done ? 'on' : ''}`} aria-pressed={!!g.done} aria-label={g.done ? `Reopen vow: ${g.title}` : `Fulfil vow: ${g.title}`} onClick={() => fulfil(g)}>
          <Ic n={g.done ? 'check' : 'bolt'} size={18} /><span className="tl">{g.done ? 'Fulfilled' : 'Fulfil'}</span>
        </button>
      </div>
      {fx && (
        <div className="stm-fx fx" aria-hidden="true">
          <i className="stm-glare" />
          <svg className="stm-strike" viewBox="0 0 40 120" preserveAspectRatio="none" focusable="false"><path d="M24 0L14 38l12-4-10 40 10-6-8 52" /></svg>
          <b className="stm-word"><Ic n="bolt" size={16} />FULFILLED</b>
        </div>
      )}
      {open && <Editor g={g} m={m} onClose={onClose} onMove={onMove} />}
    </li>
  )
}

const VowArt = ({ k }) => (
  <svg className="vow-art" viewBox="0 0 240 110" aria-hidden="true" focusable="false">
    <path className="a-rain" d="M20 4l-8 20M60 0l-8 24M110 6l-8 20M170 2l-8 22M214 8l-8 20M140 30l-6 16M40 40l-6 16M196 44l-6 16" />
    {k === 'learn' && <g>
      <path className="a-line" d="M120 8v22" /><path className="a-stone" d="M104 30h32l6 12v34l-6 12h-32l-6-12V42z" />
      <circle className="a-glow" cx="120" cy="59" r="15" /><path className="a-line" d="M108 38v42M132 38v42M104 59h32" />
      <path className="a-paper" d="M30 98c14-6 30-6 44 0v-12c-14-6-30-6-44 0zM166 98c14-6 30-6 44 0v-12c-14-6-30-6-44 0z" /><path className="a-line" d="M38 94h28M174 94h28" />
    </g>}
    {k === 'apply' && <g>
      <circle className="a-ring" cx="170" cy="62" r="40" /><circle className="a-ring" cx="170" cy="62" r="26" /><circle className="a-glow" cx="170" cy="62" r="11" />
      <path className="a-line" d="M170 16v92M124 62h92" />
      <path className="a-blade" d="M18 98L150 64" /><path className="a-hilt" d="M16 99l-9 3M20 92l-5 12" />
      <path className="a-bolt" d="M170 22l-8 20 10-4-7 22" />
    </g>}
    {k === 'side' && <g>
      <circle className="a-glow" cx="176" cy="30" r="14" />
      <path className="a-stone" d="M0 110V78l36-26 30 22 40-34 46 38 50-18 38 20v30z" />
      <path className="a-path" d="M60 110c20-14 60-12 80-26s16-22 36-28" />
      <path className="a-fig" d="M116 70l3-12h5l2 12-3 6z" />
    </g>}
  </svg>
)

function Path({ cat, m, openId, setOpenId, onMove, fulfil, fulfilledId, reduce, filter, setFilter }) {
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const p = VOWS[cat], c = m.categories[cat]
  const list = m.goals.filter((g) => g.category === cat)
  const shown = list.filter((g) => (filter === 'active' ? !g.done || g.id === fulfilledId || g.id === openId : !!g.done || g.id === openId))
  const add = async (e) => {
    e.preventDefault()
    const t = title.trim(); if (!t) return
    const r = await m.goal.add({ title: t, category: cat, ...(due ? { due } : {}) })
    if (r) { setTitle(''); setDue('') }
  }
  const closeEditor = (refocus) => { const id = openId; setOpenId(null); if (refocus) setTimeout(() => document.getElementById(`vow-t-${id}`)?.focus(), 0) }
  return (
    <div className={`path-view c-${cat}`}>
      <header className="panel head">
        <div className="head-in">
          <div>
            <p className="eyebrow">{p.plain} path</p>
            <h2>{p.name}<small>{p.plain}</small></h2>
            <p className="muted">{p.blurb}</p>
            <p className="ph-stats"><b>{c.open}</b> open · <b>{c.done}</b> fulfilled · <b>{c.avgProgress}%</b> average charge</p>
          </div>
          <VowArt k={cat} />
        </div>
      </header>
      <section className="panel" aria-label={`${p.name} vows`}>
        <div className="toolbar">
          <div className="seg" role="radiogroup" aria-label="Show vows">
            {[['active', 'Active'], ['done', 'Done']].map(([v, l]) => (
              <label key={v}><input type="radio" name="filter" checked={filter === v} onChange={() => setFilter(v)} />{l}<small>{v === 'active' ? c.open : c.done}</small></label>
            ))}
          </div>
        </div>
        <form className="add" onSubmit={add}>
          <label className="grow"><span>New vow</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`A vow on the ${p.name.toLowerCase()} path…`} /></label>
          <label><span>Due date <small>(optional)</small></span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
          <button type="submit" className="btn primary"><Ic n="plus" />Swear vow</button>
        </form>
        {shown.length === 0 ? (
          <p className="empty"><Ic n="cloud" size={18} />{filter === 'active' ? (list.length ? 'Every vow on this path is fulfilled. Swear another.' : 'No vows on this path yet. Swear the first.') : 'Nothing fulfilled on this path yet.'}</p>
        ) : (
          <ul className="vows">
            {shown.map((g) => <Vow key={g.id} g={g} m={m} open={openId === g.id} setOpen={setOpenId} onClose={closeEditor} onMove={onMove} fulfil={fulfil} fx={!reduce && fulfilledId === g.id} />)}
          </ul>
        )}
      </section>
    </div>
  )
}

/* ---------- Reckoning (review) ---------- */
function Reckoning({ m, go, fulfil }) {
  const { overdue, stalled, almost, recent } = m
  const groups = [
    { k: 'broken', icon: 'broken', title: 'Broken vows', hint: 'Past their due date.', list: overdue, tick: true, detail: (g) => `${daysLate(g.due)} days late` },
    { k: 'faded', icon: 'faded', title: 'Faded', hint: `Untouched for ${STALE_DAYS}+ days.`, list: stalled, tick: true, detail: (g) => `quiet ${Math.floor(daysSince(g.updated_at))} days` },
    { k: 'almost', icon: 'almost', title: 'Almost fulfilled', hint: 'Charged 75% or more.', list: almost, tick: true, detail: (g) => `${g.progress}% charged` },
    { k: 'won', icon: 'check', title: 'Fulfilled', hint: 'Fulfilled in the last 30 days.', list: recent, tick: false, detail: (g) => `fulfilled ${g.done_at ? fmtDate(g.done_at) : 'recently'}` },
  ]
  return (
    <div className="reckoning">
      <header className="panel head">
        <div className="head-in"><div>
          <p className="eyebrow">Weigh the storm</p>
          <h2>Reckoning<small>Review</small></h2>
          <p className="muted">What was sworn, what went quiet, what is nearly done, and what already struck true.</p>
        </div></div>
      </header>
      <div className="rk-grid">
        {groups.map((gr) => (
          <section key={gr.k} className={`panel rk-${gr.k}`} aria-labelledby={`rk-${gr.k}`}>
            <h3 id={`rk-${gr.k}`}><Ic n={gr.icon} size={20} />{gr.title}<span className="count" aria-label={`${gr.list.length} vows`}>{gr.list.length}</span></h3>
            <p className="muted">{gr.hint}</p>
            {gr.list.length === 0 ? <p className="empty small"><Ic n="cloud" size={16} />{gr.k === 'won' ? 'No vows fulfilled this month yet.' : 'Nothing here. The sky is clear.'}</p> : (
              <ul className="rk-list">
                {gr.list.map((g) => (
                  <li key={g.id} className={`c-${g.category}`}>
                    <button type="button" className="rk-open" onClick={() => go(g.category, g.id)}>
                      <CatChip cat={g.category} /><span className="lt">{g.title}</span><span className="muted">{gr.detail(g)}</span>
                    </button>
                    {gr.tick && <button type="button" className="fbtn sm" aria-label={`Fulfil vow: ${g.title}`} onClick={() => fulfil(g)}><Ic n="bolt" size={16} /><span className="tl">Fulfil</span></button>}
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  )
}

/* ---------- Gathered Power (wealth) ---------- */
function Power({ m }) {
  const [date, setDate] = useState(today())
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    if (!date || amount === '' || !(+amount >= 0)) return
    const r = await m.snap.add({ date, amount: +amount, ...(note.trim() ? { note: note.trim() } : {}) })
    if (r) { setAmount(''); setNote('') }
  }
  const rows = [...m.snaps].reverse()
  const del = (s) => { if (confirm(`Remove the ${fmtDate(s.date)} entry from the ledger?`)) m.snap.remove(s.id) }
  return (
    <div className="power">
      <header className="panel head">
        <div className="head-in"><div>
          <p className="eyebrow">Silently gathered</p>
          <h2>Gathered Power<small>Wealth</small></h2>
          <p className="muted">Every snapshot is a charge stored. The chart climbs on a log scale against the pace your rival sets.</p>
        </div></div>
      </header>
      <section className="panel" aria-labelledby="pw-log">
        <h3 id="pw-log" className="eyebrow">Store a charge</h3>
        <form className="add" onSubmit={submit}>
          <label>Snapshot date<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <label>Net worth ($)<input type="number" inputMode="decimal" min="0" step="any" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" /></label>
          <label className="grow"><span>Note <small>(optional)</small></span><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="a bonus, a windfall, a quiet month…" /></label>
          <button type="submit" className="btn primary"><Ic n="power" />Store charge</button>
        </form>
      </section>
      <section className="panel flat chart-card" aria-labelledby="pw-ch">
        <h3 id="pw-ch" className="eyebrow">The climb</h3>
        <WealthChart snaps={m.snaps} />
      </section>
      <section className="panel" aria-labelledby="pw-led">
        <h3 id="pw-led" className="eyebrow">Ledger of power</h3>
        {rows.length === 0 ? <p className="empty small"><Ic n="cloud" size={16} />No charge stored yet. Add your first snapshot above.</p> : (
          <div className="tbl-wrap">
            <table className="ledger">
              <thead><tr><th scope="col">Date</th><th scope="col" className="num">Net worth</th><th scope="col">Seal</th><th scope="col">Note</th><th scope="col"><span className="sr">Remove</span></th></tr></thead>
              <tbody>
                {rows.map((s) => {
                  const sl = sealFor(s.amount)
                  return (
                    <tr key={s.id}>
                      <td>{fmtDate(s.date)}</td>
                      <td className="num">{money(s.amount, false)}</td>
                      <td>{sl ? <><Ic n="bolt" size={13} /> {sl.name}</> : <span className="muted"><Ic n="lock" size={13} /> Unkindled</span>}</td>
                      <td className="muted">{s.note || ''}</td>
                      <td className="act"><button type="button" className="btn icon danger" aria-label={`Delete snapshot ${fmtDate(s.date)}`} onClick={() => del(s)}><Ic n="trash" size={16} /></button></td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

/* ---------- shell ---------- */
const NAV = [['cliff', 'The Cliff', 'Mission', 'cliff'], ['learn', 'Insight', 'Learn', 'learn'], ['apply', 'Precision', 'Apply', 'apply'], ['side', 'Wandering', 'Side Quests', 'side'], ['reck', 'Reckoning', 'Review', 'reckon'], ['power', 'Gathered Power', 'Wealth', 'power'], ['tomes', 'Lore', 'Books', 'tome']]
const BOOK_LABELS = { eyebrow: 'Lore for the long road', title: 'Tomes of Power', sub: 'The order to read them in, and what each one lends to the fight.', add: 'Claim a tome', queue: 'Order of the storm', next: 'Draw next', finished: 'Absorbed', empty: 'No tomes gathered yet. Claim the first one above.', noneFinished: 'Nothing absorbed yet.' }
const Emblem = () => (
  <svg className="emblem" viewBox="0 0 40 40" width="38" height="38" aria-hidden="true" focusable="false">
    <path className="em-hex" d="M20 2l16 9v18l-16 9-16-9V11z" /><path className="em-bolt" d="M23 8l-9 14h7l-3 10 11-15h-7z" /><path className="em-moon" d="M30 7a5 5 0 1 0 3.500 7 4 4 0 0 1-3.500-7z" />
  </svg>
)

export default function Storm({ m }) {
  const [view, setView] = useState('cliff')
  const [openId, setOpenId] = useState(null)
  const [fulfilledId, setFulfilledId] = useState(null)
  const [filter, setFilter] = useState('active')
  const [say, setSay] = useState('')
  const reduce = useReduced()
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const go = (v, id = null) => { setView(v); setOpenId(id); if (!id) scrollTo(0, 0) }
  const fulfil = async (g) => {
    const r = await m.goal.toggle(g)
    if (!r) return
    if (r.done) {
      setSay(`Vow fulfilled: ${g.title}`)
      if (!reduce) { setFulfilledId(g.id); clearTimeout(timer.current); timer.current = setTimeout(() => setFulfilledId(null), 950) }
    } else setSay(`Vow reopened: ${g.title}`)
  }
  if (!m.loaded) return <div className="skin-storm"><div className="rain" aria-hidden="true" /><p className="loading">The storm gathers…</p></div>
  const nBroken = m.overdue.length
  return (
    <div className="skin-storm">
      <div className="rain" aria-hidden="true" />
      <header className="top">
        <div className="brand"><Emblem /><div><h1>Storm Avenger</h1><p>{MISSION.name} · {money(MISSION.target)} by {MISSION.year}</p></div></div>
        <nav aria-label="Paths">
          {NAV.map(([k, name, plain, icon]) => (
            <button key={k} type="button" className={`nav ${view === k ? 'on' : ''}`} aria-current={view === k ? 'page' : undefined} onClick={() => go(k)}>
              <Ic n={icon} size={18} /><span className="nl">{name}<small>{plain}</small></span>
              {k === 'reck' && nBroken > 0 && <span className="badge">{nBroken}<span className="sr"> broken vows</span></span>}
            </button>
          ))}
        </nav>
      </header>
      {m.error && <div className="err" role="alert"><span>{m.error}</span><button type="button" className="btn" onClick={m.clearError}>Dismiss</button></div>}
      <main>
        {view === 'cliff' && <Dashboard m={{ ...m, say: setSay }} go={go} />}
        {(view === 'learn' || view === 'apply' || view === 'side') && <Path key={view} cat={view} m={m} openId={openId} setOpenId={setOpenId} onMove={setView} fulfil={fulfil} fulfilledId={fulfilledId} reduce={reduce} filter={filter} setFilter={setFilter} />}
        {view === 'reck' && <Reckoning m={m} go={go} fulfil={fulfil} />}
        {view === 'power' && <Power m={m} />}
        {view === 'tomes' && <Books m={m} labels={BOOK_LABELS} />}
      </main>
      <div className="sr" role="status">{say}</div>
    </div>
  )
}
