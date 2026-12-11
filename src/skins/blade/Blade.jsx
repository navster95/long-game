import { useEffect, useRef, useState } from 'react'
import { MISSION, money, pct } from '../../mission.js'
import { today, short, daysSince, STALE_DAYS } from '../../derive.js'
import { popX } from '../../popover.js'
import WealthChart from '../../WealthChart.jsx'
import Books from '../../Books.jsx'
import { RANKS, DISCIPLINES, SPIRIT, VW, VH, WAYPOINTS, climb, rankIndex, rankName, pointAt, samplePath, daysLate, fmtDate, isOverdue } from './blade.js'
import './blade.css'

const useReduced = () => {
  const [r, setR] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion: reduce)'), f = () => setR(q.matches)
    q.addEventListener('change', f)
    return () => q.removeEventListener('change', f)
  }, [])
  return r
}

/* ---------- hand-drawn 24px icons ---------- */
const ICONS = {
  dojo: 'M3 10l9-6 9 6M5 10v10M19 10v10M3 20h18M9 20v-6h6v6',
  learn: 'M5 5c0-1 1-2 2-2h11v14H8c-1 0-2 1-2 2s1 2 2 2h10M5 5v13M9 8h6M9 12h6',
  apply: 'M9 15L20 4M6 13l5 5M3 21l4-4',
  side: 'M8 21l2-18M16 21L14 3M12 6v2M12 11v2M12 16v2',
  reflect: 'M3 9c3-2 6-2 9 0s6 2 9 0M3 14c3-2 6-2 9 0s6 2 9 0M3 19c3-2 6-2 9 0s6 2 9 0M12 3v3',
  forge: 'M3 10h14c0 3 2 4 4 4h-5v3h2v3H6v-3h2v-3H7c-2 0-4-1-4-4zM12 3c1 1 2 2 0 4',
  check: 'M5 12.5l4.5 4.5L19 7',
  plus: 'M12 5v14M5 12h14',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.5 11v5M13.5 11v5',
  pencil: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  close: 'M6 6l12 12M18 6L6 18',
  lost: 'M12 3v18M6 6h9l3 2.5-3 2.5H6zM18 14H9l-3 2.5L9 19h9',
  neglect: 'M7 3h10M7 21h10M8 3c0 5 4 6 4 9s-4 4-4 9M16 3c0 5-4 6-4 9s4 4 4 9',
  near: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  mastered: 'M5 5h14v14H5zM9 9h6M9 12h6M9 15h4',
  coin: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM9 12h6M12 8v8',
  scroll: 'M8 4h10v12M8 4a2 2 0 0 0-2 2v10h12M6 16a2 2 0 0 0 2 4h8a2 2 0 0 0 2-4M10 8h5M10 11h5',
}
const Ic = ({ n, size = 18, className }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[n]} /></svg>
)
const CatChip = ({ cat }) => (
  <span className={`chip c-${cat}`}><Ic n={cat} size={14} />{DISCIPLINES[cat].name}<small>{DISCIPLINES[cat].plain}</small></span>
)

/* ---------- shared SVG defs and brush dividers ---------- */
const Defs = () => (
  <svg className="defs" width="0" height="0" aria-hidden="true" focusable="false">
    <defs>
      <filter id="bld-rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="5" /></filter>
      <radialGradient id="bld-mist"><stop offset="0" stopColor="var(--mist)" stopOpacity="0.9" /><stop offset="1" stopColor="var(--mist)" stopOpacity="0" /></radialGradient>
      <linearGradient id="bld-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="var(--sky-1)" /><stop offset="1" stopColor="var(--sky-2)" /></linearGradient>
    </defs>
  </svg>
)
const Brush = ({ className = '' }) => (
  <svg className={`brush ${className}`} viewBox="0 0 600 14" preserveAspectRatio="none" aria-hidden="true" focusable="false">
    <path d="M2 8C50 3 110 11 200 6S380 10 470 5 580 8 598 6C560 10 520 11 470 9S300 12 200 10 60 12 2 8z" />
  </svg>
)

/* ---------- backdrop: petals and bamboo ---------- */
const PETALS = Array.from({ length: 11 }, (_, i) => ({ x: (i * 97 + 13) % 100, y: (i * 53 + 7) % 90, d: -((i * 2.3) % 17), t: 16 + (i % 5) * 3, s: 7 + (i % 3) * 2, r: (i * 47) % 180, w: 20 + (i % 4) * 14 }))
const Petal = () => <svg viewBox="0 0 10 10" aria-hidden="true"><path d="M5 0C9 2 10 6 5 10 0 6 1 2 5 0z" /></svg>
const Bamboo = ({ side }) => (
  <svg className={`bamboo ${side}`} viewBox="0 0 90 700" preserveAspectRatio="xMidYMax slice" aria-hidden="true" focusable="false">
    {[[22, 7], [52, 5], [74, 4]].map(([x, w], i) => (
      <g key={i} opacity={0.55 + i * 0.12}>
        <path className="stalk" d={`M${x} 700V0`} strokeWidth={w} />
        {Array.from({ length: 11 }, (_, k) => <path key={k} className="node" d={`M${x - w / 2 - 1} ${40 + k * 64 + i * 17}h${w + 2}`} />)}
        <path className="leaf" d={`M${x} ${150 + i * 40}q${side === 'l' ? '26 -6 40 -26 -22 2 -40 26z' : '-26 -6 -40 -26 22 2 40 26z'}M${x} ${330 + i * 30}q${side === 'l' ? '22 -4 34 -22 -18 0 -34 22z' : '-22 -4 -34 -22 18 0 34 22z'}`} />
      </g>
    ))}
  </svg>
)
const Backdrop = () => (
  <div className="backdrop" aria-hidden="true">
    <Bamboo side="l" /><Bamboo side="r" />
    {PETALS.map((p, i) => (
      <i key={i} className="petal" style={{ left: `${p.x}%`, '--y': `${p.y}vh`, '--r': `${p.r}deg`, '--sw': `${p.w}px`, width: p.s, height: p.s, animationDelay: `${p.d}s`, animationDuration: `${p.t}s` }}><Petal /></i>
    ))}
  </div>
)

/* ---------- the lone swordsman (original silhouette) ---------- */
const Walker = () => (
  <g className="walker">
    <path className="w-robe" d="M-9 -34L9 -34L14 -3L-14 -3Z" />
    <path className="w-sash" d="M-10 -22L10 -19" />
    <path className="w-leg" d="M-6 -3L-8 0M6 -3L9 0" />
    <path className="w-hat" d="M-17 -39C-9 -56 9 -56 17 -39C8 -43 -8 -43 -17 -39Z" />
    <path className="w-hat-rim" d="M-17 -39C-8 -42 8 -42 17 -39" />
    <path className="w-blade" d="M10 -27L26 -14" />
    <path className="w-guard" d="M9 -25L13 -29" />
  </g>
)

/* ---------- the summit dojo ---------- */
const Dojo = ({ x, y }) => (
  <g className="dojo" transform={`translate(${x} ${y})`}>
    <path className="d-base" d="M-42 0H42V6H-42z" />
    <path className="d-wall" d="M-30 -22H30V0H-30z" />
    <path className="d-door" d="M-8 -20H8V0H-8z" />
    <path className="d-lamp" d="M-24 -17h6v8h-6zM18 -17h6v8h-6z" />
    <path className="d-roof" d="M-52 -20C-30 -22 -26 -34 -4 -40L0 -48 4 -40C26 -34 30 -22 52 -20C34 -23 24 -26 0 -28C-24 -26 -34 -23 -52 -20z" />
  </g>
)

/* ---------- the hero: a mountain path in ink wash ---------- */
const MOUNTAINS = [
  ['far', 'M-20 330L110 262 210 304 330 196 450 282 560 176 690 252 790 118 820 106 850 128 940 214 1020 176V560H-20z'],
  ['mid', 'M-20 424L150 336 300 404 460 316 620 384 760 280 900 366 1020 326V560H-20z'],
  ['near', 'M-20 510L200 440 400 496 620 448 820 504 1020 456V560H-20z'],
]
const Pine = ({ x, y, s = 1 }) => (
  <g className="pine" transform={`translate(${x} ${y}) scale(${s})`}><path d="M0 -44L-9 -26H-4L-13 -10H-5L-16 8H16L5 -10H13L4 -26H9zM-1.500 8H1.500V16H-1.500z" /></g>
)

function Hero({ m, onStorm, storm }) {
  const { latest, milestones } = m
  const [tip, setTip] = useState(null)
  const taps = useRef({ n: 0, t: 0 })
  const amount = latest?.amount || 0
  const c = climb(amount)
  const [fx, fy] = pointAt(c)
  const idx = rankIndex(amount)
  const next = RANKS[idx]
  const pos = (x, y) => ({ left: `${(x / VW) * 100}%`, top: `${(y / VH) * 100}%` })
  useEffect(() => {
    if (tip == null) return
    const away = (e) => { if (!e.target.closest?.('.seal-btn')) setTip(null) }
    const key = (e) => e.key === 'Escape' && setTip(null)
    document.addEventListener('pointerdown', away); addEventListener('keydown', key)
    return () => { document.removeEventListener('pointerdown', away); removeEventListener('keydown', key) }
  }, [tip])
  const summit = () => {
    const now = Date.now(), t = taps.current
    t.n = now - t.t < 600 ? t.n + 1 : 1; t.t = now
    if (t.n >= 2) { t.n = 0; onStorm() }
  }
  const earned = RANKS.filter((_, i) => milestones[i].reached).map((r) => r.name)
  const summary = latest
    ? `You walk the mountain path at rank ${idx} of 8, ${rankName(amount)}, with ${money(amount, false)}. ${next ? `The next trial is ${next.name} at ${money(next.amount)}.` : 'You have reached the summit.'} Seals earned: ${earned.length ? earned.join(', ') : 'none yet'}.`
    : 'You stand at the foot of the mountain path, before the first rank. Eight trials lead to the summit dojo.'
  const pathAll = samplePath(0, 8), pathDone = c > 0 ? samplePath(0, c) : ''
  const below = tip != null && WAYPOINTS[tip][1] < VH * 0.3
  return (
    <section className="hero" aria-labelledby="hero-h">
      <div className="hero-head">
        <p className="eyebrow">The mountain path</p>
        <h2 id="hero-h">{latest ? <>{rankName(amount)}<small>rank {idx} of 8</small></> : 'The foot of the mountain'}</h2>
        <p className="muted">{next ? (latest ? <>Next trial: <b>{next.name}</b> at {money(next.amount)}, {short(Math.max(0, next.amount - amount))} to go.</> : <>First trial: <b>{next.name}</b> at {money(next.amount)}.</>) : 'Sword Saint. The path ends at the summit.'}</p>
      </div>
      <p className="sr">{summary}</p>
      <div className="vista">
        <svg viewBox={`0 0 ${VW} ${VH}`} preserveAspectRatio="xMidYMid meet" aria-hidden="true" focusable="false">
          <rect className="sky" width={VW} height={VH} fill="url(#bld-sky)" />
          <circle className="sun" cx="170" cy="112" r="44" />
          <g filter="url(#bld-rough)">{MOUNTAINS.map(([k, d]) => <path key={k} className={`mt ${k}`} d={d} />)}</g>
          <ellipse cx="260" cy="338" rx="300" ry="30" fill="url(#bld-mist)" /><ellipse cx="700" cy="430" rx="360" ry="34" fill="url(#bld-mist)" /><ellipse cx="420" cy="262" rx="260" ry="22" fill="url(#bld-mist)" />
          <Pine x={60} y={470} s={1.2} /><Pine x={130} y={488} s={0.8} /><Pine x={930} y={462} s={1.1} /><Pine x={880} y={480} s={0.75} /><Pine x={620} y={420} s={0.55} />
          <path className="trail" d={pathAll} />
          {pathDone && <path className="trail done" d={pathDone} />}
          <Dojo x={806} y={112} />
          <g className="figure" transform={`translate(${fx.toFixed(1)} ${fy.toFixed(1)})`}><Walker /></g>
        </svg>
        {WAYPOINTS.slice(1).map(([x, y, side], k) => {
          const i = k + 1, r = RANKS[k], got = milestones[k]?.reached
          return (
            <div key={i} className={`seal ${got ? 'got' : ''} ${side}`} style={pos(x, y)}>
              <button type="button" className={`seal-btn ${tip === i ? 'open' : ''}`} aria-expanded={tip === i}
                aria-label={`Rank ${i}, ${r.name}, ${short(r.amount)}: ${got ? `seal earned ${fmtDate(milestones[k].date)}` : 'not yet earned'}`}
                onPointerEnter={(e) => e.pointerType === 'mouse' && setTip(i)} onPointerLeave={(e) => e.pointerType === 'mouse' && setTip((t) => (t === i ? null : t))}
                onFocus={() => setTip(i)} onBlur={() => setTip((t) => (t === i ? null : t))} onClick={() => setTip(i)}>
                <span className="hanko" aria-hidden="true">{got ? r.seal : i}</span>
              </button>
              <span className="seal-name" aria-hidden="true">{r.name}<b>{short(r.amount)}</b></span>
            </div>
          )
        })}
        {tip != null && (
          <div className="seal-pop" role="status" style={{ ...pos(WAYPOINTS[tip][0], WAYPOINTS[tip][1]), transform: `${popX(WAYPOINTS[tip][0] / VW).transform} translateY(${below ? '26px' : 'calc(-100% - 26px)'})` }}>
            <b>{RANKS[tip - 1].name}</b>
            <span>{short(RANKS[tip - 1].amount)} · rank {tip} of 8</span>
            {milestones[tip - 1].reached ? <em>Seal stamped {fmtDate(milestones[tip - 1].date)}</em> : <em>{latest ? `${short(Math.max(0, RANKS[tip - 1].amount - amount))} to earn this seal` : 'Log your starting strength to begin'}</em>}
          </div>
        )}
        <span className="you" style={pos(fx, fy - 66)} aria-hidden="true">{latest ? `You · ${short(amount)}` : 'You'}</span>
        <button type="button" className="summit" style={pos(806, 84)} onClick={summit} aria-label="The summit dojo. Double-click, or press Enter twice, for a blossom storm." />
        {storm && <div className="bld-storm" aria-hidden="true">{Array.from({ length: 34 }, (_, i) => <i key={i} style={{ '--x0': `${60 + (i * 7) % 38}%`, '--y0': `${(i * 13) % 40}%`, '--dx': `${-(300 + (i * 53) % 500)}px`, '--dy': `${180 + (i * 37) % 260}px`, '--rot': `${(i * 83) % 540}deg`, animationDelay: `${(i % 8) * 0.04}s` }}><Petal /></i>)}</div>}
      </div>
    </section>
  )
}

/* ---------- the katana whose edge sharpens ---------- */
function Katana({ frac, label }) {
  const L = 520, x0 = 118, polished = Math.max(0.02, frac) * (L - x0)
  const blade = `M${x0} 22H${L - 24}Q${L} 24 ${L + 12} 32L${L - 22} 34H${x0}z`
  return (
    <svg className="katana" viewBox={`0 0 ${L + 20} 56`} role="img" aria-label={label}>
      <defs><clipPath id="bld-polish"><rect x={x0} y="0" width={polished} height="56" /></clipPath></defs>
      <path className="k-handle" d="M6 22h92c4 0 6 2 6 6s-2 6-6 6H6c-3 0-4-2-4-6s1-6 4-6z" />
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} className="k-wrap" d={`M${16 + i * 14} 22l7 6-7 6M${23 + i * 14} 22l7 6-7 6`} />)}
      <ellipse className="k-guard" cx="108" cy="28" rx="7" ry="17" />
      <path className="k-blade dull" d={blade} />
      <g clipPath="url(#bld-polish)"><path className="k-blade lit" d={blade} /><path className="k-edge" d={`M${x0} 33.500H${L - 22}`} /></g>
      <path className="k-hamon" d="M118 28q16 -5 32 0t32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0 32 0" />
      <g transform={`translate(${x0 + polished} 28)`}><path className="k-glint" d="M0 -11L2 -2 11 0 2 2 0 11-2 2-11 0-2-2z" /></g>
    </svg>
  )
}

/* ---------- the Duel scroll ---------- */
function DuelScroll({ countdown }) {
  const days = countdown.days.toLocaleString()
  return (
    <section className="duel" aria-labelledby="duel-h">
      <h2 id="duel-h" className="sr">The Duel</h2>
      <div className="scroll" role="group" aria-label={`The Duel, ${fmtDate(MISSION.deadline)}, ${days} days of training`}>
        <i className="rod top" aria-hidden="true" /><i className="rod bot" aria-hidden="true" />
        <div className="scroll-in" aria-hidden="true">
          <span className="v v-title">The Duel</span>
          <span className="v v-date">{fmtDate(MISSION.deadline)}</span>
          <span className="v v-days"><b>{days}</b> days of training</span>
          <span className="v-seal">決</span>
        </div>
      </div>
      <p className="muted duel-note">{countdown.years} years, {countdown.restDays} days remain.</p>
    </section>
  )
}

/* ---------- dashboard ---------- */
function Invite({ m }) {
  const [v, setV] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (busy || v === '' || !(+v >= 0)) return
    setBusy(true); await m.snap.add({ date: today(), amount: +v }); setBusy(false)
  }
  return (
    <section className="panel invite" aria-labelledby="inv-h">
      <Brush />
      <h2 id="inv-h">Every master was once a beginner.</h2>
      <p>What is your starting strength?</p>
      <form className="inline-form" onSubmit={submit}>
        <label>Net worth today<span className="money-in"><b aria-hidden="true">{MISSION.symbol}</b><input type="number" inputMode="decimal" min="0" step="any" required value={v} onChange={(e) => setV(e.target.value)} placeholder="0" /></span></label>
        <button type="submit" className="btn primary" disabled={busy}><Ic n="dojo" />Begin the training</button>
      </form>
    </section>
  )
}

function Dashboard({ m, go }) {
  const { latest, progress, pace, requiredGrowth, countdown, categories, upNext } = m
  const [storm, setStorm] = useState(false)
  const [note, setNote] = useState('')
  const reduce = useReduced()
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const onStorm = () => {
    setNote('The summit blooms. Petals fall.')
    clearTimeout(timer.current)
    if (!reduce) setStorm(true)
    timer.current = setTimeout(() => { setStorm(false); setNote('') }, reduce ? 2200 : 1000)
  }
  const sp = SPIRIT[pace.status]
  const amount = latest?.amount || 0
  const frac = climb(amount) / 8
  return (
    <div className="dash">
      <Hero m={m} onStorm={onStorm} storm={storm} />
      {note && <p className="bloom-note" role="status">{note}</p>}
      <div className="dash-grid">
        {latest ? (
          <section className="panel blade-panel" aria-labelledby="bl-h">
            <Brush />
            <h2 id="bl-h" className="eyebrow">The edge you forge</h2>
            <p className="worth">{money(amount, false)}</p>
            <p className="muted">of {money(MISSION.target)} · {pct(progress)} · logged {fmtDate(latest.date)}</p>
            <Katana frac={frac} label={`Katana. The edge is polished ${Math.round(frac * 100)} percent of the way, rank ${rankIndex(amount)} of 8.`} />
            <p className="muted edge-cap">Edge sharpness {Math.round(frac * 100)}% · forged on a log scale, rank {rankIndex(amount)} of 8</p>
            <dl className="facts">
              <div><dt>Spirit</dt><dd className={`spirit s-${pace.status}`}><span aria-hidden="true">{sp.glyph}</span> {sp.word}</dd></div>
              <div><dt>Pace</dt><dd>{pace.diff != null ? `${short(Math.abs(pace.diff))} ${pace.diff >= 0 ? 'ahead of' : 'behind'} the path (${short(pace.expected)} expected)` : pace.status === 'baseline' ? 'Baseline set. Log another snapshot to measure the pace.' : 'Not yet measured.'}</dd></div>
              <div><dt>Growth the path asks</dt><dd>{requiredGrowth != null ? `${pct(requiredGrowth)} per year` : 'Awaiting a positive snapshot'}</dd></div>
            </dl>
          </section>
        ) : <Invite m={m} />}
        <DuelScroll countdown={countdown} />
      </div>
      <section className="disciplines" aria-label="The three disciplines">
        {Object.entries(DISCIPLINES).map(([k, d]) => {
          const c = categories[k]
          return (
            <button key={k} type="button" className={`tile c-${k}`} onClick={() => go(k)}>
              <span className="glyph" aria-hidden="true">{d.glyph}</span>
              <span className="t-head"><Ic n={k} size={20} /><b>{d.name}</b><small>{d.plain}</small></span>
              <span className="t-count">{c.done} of {c.total} mastered</span>
              <span className="mini" role="progressbar" aria-label={`${d.name} average progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.avgProgress}><i style={{ width: `${c.avgProgress}%` }} /></span>
              <span className="t-pct">{c.avgProgress}% sharpened</span>
            </button>
          )
        })}
      </section>
      <section className="panel" aria-labelledby="up-h">
        <Brush />
        <h2 id="up-h" className="eyebrow">Next kata</h2>
        {upNext.length === 0 ? <p className="muted">No open kata. Add one to any discipline.</p> : (
          <ul className="linklist">
            {upNext.map((g) => (
              <li key={g.id}><button type="button" className="linkrow" onClick={() => go(g.category, g.id)}>
                <CatChip cat={g.category} /><span className="lt">{g.title}</span>
                {isOverdue(g) ? <span className="lostflag"><Ic n="lost" size={14} />PATH LOST</span> : g.due ? <span className="muted">due {fmtDate(g.due)}</span> : <span className="muted">{g.progress}%</span>}
              </button></li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}

/* ---------- kata (goals) ---------- */
function Whetstone({ g }) {
  const p = g.done ? 100 : g.progress
  return (
    <div className="stone" role="progressbar" aria-label={`${g.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-valuetext={`${p}% sharpened${g.done ? ', mastered' : ''}`}>
      <div className="stone-body" aria-hidden="true"><i style={{ width: `${p}%` }} /></div>
      <span className="stone-pct" aria-hidden="true">{p}%</span>
    </div>
  )
}

const Hanko = ({ children = '極' }) => <span className="hanko-mark" aria-hidden="true">{children}</span>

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
    <div className="editor" role="group" aria-label={`Edit kata: ${g.title}`} ref={box}>
      <label className="f-title">Kata title
        <input value={title} autoFocus onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </label>
      <fieldset className="f-cat"><legend>Discipline</legend>
        <div className="seg">
          {Object.entries(DISCIPLINES).map(([k, d]) => (
            <label key={k} className={`c-${k}`}><input type="radio" name={`cat-${g.id}`} checked={g.category === k} onChange={async () => { if (await m.goal.patch(g.id, { category: k })) onMove(k) }} /><Ic n={k} size={15} />{d.name}<small>{d.plain}</small></label>
          ))}
        </div>
      </fieldset>
      <label className="f-prog"><span>Sharpness: <output>{prog}%</output></span>
        <input type="range" min="0" max="100" step="1" value={prog} onChange={(e) => setProg(+e.target.value)} onPointerUp={saveProg} onKeyUp={saveProg} onBlur={saveProg} />
      </label>
      <label className="f-due">Due date
        <input type="date" value={g.due || ''} onChange={(e) => m.goal.patch(g.id, { due: e.target.value || null })} />
      </label>
      <label className="f-notes">Notes
        <textarea rows="3" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (g.notes || '') && m.goal.patch(g.id, { notes })} />
      </label>
      <div className="f-actions">
        <button type="button" className="btn danger" onClick={del}><Ic n="trash" />Delete kata</button>
        <button type="button" className="btn" onClick={() => onClose(true)}><Ic n="close" />Close</button>
      </div>
    </div>
  )
}

function Kata({ g, m, open, setOpen, onClose, onMove, master, fx, showCat }) {
  const lost = isOverdue(g)
  return (
    <li className={`kata c-${g.category} ${g.done ? 'is-done' : ''} ${lost ? 'is-lost' : ''} ${open ? 'is-open' : ''}`}>
      <div className="kata-row">
        <div className="kata-main">
          <button type="button" id={`kata-t-${g.id}`} className="kata-title" aria-expanded={open} onClick={() => setOpen(open ? null : g.id)}>
            {g.title}<Ic n="pencil" size={14} className="pen" />
          </button>
          <div className="kata-meta">
            {showCat && <CatChip cat={g.category} />}
            {g.done ? <span className="tag mastered"><Hanko />MASTERED</span> : lost ? <span className="lostflag"><Ic n="lost" size={14} />PATH LOST<small>{daysLate(g.due)}d late</small></span> : null}
            {g.due && !lost && <span className="muted">due {fmtDate(g.due)}</span>}
            {lost && <span className="muted">was due {fmtDate(g.due)}</span>}
            {g.notes && !open && <span className="muted note">{g.notes}</span>}
          </div>
          <Whetstone g={g} />
        </div>
        <button type="button" className={`tick ${g.done ? 'on' : ''}`} aria-pressed={!!g.done} aria-label={g.done ? `Reopen kata: ${g.title}` : `Master kata: ${g.title}`} onClick={() => master(g)}>
          <Ic n={g.done ? 'check' : 'apply'} size={18} /><span className="tl">{g.done ? 'Mastered' : 'Master'}</span>
        </button>
      </div>
      {fx && <div className="bld-fx" aria-hidden="true"><i className="bld-slash" /><b className="bld-stamp"><Hanko />MASTERED</b></div>}
      {open && <Editor g={g} m={m} onClose={onClose} onMove={onMove} />}
    </li>
  )
}

function Discipline({ cat, m, openId, setOpenId, onMove, master, maskId, reduce }) {
  const [filter, setFilter] = useState('active')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const d = DISCIPLINES[cat], c = m.categories[cat]
  const list = m.goals.filter((g) => g.category === cat)
  const shown = list.filter((g) => (filter === 'active' ? !g.done || g.id === maskId : !!g.done))
  const add = async (e) => {
    e.preventDefault()
    const t = title.trim(); if (!t) return
    const r = await m.goal.add({ title: t, category: cat, ...(due ? { due } : {}) })
    if (r) { setTitle(''); setDue('') }
  }
  const closeEditor = (refocus) => { const id = openId; setOpenId(null); if (refocus) setTimeout(() => document.getElementById(`kata-t-${id}`)?.focus(), 0) }
  return (
    <div className={`disc-view c-${cat}`}>
      <header className="page-head">
        <span className="ghost" aria-hidden="true">{d.glyph}</span>
        <p className="eyebrow">Discipline</p>
        <h2>{d.name}<small>{d.plain}</small></h2>
        <p className="muted">{d.blurb}</p>
        <p className="ph-stats"><b>{c.open}</b> open · <b>{c.done}</b> mastered · <b>{c.avgProgress}%</b> sharpened on average</p>
        <Brush />
      </header>
      <section className="panel" aria-label={`${d.name} kata`}>
        <div className="toolbar">
          <div className="seg" role="radiogroup" aria-label="Show kata">
            {[['active', 'Active'], ['done', 'Done']].map(([v, l]) => (
              <label key={v}><input type="radio" name="filter" checked={filter === v} onChange={() => setFilter(v)} />{l}<small>{v === 'active' ? c.open : c.done}</small></label>
            ))}
          </div>
        </div>
        <form className="add" onSubmit={add}>
          <label className="grow"><span>New kata</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Name a form to train…" /></label>
          <label><span>Due date <small>(optional)</small></span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
          <button type="submit" className="btn primary"><Ic n="plus" />Add kata</button>
        </form>
        {shown.length === 0 ? (
          <p className="empty"><span aria-hidden="true">○</span>{filter === 'active' ? (list.length ? 'Every kata here is mastered. Add another.' : 'No kata in this discipline yet. Add the first.') : 'Nothing mastered here yet. Keep training.'}</p>
        ) : (
          <ul className="katas">
            {shown.map((g) => <Kata key={g.id} g={g} m={m} open={openId === g.id} setOpen={setOpenId} onClose={closeEditor} onMove={onMove} master={master} fx={!reduce && maskId === g.id} />)}
          </ul>
        )}
      </section>
    </div>
  )
}

/* ---------- Reflection (review) ---------- */
function Reflection({ m, go, master }) {
  const { overdue, stalled, almost, recent } = m
  const groups = [
    { k: 'lost', icon: 'lost', title: 'Path lost', hint: 'Kata past their due date.', list: overdue, tick: true, detail: (g) => `${daysLate(g.due)} days past due` },
    { k: 'neglect', icon: 'neglect', title: 'Neglected', hint: `Untouched for ${STALE_DAYS}+ days.`, list: stalled, tick: true, detail: (g) => `idle ${Math.floor(daysSince(g.updated_at))} days` },
    { k: 'near', icon: 'near', title: 'Near mastery', hint: 'Sharpened to 75% or more.', list: almost, tick: true, detail: (g) => `${g.progress}% sharpened` },
    { k: 'won', icon: 'mastered', title: 'Mastered', hint: 'Kata mastered in the last 30 days.', list: recent, tick: false, detail: (g) => `mastered ${g.done_at ? fmtDate(g.done_at) : 'recently'}` },
  ]
  return (
    <div className="reflection">
      <header className="page-head">
        <span className="ghost" aria-hidden="true">省</span>
        <p className="eyebrow">Still water</p>
        <h2>Reflection<small>Review</small></h2>
        <p className="muted">Sit still and look at the water. What was lost, what was neglected, what is nearly yours, and what is already done.</p>
        <Brush />
      </header>
      {overdue.length > 0 && (
        <p className="wrong-road"><Ic n="lost" size={18} /><span>Took the wrong road again? Even a steady blade finds a fork. Pick a kata below, re-set its date, and walk on. <i>(The dojo is still north. Probably.)</i></span></p>
      )}
      <div className="ref-grid">
        {groups.map((gr) => (
          <section key={gr.k} className={`panel th-${gr.k}`} aria-labelledby={`th-${gr.k}`}>
            <h3 id={`th-${gr.k}`}><Ic n={gr.icon} size={20} />{gr.title}<span className="count" aria-label={`${gr.list.length} kata`}>{gr.list.length}</span></h3>
            <p className="muted">{gr.hint}</p>
            {gr.list.length === 0 ? <p className="empty small"><span aria-hidden="true">○</span>{gr.k === 'won' ? 'Nothing mastered this month yet.' : 'Nothing here. The water is still.'}</p> : (
              <ul className="ref-list">
                {gr.list.map((g) => (
                  <li key={g.id} className={`c-${g.category}`}>
                    <button type="button" className="ref-open" onClick={() => go(g.category, g.id)}>
                      <CatChip cat={g.category} /><span className="lt">{g.title}</span><span className="muted">{gr.detail(g)}</span>
                    </button>
                    {gr.tick && <button type="button" className="tick sm" aria-label={`Master kata: ${g.title}`} onClick={() => master(g)}><Ic n="apply" size={16} /><span className="tl">Master</span></button>}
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

/* ---------- The Forge (wealth) ---------- */
function Forge({ m }) {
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
    <div className="forge">
      <header className="page-head">
        <span className="ghost" aria-hidden="true">鍛</span>
        <p className="eyebrow">Fire and steel</p>
        <h2>The Forge<small>Wealth</small></h2>
        <p className="muted">Every snapshot is a hammer stroke. The chart shows the climb on a log scale against the pace the path asks.</p>
        <Brush />
      </header>
      <section className="panel" aria-labelledby="h-log">
        <h3 id="h-log" className="eyebrow">Strike the iron</h3>
        <form className="add" onSubmit={submit}>
          <label>Snapshot date<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
          <label>Net worth ($)<input type="number" inputMode="decimal" min="0" step="any" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" /></label>
          <label className="grow"><span>Note <small>(optional)</small></span><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="a bonus, a windfall, a hard month…" /></label>
          <button type="submit" className="btn primary"><Ic n="coin" />Add snapshot</button>
        </form>
      </section>
      <section className="panel chart-card" aria-labelledby="h-ch">
        <h3 id="h-ch" className="eyebrow">The climb</h3>
        <WealthChart snaps={m.snaps} />
      </section>
      <section className="panel" aria-labelledby="h-led">
        <h3 id="h-led" className="eyebrow">Ledger</h3>
        {rows.length === 0 ? <p className="empty small"><span aria-hidden="true">○</span>The ledger is empty. Add your first snapshot above.</p> : (
          <div className="tbl-wrap">
            <table className="ledger">
              <thead><tr><th scope="col">Date</th><th scope="col" className="num">Net worth</th><th scope="col">Rank</th><th scope="col">Note</th><th scope="col"><span className="sr">Remove</span></th></tr></thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td>{fmtDate(s.date)}</td>
                    <td className="num">{money(s.amount, false)}</td>
                    <td>{rankName(s.amount)}</td>
                    <td className="muted">{s.note || ''}</td>
                    <td className="act"><button type="button" className="btn icon danger" aria-label={`Delete snapshot ${fmtDate(s.date)}`} onClick={() => del(s)}><Ic n="trash" size={16} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  )
}

/* ---------- shell ---------- */
const NAV = [['dash', 'Dojo', 'Mission', 'dojo'], ['learn', 'Study', 'Learn', 'learn'], ['apply', 'Practice', 'Apply', 'apply'], ['side', 'Wandering', 'Side Quests', 'side'], ['review', 'Reflection', 'Review', 'reflect'], ['wealth', 'The Forge', 'Wealth', 'forge'], ['books', 'Texts', 'Books', 'scroll']]
const BOOK_LABELS = { eyebrow: 'The unread shelf', title: 'Texts to Study', sub: 'Order the scrolls by when brush meets page, and mark the discipline each one sharpens.', add: 'Add a text', queue: 'Order of study', next: 'Study next', finished: 'Mastered', empty: 'The shelf is bare. Add the first text above.', noneFinished: 'No text mastered yet.' }

export default function Blade({ m }) {
  const [view, setView] = useState('dash')
  const [openId, setOpenId] = useState(null)
  const [maskId, setMaskId] = useState(null)
  const [say, setSay] = useState('')
  const reduce = useReduced()
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const go = (v, id = null) => { setView(v); setOpenId(id); if (!id) scrollTo(0, 0) }
  const master = async (g) => {
    const r = await m.goal.toggle(g)
    if (!r) return
    if (r.done) {
      setSay(`Kata mastered: ${g.title}`)
      if (!reduce) { setMaskId(g.id); clearTimeout(timer.current); timer.current = setTimeout(() => setMaskId(null), 950) }
    } else setSay(`Kata reopened: ${g.title}`)
  }
  if (!m.loaded) return <div className="skin-blade"><Defs /><Backdrop /><p className="loading">Sharpening the blade…</p></div>
  const nLost = m.overdue.length
  return (
    <div className="skin-blade">
      <Defs /><Backdrop />
      <header className="top">
        <div className="brand"><span className="b-seal" aria-hidden="true">道</span><div><h1>Way of the Blade</h1><p>{MISSION.name} · reach {money(MISSION.target)}</p></div></div>
        <nav aria-label="Sections">
          {NAV.map(([k, name, plain, icon]) => (
            <button key={k} type="button" className={`nav ${view === k ? 'on' : ''}`} aria-current={view === k ? 'page' : undefined} onClick={() => go(k)}>
              <Ic n={icon} size={18} /><span className="nl">{name}<small>{plain}</small></span>
              {k === 'review' && nLost > 0 && <span className="badge">{nLost}<span className="sr"> path lost</span></span>}
            </button>
          ))}
        </nav>
      </header>
      {m.error && <div className="err" role="alert"><span>{m.error}</span><button type="button" className="btn" onClick={m.clearError}>Dismiss</button></div>}
      <main>
        {view === 'dash' && <Dashboard m={m} go={go} />}
        {(view === 'learn' || view === 'apply' || view === 'side') && <Discipline key={view} cat={view} m={m} openId={openId} setOpenId={setOpenId} onMove={setView} master={master} maskId={maskId} reduce={reduce} />}
        {view === 'review' && <Reflection m={m} go={go} master={master} />}
        {view === 'wealth' && <Forge m={m} />}
        {view === 'books' && <Books m={m} labels={BOOK_LABELS} />}
      </main>
      <div className="sr" role="status">{say}</div>
    </div>
  )
}
