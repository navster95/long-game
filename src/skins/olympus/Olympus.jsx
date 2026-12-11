import { useEffect, useRef, useState } from 'react'
import { MISSION, money, pct, date as fmtDate } from '../../mission.js'
import { today, short, daysSince, STALE_DAYS } from '../../derive.js'
import { popXY } from '../../popover.js'
import WealthChart from '../../WealthChart.jsx'
import { W, H, TRAIL, trailPath, pointAt, climbFrac, SHRINES, oracle, threadFrac, threadMeters, LABORS, fillPct } from './olympus.js'
import Books from '../../Books.jsx'
import './olympus.css'

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const isOverdue = (g) => !g.done && g.due && g.due < today()
const daysLate = (g) => Math.max(1, Math.round((new Date(`${today()}T00:00`) - new Date(`${g.due}T00:00`)) / 86_400_000))
const P = (d) => <path d={d} />

// Hand-drawn 24px stroke icons.
const ICONS = {
  owl: <><path d="M5 9c0-4 3-6 7-6s7 2 7 6v6c0 3.500-3 6-7 6s-7-2.500-7-6z" /><circle cx="9.200" cy="10" r="2.200" /><circle cx="14.800" cy="10" r="2.200" /><path d="M12 12.500l-1 2h2zM9 21v1.500M15 21v1.500M3.500 6l2 2M20.500 6l-2 2" /></>,
  club: <><path d="M15 3c3 .5 5.500 3 5 6-.4 2.400-2.500 3.600-4.500 3.200L7 20.500c-.9.900-2.300.9-3.200 0s-.9-2.300 0-3.200L12 9c-.4-2 .8-4.200 3-6z" /><path d="M16 7.500l1 1" /></>,
  ship: <><path d="M3 16h18c-1 3.500-3.500 5-6 5H9c-2.500 0-5-1.500-6-5zM12 3v13M12 4c3 1 5.500 4 6 8h-6M12 6c-2.500 1-4 3.500-4.500 6H12" /></>,
  bolt: P('M13 2L5 13.500h6L10 22l9-12.500h-6z'),
  check: P('M5 12.500l4.500 4.500L19 7.500'),
  plus: P('M12 5v14M5 12h14'),
  trash: P('M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5'),
  pencil: P('M4 20l1-4L16 5l3 3L8 19zM14 7l3 3'),
  close: P('M6 6l12 12M18 6L6 18'),
  peak: P('M2 20L9 7l4 6 3-4 6 11zM9 7l1.500 3 1.500-1.200'),
  scroll: P('M7 4h11a2 2 0 0 1 2 2v1H9M7 4a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7M8 11h8M8 15h6'),
  coin: <><circle cx="12" cy="12" r="8.500" /><path d="M9.500 9.500c.6-1.400 4.200-1.400 4.800.3s-4.800 1.600-4.800 3.600 4 2 4.900.6M12 6.500v1.400M12 16.100v1.400" /></>,
  column: P('M6 3h12M7 6h10M9 6l-.5 12M15 6l.5 12M12 6v12M6 21h12M7 18h10'),
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.900 4.900L7 7M17 17l2.100 2.100M4.900 19.100L7 17M17 7l2.100-2.100" /></>,
  scales: P('M12 3v18M6 21h12M4 7h16M4 7l-2 7a3 3 0 0 0 4 0zM20 7l-2 7a3 3 0 0 0 4 0z'),
  hourglass: P('M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9'),
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="2.800" /></>,
  moon: P('M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z'),
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.500" /></>,
  laurel: P('M12 21c-4 0-7-3-7-8M12 21c4 0 7-3 7-8M6 15l-2-2 3-.5M18 15l2-2-3-.5M7 10L5 7.500 8.500 8M17 10l2-2.500L15.500 8M9.500 6L9 3l3 1.500M14.500 6L15 3l-3 1.500'),
}
const Ic = ({ n, size = 18, className }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.900" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[n]}</svg>
)

const VIEWS = [['summit', 'The Summit', 'peak'], ['labors', 'Labors', 'column'], ['oracle', 'The Oracle', 'eye'], ['treasury', 'Treasury', 'coin'], ['library', 'Library', 'scroll']]
const BOOK_LABELS = { eyebrow: 'The Library · scrolls to read', title: 'The Library', sub: 'Scrolls in the order of study, each marked for the labor it will serve.', add: 'Shelve a scroll', queue: 'Order of study', next: 'Unroll next', finished: 'Scrolls read', empty: 'The shelves are bare. Shelve the first scroll above.', emptyFilter: 'No scrolls for this labor.', noneFinished: 'No scrolls fully read yet.' }
const Meander = ({ className = '' }) => <span className={`olp-meander ${className}`} aria-hidden="true" />

/* ---------- black-figure silhouettes (my own drawings) ---------- */
function Frieze({ kind }) {
  return (
    <svg className="olp-frieze" viewBox="0 0 120 60" aria-hidden="true" focusable="false">
      {kind === 'owl' && <g fill="var(--fig)"><path d="M60 8c-13 0-20 9-20 20 0 4 1 7 2 10-6 3-10 9-10 15h56c0-6-4-12-10-15 1-3 2-6 2-10 0-11-7-20-20-20z" /><path d="M44 12l-6-8 12 4zM76 12l6-8-12 4z" /><circle cx="51" cy="26" r="6.500" fill="var(--pot)" /><circle cx="69" cy="26" r="6.500" fill="var(--pot)" /><circle cx="51" cy="26" r="2.600" /><circle cx="69" cy="26" r="2.600" /><path d="M60 29l-3 7h6z" fill="var(--pot)" /><path d="M50 44q10 6 20 0M48 50q12 6 24 0" stroke="var(--pot)" strokeWidth="1.300" fill="none" /></g>}
      {kind === 'labor' && <g fill="var(--fig)"><circle cx="38" cy="14" r="6" /><path d="M31 22l14 0 4 16-5 0-1 20h-5l-2-14-2 14h-5l-1-20-5 0z" /><path d="M45 24l16-14 4 4-14 18z" /><path d="M60 6l10 6-3 6-10-6z" /><path d="M72 40c6-8 20-10 30-6l8-6 2 8-5 4 3 14h-5l-3-10-10 0-3 10h-5l1-10-12 2-3 8h-5z" /><path d="M16 56h100" stroke="var(--fig)" strokeWidth="2" /></g>}
      {kind === 'ship' && <g fill="var(--fig)"><path d="M10 38h92c-4 12-14 16-24 16H34c-10 0-20-4-24-16z" /><path d="M56 6v32" stroke="var(--fig)" strokeWidth="2.500" /><path d="M58 8c16 4 26 14 28 28H58z" /><path d="M54 14c-12 4-20 12-22 22h22z" /><path d="M96 38l12-8v10zM14 38L4 30v10z" /><path d="M20 50q6 6 12 0t12 0 12 0 12 0 12 0" stroke="var(--pot)" strokeWidth="1.400" fill="none" /></g>}
      {kind === 'fates' && <g fill="var(--fig)"><circle cx="24" cy="14" r="6" /><path d="M16 56l4-34h8l4 34z" /><circle cx="60" cy="14" r="6" /><path d="M52 56l4-34h8l4 34z" /><circle cx="96" cy="14" r="6" /><path d="M88 56l4-34h8l4 34z" /><path d="M30 34q15 10 30 0t36 0" stroke="var(--fig)" strokeWidth="1.500" fill="none" /></g>}
      {kind === 'oracle' && <g fill="var(--fig)"><path d="M60 4l8 14h-16z" /><path d="M44 20h32l-4 36H48z" /><circle cx="60" cy="34" r="6" fill="var(--pot)" /><circle cx="60" cy="34" r="2.200" /><path d="M24 56q8-24 20-30M96 56q-8-24-20-30" stroke="var(--fig)" strokeWidth="2.500" fill="none" /></g>}
      {kind === 'coin' && <g fill="var(--fig)"><path d="M20 20h80l-6 6H26zM28 26h6v22h-6zM46 26h6v22h-6zM68 26h6v22h-6zM86 26h6v22h-6zM20 48h80v6H20zM60 4l30 14H30z" /></g>}
    </svg>
  )
}

/* ---------- amphora that fills as progress rises ---------- */
const AMPH = 'M14 4h12v5c0 3-2 4.500-3 5.500 10 4 12 14 11 24-1 10-6 16-10 19v3H16v-3C12 59 7 53 6 43 5 33 7 20 17 14.500 16 13.500 14 12 14 9z'
function Amphora({ g, size = 48 }) {
  const p = fillPct(g)
  const id = `olp-amp-${g.id}`
  return (
    <span className={`olp-amph c-${g.category} ${g.done ? 'done' : ''}`} style={{ width: size, height: size * 1.6 }} role="progressbar" aria-label={`Progress for "${g.title}"`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-valuetext={`${p}%`}>
      <svg viewBox="0 0 40 64" aria-hidden="true" focusable="false">
        <defs><clipPath id={id}><path d={AMPH} /></clipPath></defs>
        <path className="handle" d="M14 9C3 10 2 22 7 29M26 9c11 1 12 13 7 20" />
        <path className="body" d={AMPH} />
        <g clipPath={`url(#${id})`}><rect className="fill" x="0" y="0" width="40" height="64" style={{ transform: `translateY(${100 - p}%)` }} /><rect className="meniscus" x="0" y="0" width="40" height="2" style={{ transform: `translateY(${(100 - p) * 0.64}px)` }} /></g>
        <path className="band" d="M8 33h24M7.500 37h25" />
        <path className="outline" d={AMPH} />
      </svg>
    </span>
  )
}

/* ---------- pottery panel ---------- */
function Pot({ title, kicker, frieze, aside, className = '', children, ...rest }) {
  return (
    <section className={`olp-pot ${className}`} {...rest}>
      <header className="pot-h">
        <Meander />
        <div className="pot-row">
          <div><p className="kicker">{kicker}</p><h2>{title}</h2></div>
          {aside}
          {frieze && <Frieze kind={frieze} />}
        </div>
      </header>
      <div className="pot-b">{children}</div>
    </section>
  )
}

const CatChip = ({ cat }) => <span className={`chip c-${cat}`}><Ic n={LABORS[cat].icon} size={14} />{LABORS[cat].name}<small>{LABORS[cat].plain}</small></span>
const Frown = ({ g }) => <span className="frown"><Ic n="bolt" size={14} />THE GODS FROWN<small>{daysLate(g)}d late</small></span>

/* ---------- shrines and the climber ---------- */
function Shrine({ x, y, lit, s = 1, summit }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} className={lit ? 'olp-shrine lit' : 'olp-shrine ruin'}>
      {(lit || summit) && <circle className="glow" cy="-18" r="34" fill="url(#olp-glow)" opacity={lit ? 1 : 0.5} />}
      <rect className="stone" x="-18" y="-4" width="36" height="4" /><rect className="stone" x="-16" y="-8" width="32" height="4" />
      {lit ? [-12, -4, 4, 12].map((c) => <rect key={c} className="stone" x={c - 1.700} y="-22" width="3.400" height="14" />) : (
        <>
          <rect className="stone" x="-13.700" y="-22" width="3.400" height="14" />
          <path className="stone" d="M-5.700-8v-6l2.200-2 1.200 1.500 1-1.500V-8z" />
          <rect className="stone" x="2.300" y="-13" width="3.400" height="5" />
          <rect className="stone" x="10.300" y="-22" width="3.400" height="14" />
        </>
      )}
      {lit ? <rect className="stone" x="-17" y="-26" width="34" height="4" /> : <path className="stone" d="M-17-26h20l-2 4h-18z" />}
      {lit ? <path className="stone roof" d="M-19-26L0-38l19 12z" /> : <path className={`stone roof ${summit ? 'gilt' : ''}`} d="M-19-26L-1-37l3 5-3 3 2 3z" />}
      {!lit && <path className="rubble" d="M8-4l4-3 3 3zM14-5l3-2 2 2zM-22-1l4-2 3 2z" />}
      {lit && (
        <g className="laurel" aria-hidden="true">
          {[-1, 1].map((d) => [0, 1, 2].map((i) => <ellipse key={`${d}${i}`} cx={d * (22 + i * 3)} cy={-3 - i * 5} rx="2.500" ry="1.100" transform={`rotate(${d * (-40 + i * 12)} ${d * (22 + i * 3)} ${-3 - i * 5})`} />))}
        </g>
      )}
    </g>
  )
}

function Climber({ x, y, still }) {
  return (
    <g className="olp-climber" style={{ transform: `translate(${x}px, ${y}px)`, transition: still ? 'none' : undefined }}>
      <g transform="scale(1.5)">
      <circle className="halo" cy="-14" r="14" fill="url(#olp-torch)" />
      <path className="flame" d="M7-24c-3 3-3 5-1 7 2-1 4-1 4-3 1 1 1 2 0 3 3-2 2-6-3-7z" />
      <path className="staff" d="M7-17v10" />
      <circle className="head" cx="0" cy="-17" r="2.800" />
      <path className="body" d="M0-14l-3 8 2 6h-1.500v-0.01M0-14l3 8-2 6M0-14v7M-5-5l5-1M0-11l7-6" />
      <ellipse className="shadow" cx="0" cy="1" rx="6" ry="1.500" />
      </g>
    </g>
  )
}

const CONSTELLATIONS = [
  { pts: [[60, 70], [110, 48], [168, 66], [214, 38], [262, 74]], tag: 'a' },
  { pts: [[690, 52], [742, 30], [790, 68], [740, 96], [690, 52]], tag: 'b' },
  { pts: [[820, 150], [850, 120], [872, 170]], tag: 'c' },
]
const STARS = [[30, 30], [140, 24], [300, 40], [350, 82], [410, 20], [470, 52], [520, 18], [640, 30], [610, 84], [860, 40], [870, 90], [120, 120], [40, 150], [250, 120], [780, 130]]

function Mountain({ m, tip, setTip }) {
  const { latest, milestones } = m
  const f = climbFrac(latest?.amount)
  const [shown, setShown] = useState(0)
  useEffect(() => { const t = setTimeout(() => setShown(f), 150); return () => clearTimeout(t) }, [f])
  const cl = pointAt(shown)
  const sp = pointAt(1)
  return (
    <div className="olp-scene">
      <svg viewBox={`0 0 ${W} ${H}`} aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id="olp-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--sky-1)' }} /><stop offset=".7" style={{ stopColor: 'var(--sky-2)' }} /><stop offset="1" style={{ stopColor: 'var(--sky-3)' }} /></linearGradient>
          <linearGradient id="olp-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--sea-1)' }} /><stop offset="1" style={{ stopColor: 'var(--sea-2)' }} /></linearGradient>
          <linearGradient id="olp-m1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" style={{ stopColor: 'var(--m-lit)' }} /><stop offset="1" style={{ stopColor: 'var(--m-mid)' }} /></linearGradient>
          <linearGradient id="olp-gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#fff0a8" /><stop offset=".5" stopColor="#e5b83a" /><stop offset="1" stopColor="#a87912" /></linearGradient>
          <radialGradient id="olp-glow"><stop offset="0" stopColor="#ffe98a" stopOpacity=".85" /><stop offset="1" stopColor="#ffd75a" stopOpacity="0" /></radialGradient>
          <radialGradient id="olp-torch"><stop offset="0" stopColor="#ffd24a" stopOpacity=".55" /><stop offset="1" stopColor="#ffb02e" stopOpacity="0" /></radialGradient>
          <radialGradient id="olp-sun"><stop offset="0" stopColor="#fffbe0" /><stop offset=".45" stopColor="#ffe488" /><stop offset="1" stopColor="#ffd25a" stopOpacity="0" /></radialGradient>
        </defs>
        <rect width={W} height={H} fill="url(#olp-sky)" />
        {/* day: sun. night: moon, stars and my own constellations */}
        <g className="by-day"><circle cx="150" cy="96" r="120" fill="url(#olp-sun)" /><circle cx="150" cy="96" r="30" fill="#fff6c8" />{Array.from({ length: 14 }, (_, i) => <path key={i} className="ray" d="M150 40v-26" transform={`rotate(${i * (360 / 14)} 150 96)`} />)}</g>
        <g className="by-night">
          {STARS.map(([x, y], i) => <circle key={i} className="star" cx={x} cy={y} r={i % 3 ? 1.400 : 2} style={{ '--d': `${(i * 0.37) % 3}s` }} />)}
          {CONSTELLATIONS.map((c) => (
            <g key={c.tag}><polyline className="cline" points={c.pts.map((p) => p.join(',')).join(' ')} />{c.pts.map(([x, y], i) => <circle key={i} className="cstar" cx={x} cy={y} r="2.600" />)}</g>
          ))}
          <path d="M620 40a30 30 0 1 0 38 36 24 24 0 1 1-38-36z" className="moon" transform="translate(130 20)" />
        </g>
        {/* distant range */}
        <path className="far" d="M0 470L70 410 130 440 210 372 280 420 350 360 400 410 480 330 520 350 580 300 640 350 720 330 790 392 850 360 900 400V500H0z" />
        {/* the sacred mountain */}
        <path className="mtn" d="M40 506C120 450 190 424 250 364 300 316 340 304 380 254 430 194 500 154 530 112L560 62 592 108C625 152 680 192 705 242 740 302 800 332 832 392 852 432 880 474 896 506z" />
        <path className="mtn-shade" d="M560 62L592 108C625 152 680 192 705 242 740 302 800 332 832 392 852 432 880 474 896 506L610 506 596 380 574 280 548 190 566 120z" />
        <path className="cap" d="M560 62L530 112 548 108 562 130 575 106 592 108z" />
        <path className="ridge" d="M250 364L300 400 372 384M380 254l40 40 60-10M705 242l-50 30-40-10M832 392l-60 20" />
        <g className="strata">{['M120 470C220 440 300 452 380 430','M300 372C380 350 470 362 540 330','M450 262C520 248 600 262 660 236','M520 170C550 160 590 166 616 150']. map((d) => <path key={d} d={d} />)}</g>
        <g className="trees">{[[70, 498], [86, 500], [828, 500], [846, 502], [866, 500], [200, 484], [770, 470]].map(([x, y], i) => <path key={i} d={`M${x} ${y}c-5-10-5-26 0-40 5 14 5 30 0 40z`} />)}</g>
        {/* clouds ring the heights */}
        <g className="cloud"><ellipse cx="250" cy="300" rx="70" ry="13" /><ellipse cx="300" cy="292" rx="46" ry="12" /><ellipse cx="740" cy="250" rx="64" ry="12" /><ellipse cx="700" cy="244" rx="40" ry="10" /><ellipse cx="420" cy="196" rx="52" ry="10" /><ellipse cx="640" cy="150" rx="44" ry="9" /></g>
        {/* the winding path: dashed ahead, gold behind */}
        <path className="trail" d={trailPath()} />
        <path className="trail-done" d={trailPath(f)} />
        {milestones.map((x, i) => {
          const p = pointAt(climbFrac(x.amount))
          return <Shrine key={x.amount} x={p.x} y={p.y + 3} lit={x.reached} s={i === milestones.length - 1 ? 1.600 : 1.050} summit={i === milestones.length - 1} />
        })}
        <Climber x={cl.x} y={cl.y} />
        {/* the wine-dark sea */}
        <path className="sea" d={`M0 490c30-8 60-8 90 0s60 8 90 0 60-8 90 0 60 8 90 0 60-8 90 0 60 8 90 0 60-8 90 0 60 8 90 0 60-8 90 0 60 8 90 0 60-8 90 0V${H}H0z`} />
        <g className="waves">{[0, 1, 2, 3].map((r) => <path key={r} d={`M${-20 + r * 30} ${512 + r * 11}q18-8 36 0t36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0 36 0`} />)}</g>
        <path className="shore" d="M52 494q40-14 100 0l20 6H40z" />
        <g className="boat"><path d="M770 520h60c-4 9-10 12-18 12h-24c-8 0-14-3-18-12z" /><path d="M800 490v30M802 492c10 5 16 14 18 26h-18zM798 496c-8 4-13 12-14 22h14z" /></g>
      </svg>
      {milestones.map((x, i) => {
        const p = pointAt(climbFrac(x.amount))
        const sh = SHRINES[i]
        const on = tip === i
        return (
          <button key={x.amount} type="button" className={`olp-shr ${x.reached ? 'lit' : ''} ${on ? 'on' : ''}`} style={{ left: `${(p.x / W) * 100}%`, top: `${((p.y - (i === 7 ? 16 : 10)) / H) * 100}%` }}
            aria-label={`${sh.name}, ${short(x.amount)}: ${x.reached ? `lit ${fmtDate(x.date)}` : 'in ruin'}`}
            onPointerEnter={(e) => e.pointerType === 'mouse' && setTip(i)} onPointerLeave={(e) => e.pointerType === 'mouse' && document.activeElement !== e.currentTarget && setTip(null)}
            onFocus={() => setTip(i)} onBlur={() => setTip(null)} onClick={() => setTip(i)} />
        )
      })}
      {tip != null && (() => {
        const x = m.milestones[tip], sh = SHRINES[tip], p = pointAt(climbFrac(x.amount))
        return (
          <div className="olp-tip" role="tooltip" style={{ left: `${(p.x / W) * 100}%`, top: `${((p.y - 14) / H) * 100}%`, ...popXY(p.x / W, (p.y - 14) / H) }}>
            <b>{sh.name}</b>
            <span>{short(x.amount)} · {sh.virtue}</span>
            {x.reached ? <em className="lit"><Ic n="laurel" size={14} />Lit {fmtDate(x.date)}</em> : <em><Ic n="column" size={14} />In ruin{latest ? ` · ${short(Math.max(0, x.amount - latest.amount))} to climb` : ''}</em>}
          </div>
        )
      })()}
      <div className="olp-here" style={{ left: `${(cl.x / W) * 100}%`, top: `${(cl.y / H) * 100}%` }} aria-hidden="true" />
    </div>
  )
}

/* ---------- glyph badge for the oracle ---------- */
function OracleCard({ pace }) {
  const o = oracle(pace)
  return (
    <Pot title="The oracle speaks" kicker="Pace" frieze="oracle" className={`oracle o-${o.word.toLowerCase()}`}>
      <p className="verdict"><Ic n={o.glyph} size={30} /><b>{o.word}</b></p>
      <p>{o.line}</p>
      {pace.diff != null && <p className="fine">{short(Math.abs(pace.diff))} {pace.diff >= 0 ? 'ahead of' : 'behind'} where the compounding path says you should stand ({short(pace.expected)}).</p>}
    </Pot>
  )
}

/* ---------- the Fates ---------- */
function Fates({ cd, first }) {
  const elapsed = first ? daysSince(first.date) : 0
  const f = threadFrac(cd.days, elapsed)
  const yrs = MISSION.deadline.slice(0, 4)
  const years = Array.from({ length: 6 }, (_, i) => i)
  return (
    <Pot title="The Fates" kicker="Time" frieze="fates" className="fates">
      <figure className="fates-fig" aria-label={`The three Fates spin, measure and cut your thread: ${cd.days.toLocaleString()} days remain until ${yrs}`}>
        <svg viewBox="0 10 360 150" aria-hidden="true" focusable="false">
          {/* Clotho spins */}
          <g className="fate"><circle cx="64" cy="40" r="9" /><path d="M46 140l6-84q12-8 24 0l6 84z" /><path d="M50 74q-12 12-14 34" className="arm" /><path d="M26 34l-10 54" className="stick" /><circle cx="24" cy="30" r="8" className="wool" />
            <g className="spindle"><path d="M84 84l8 20" className="stick" /><circle cx="88" cy="94" r="5" className="whorl" /></g></g>
          {/* Lachesis measures */}
          <g className="fate"><circle cx="180" cy="40" r="9" /><path d="M162 140l6-84q12-8 24 0l6 84z" /><path d="M196 78l26 8" className="arm" /><path d="M222 74v26M214 76v22M230 76v22" className="rod" /></g>
          {/* Atropos cuts */}
          <g className="fate"><circle cx="296" cy="40" r="9" /><path d="M278 140l6-84q12-8 24 0l6 84z" /><path d="M280 78l-24 14" className="arm" />
            <g className="shears"><path d="M246 90l22 8M246 100l22-8" className="stick" /><circle cx="244" cy="89" r="3.500" className="whorl" /><circle cx="244" cy="101" r="3.500" className="whorl" /></g></g>
          <path className="thread" d="M92 98C120 118 150 82 184 94S232 102 252 95" />
          <path className="floor" d="M10 150h340" />
        </svg>
        <div className="thread-meter" aria-hidden="true">
          <div className="tm-track"><i className="tm-left" style={{ width: `${f * 100}%` }} /><span className="tm-cut"><Ic n="close" size={12} /></span></div>
          <div className="tm-ticks">{years.map((i) => <span key={i}>{i === 0 ? 'now' : `+${Math.round((cd.days / 365.25) * (i / 5))}y`}</span>)}</div>
        </div>
        <figcaption className="sr">{cd.days.toLocaleString()} days of thread remain, about {threadMeters(cd.days).toFixed(1)} metres at one centimetre a day. {cd.years} years and {cd.restDays} days.</figcaption>
      </figure>
      <p className="thread-days"><b>{cd.days.toLocaleString()}</b> days of thread remain until {yrs}</p>
      <p className="fine"><Ic n="hourglass" size={14} /> {threadMeters(cd.days).toFixed(1)} m of thread at 1 cm per day, which is {cd.years} years and {cd.restDays} days.</p>
    </Pot>
  )
}

/* ---------- summit ---------- */
function Summit({ m, snap, goLabors, tick, openGoal }) {
  const { latest, countdown: cd, requiredGrowth: growth, categories, milestones } = m
  const [start, setStart] = useState('')
  const [tip, setTip] = useState(null)
  useEffect(() => {
    if (tip == null) return
    const off = () => setTip(null)
    const key = (e) => e.key === 'Escape' && off()
    const away = (e) => !e.target.closest?.('.olp-shr') && off()
    addEventListener('scroll', off, true); addEventListener('keydown', key); addEventListener('pointerdown', away)
    return () => { removeEventListener('scroll', off, true); removeEventListener('keydown', key); removeEventListener('pointerdown', away) }
  }, [tip])
  const submit = (e) => {
    e.preventDefault()
    const n = Number(start)
    if (start === '' || !(n > 0)) return
    snap.add({ date: today(), amount: n })
    setStart('')
  }
  const lit = milestones.filter((x) => x.reached).length
  const o = oracle(m.pace)
  const summary = `Mount Olympus. ${latest ? `You stand at ${money(latest.amount, false)}, ${pct(m.progress)} of the ${money(MISSION.target)} summit, climbing a log scale.` : 'You wait at the shore with nothing logged yet.'} ${lit} of ${milestones.length} shrines are lit. ${milestones.map((x, i) => `${SHRINES[i].name} at ${short(x.amount)}: ${x.reached ? `lit ${fmtDate(x.date)}` : 'in ruin'}`).join('; ')}. The oracle speaks: ${o.word}.`
  return (
    <div className="olp-summit">
      {!latest && (
        <Pot title="Every hero begins at the shore" kicker="The first step" frieze="ship" className="shore-card">
          <form className="olp-first" onSubmit={submit}>
            <label htmlFor="olp-first">Enter your starting net worth, and the climb begins.</label>
            <div className="row">
              <span className="dollar" aria-hidden="true">{MISSION.symbol}</span>
              <input id="olp-first" type="number" step="any" min="0" inputMode="decimal" placeholder="0" aria-label={`Net worth today in ${MISSION.currency}`} value={start} onChange={(e) => setStart(e.target.value)} />
              <button className="btn gold" type="submit"><Ic n="coin" size={16} />Log first snapshot</button>
            </div>
          </form>
        </Pot>
      )}

      <figure className="olp-hero" aria-label={`Mount Olympus: ${latest ? `${money(latest.amount, false)} of ${money(MISSION.target)}` : 'ascent not begun'}`}>
        <figcaption className="sr">{summary}</figcaption>
        <Meander className="top" />
        <div className="hero-top">
          <div><p className="kicker">The Ascent of Mount Olympus</p>
            <p className="worth"><span className="amt">{latest ? money(latest.amount, false) : money(0)}</span><span className="of">of {money(MISSION.target)} · {pct(m.progress)} of the way, on a log scale</span></p></div>
          <div className={`pill o-${o.word.toLowerCase()}`} role="status"><Ic n={o.glyph} size={20} /><span><small>The oracle speaks</small><b>{o.word}</b></span></div>
        </div>
        <Mountain m={m} tip={tip} setTip={setTip} />
        <ol className="olp-legend">
          {milestones.map((x, i) => (
            <li key={x.amount} className={x.reached ? 'lit' : ''}><Ic n={x.reached ? 'laurel' : 'column'} size={14} /><b>{short(x.amount)}</b><span>{SHRINES[i].name}</span><em>{x.reached ? `Lit ${fmtDate(x.date)}` : 'In ruin'}</em></li>
          ))}
        </ol>
      </figure>

      <div className="olp-trio">
        <OracleCard pace={m.pace} />
        <Fates cd={cd} first={m.first} />
        <Pot title="The climb ahead" kicker="Growth" frieze="coin">
          <p className="big">{growth != null ? <>{pct(growth)}<small>/yr</small></> : 'N/A'}</p>
          <p>{growth != null ? 'Yearly growth needed to reach the summit by the deadline.' : 'A first snapshot reveals the growth the gods require.'}</p>
          <p className="fine">Deadline {fmtDate(MISSION.deadline)}</p>
        </Pot>
      </div>

      <section className="olp-trials" aria-labelledby="olp-tr-h">
        <h2 id="olp-tr-h" className="olp-band"><span>The three trials</span></h2>
        <ul>
          {Object.entries(LABORS).map(([k, c]) => {
            const cat = categories[k]
            return (
              <li key={k} className={`trial c-${k}`}>
                <Ic n={c.icon} size={30} className="t-ic" />
                <div className="t-main">
                  <h3>{c.name}<small>{c.plain}</small></h3>
                  <p>{c.blurb}</p>
                  <p className="t-count"><b>{cat.done}</b> of {cat.total} labors done · {cat.open} open</p>
                  <div className="t-bar" role="progressbar" aria-label={`${c.name} average progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={cat.avgProgress} aria-valuetext={`${cat.avgProgress}%`}><i style={{ width: `${cat.avgProgress}%` }} /><b>{cat.avgProgress}%</b></div>
                </div>
                <button type="button" className="btn" onClick={() => goLabors(k)} aria-label={`Open ${c.name} labors (${c.plain}), ${cat.open} open`}>Open<Ic n="plus" size={14} /></button>
              </li>
            )
          })}
        </ul>
      </section>

      <Pot title="Next labors" kicker="Up next" frieze="labor">
        {m.upNext.length === 0 ? <p className="empty">No labors remain. Name the next in the Labors hall.</p> : <ul className="mini">{m.upNext.map((g) => <Mini key={g.id} g={g} tick={tick} openGoal={openGoal} />)}</ul>}
      </Pot>
    </div>
  )
}

function Mini({ g, tick, openGoal, note }) {
  const over = isOverdue(g)
  return (
    <li className={`mini-i c-${g.category} ${g.done ? 'done' : ''}`}>
      <Clicker g={g} tick={tick} />
      <button type="button" className="mini-b" onClick={(e) => openGoal(g.id, e.currentTarget)} aria-label={`Open labor "${g.title}"`}>
        <span className="mini-t">{g.title}</span>
        <span className="mini-m"><CatChip cat={g.category} />
          {over && <Frown g={g} />}
          {!over && g.due && <span>Due {fmtDate(g.due)}</span>}
          {note && <span>{note}</span>}
          {!g.done && <span>{g.progress}%</span>}
        </span>
      </button>
    </li>
  )
}

function Clicker({ g, tick }) {
  return (
    <button type="button" className="clicker" role="checkbox" aria-checked={!!g.done} aria-label={`Mark "${g.title}" ${g.done ? 'not done' : 'done'}`} onClick={(e) => tick(g, e.currentTarget)}>
      <Ic n="check" size={18} />
    </button>
  )
}

/* ---------- labors ---------- */
function Labors({ m, cat, setCat, tick, openGoal, goal }) {
  const [filter, setFilter] = useState('active')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const c = LABORS[cat]
  const list = m.goals.filter((g) => g.category === cat)
  const shown = list.filter((g) => (filter === 'done' ? g.done : !g.done))
  const submit = (e) => {
    e.preventDefault()
    if (!title.trim()) return
    goal.add({ title, category: cat, due: due || null })
    setTitle(''); setDue('')
  }
  return (
    <>
      <div className="olp-tabs" role="tablist" aria-label="Kinds of labor">
        {Object.entries(LABORS).map(([k, x]) => (
          <button key={k} type="button" role="tab" aria-selected={cat === k} className={`ltab c-${k}`} onClick={() => setCat(k)}>
            <Ic n={x.icon} size={24} />
            <span><b>{x.name}</b><small>{x.plain}</small></span>
            <em aria-label={`${m.categories[k].open} open`}>{m.categories[k].open}</em>
          </button>
        ))}
      </div>
      <Pot title={`${c.name} · ${c.plain}`} kicker="The labors" frieze={cat === 'learn' ? 'owl' : cat === 'apply' ? 'labor' : 'ship'} className={`hall c-${cat}`} role="tabpanel" aria-label={`${c.name} labors`}
        aside={<div className="seg" role="radiogroup" aria-label="Show">{[['active', 'Active'], ['done', 'Done']].map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={filter === k} onClick={() => setFilter(k)}>{l}</button>)}</div>}>
        <p className="muted">{c.blurb} {m.categories[cat].hint}.</p>
        <form className="add" onSubmit={submit}>
          <input aria-label="New labor title" placeholder="Name a new labor…" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
          <input type="date" aria-label="New labor due date" value={due} onChange={(e) => setDue(e.target.value)} />
          <button className="btn gold" type="submit"><Ic n="plus" size={16} />Add labor</button>
        </form>
        <ol className="labors">{shown.map((g) => <Labor key={g.id} g={g} tick={tick} openGoal={openGoal} />)}</ol>
        {!shown.length && <p className="empty">{filter === 'done' ? 'No labor is finished in this hall yet. Nike awaits the first.' : 'The hall is quiet. Name the first labor above.'}</p>}
      </Pot>
    </>
  )
}

function Labor({ g, tick, openGoal }) {
  const over = isOverdue(g)
  return (
    <li className={`labor c-${g.category} ${g.done ? 'done' : ''} ${over ? 'over' : ''}`}>
      <Amphora g={g} />
      <Clicker g={g} tick={tick} />
      <div className="l-main">
        <h3>{g.title}</h3>
        <div className="l-meta">
          <CatChip cat={g.category} />
          {!!g.done && <span className="won"><Ic n="laurel" size={14} />VICTORY</span>}
          {over && <Frown g={g} />}
          {g.due && <span className="due">Due {fmtDate(g.due)}</span>}
          <span className="pctn">{fillPct(g)}% full</span>
        </div>
        {g.notes && <p className="l-note">{g.notes}</p>}
      </div>
      <button type="button" className="btn sm" aria-label={`Edit labor "${g.title}"`} onClick={(e) => openGoal(g.id, e.currentTarget)}><Ic n="pencil" size={14} />Edit</button>
    </li>
  )
}

/* ---------- editor ---------- */
function Editor({ g, patch, goal, onClose }) {
  const [title, setTitle] = useState(g.title)
  const [notes, setNotes] = useState(g.notes || '')
  const [progress, setProgress] = useState(g.progress)
  const ref = useRef(null)
  useEffect(() => { setTitle(g.title); setNotes(g.notes || ''); setProgress(g.progress) }, [g])
  useEffect(() => { ref.current?.focus() }, [])
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  const saveProgress = (e) => progress !== g.progress && patch(g, { progress, done: progress === 100 }, e.currentTarget)
  const saveTitle = () => (title.trim() && title !== g.title ? goal.patch(g.id, { title }) : setTitle(g.title))
  const keys = (e) => {
    if (e.key !== 'Tab') return
    const f = [...ref.current.querySelectorAll('button, input, textarea')].filter((x) => !x.disabled)
    const first = f[0], last = f.at(-1)
    if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
  const idc = `olp-cat-${g.id}`
  return (
    <>
      <div className="olp-scrim" onClick={onClose} aria-hidden="true" />
      <aside className={`olp-editor c-${g.category}`} role="dialog" aria-modal="true" aria-label={`Labor: ${g.title}`} tabIndex={-1} ref={ref} onKeyDown={keys}>
        <Meander />
        <header className="ed-h">
          <p className="kicker">Tablet of Labor</p>
          <button type="button" className="icon-btn" aria-label="Close editor" onClick={onClose}><Ic n="close" size={18} /></button>
        </header>
        <div className="ed-state">{g.done ? <span className="won"><Ic n="laurel" size={14} />VICTORY</span> : isOverdue(g) ? <Frown g={g} /> : <span className="live"><Ic n="column" size={14} />IN PROGRESS</span>}</div>
        <label className="f">Title
          <input aria-label="Labor title" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        </label>
        <div className="f">
          <span id={idc}>Kind of labor</span>
          <div className="seg" role="radiogroup" aria-labelledby={idc}>
            {Object.entries(LABORS).map(([k, x]) => (
              <button key={k} type="button" role="radio" aria-checked={g.category === k} onClick={() => k !== g.category && goal.patch(g.id, { category: k })}>{x.name}<small>{x.plain}</small></button>
            ))}
          </div>
        </div>
        <div className="f">
          <label htmlFor={`olp-due-${g.id}`}>Due</label>
          <span className="row">
            <input id={`olp-due-${g.id}`} type="date" aria-label="Due date" value={g.due || ''} onChange={(e) => goal.patch(g.id, { due: e.target.value || null })} />
            {g.due && <button type="button" className="btn sm" onClick={() => goal.patch(g.id, { due: null })}>Clear</button>}
          </span>
        </div>
        <label className="f">Progress <b>{progress}%</b>
          <input type="range" min="0" max="100" step="5" value={progress} aria-label="Progress" onChange={(e) => setProgress(Number(e.target.value))} onPointerUp={saveProgress} onKeyUp={saveProgress} onBlur={saveProgress} />
        </label>
        <label className="f">Notes
          <textarea aria-label="Notes" rows={4} maxLength={2000} placeholder="Omens, links, what victory looks like…" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (g.notes || '') && goal.patch(g.id, { notes })} />
        </label>
        <div className="ed-a">
          <button type="button" className="btn danger" onClick={() => confirm(`Strike "${g.title}" from the tablets for good?`) && (goal.remove(g.id), onClose())}><Ic n="trash" size={16} />Delete labor</button>
          <button type="button" className="btn gold" onClick={onClose}>Close</button>
        </div>
      </aside>
    </>
  )
}

/* ---------- the oracle ---------- */
function Oracle({ m, tick, openGoal }) {
  const secs = [
    ['Frowning gods', 'bolt', 'Past their due date', m.overdue, 'The heavens are calm. Nothing is overdue.', 'frown', 'oracle'],
    ['Forgotten labors', 'moon', `Untouched for ${STALE_DAYS}+ days`, m.stalled, 'No labor is forgotten. The hearth stays warm.', 'forgot', 'coin'],
    ['Within reach', 'target', '75% or more, the end in sight', m.almost, 'Nothing is within reach yet. Keep climbing.', 'near', 'labor'],
    ['Triumphs', 'laurel', 'Won in the last 30 days', m.recent, 'No triumphs this month. Nike is waiting.', 'won', 'owl'],
  ]
  return (
    <div className="oracle-view">
      <header className="view-h"><p className="kicker">Speak, and the pythia answers</p><h2>The Oracle</h2><p className="muted">What angers the gods, what was forgotten, what is within reach, and what you have won.</p></header>
      <div className="reports">
        {secs.map(([t, icon, sub, list, none, k, fr]) => (
          <Pot key={t} title={t} kicker={sub} frieze={fr} className={`rep r-${k}`} aria-label={t}
            aside={<span className="count" aria-label={`${list.length} items`}><Ic n={icon} size={16} />{list.length}</span>}>
            {list.length ? <ul className="mini">{list.map((g) => <Mini key={g.id} g={g} tick={tick} openGoal={openGoal} note={k === 'forgot' ? `Last touched ${fmtDate(g.updated_at.slice(0, 10))}` : k === 'won' && g.done_at ? `Won ${fmtDate(g.done_at.slice(0, 10))}` : null} />)}</ul> : <p className="empty">{none}</p>}
          </Pot>
        ))}
      </div>
    </div>
  )
}

/* ---------- treasury ---------- */
function Treasury({ m, snap }) {
  const [date, setDate] = useState(today())
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const n = Number(amount)
    if (amount === '' || !Number.isFinite(n) || n < 0 || !date) return
    snap.add({ date, amount: n, note })
    setAmount(''); setNote('')
  }
  return (
    <div className="treasury">
      <header className="view-h"><p className="kicker">Where mortals leave offerings</p><h2>The Treasury of Delphi</h2><p className="muted">Every snapshot is an offering. The ledger remembers.</p></header>
      <Pot title="Make an offering" kicker="Log a snapshot" frieze="coin" className="offer">
        <form onSubmit={submit}>
          <label className="f">Date<input type="date" aria-label="Snapshot date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
          <label className="f">Net worth
            <span className="money"><span aria-hidden="true">{MISSION.symbol}</span><input type="number" step="any" min="0" inputMode="decimal" aria-label={`Net worth in ${MISSION.currency}`} placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} required /></span>
          </label>
          <label className="f">Inscription<input aria-label="Note" placeholder="Optional" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <button className="btn gold" type="submit"><Ic n="plus" size={16} />Log offering</button>
        </form>
      </Pot>
      <Pot title="The trajectory" kicker="The chart" frieze="ship" className="chartp"><div className="chart-skin"><WealthChart snaps={m.snaps} /></div></Pot>
      <section className="olp-ledger" aria-labelledby="olp-led-h">
        <Meander className="top" />
        <header><h2 id="olp-led-h">The Ledger</h2><span className="count" aria-label={`${m.snaps.length} entries`}>{m.snaps.length}</span></header>
        {m.snaps.length === 0 ? <p className="empty">The treasury stands empty. Make the first offering.</p> : (
          <div className="tw"><table>
            <thead><tr><th scope="col">Date</th><th scope="col" className="r">Net worth</th><th scope="col">Inscription</th><th scope="col"><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {[...m.snaps].reverse().map((s) => (
                <tr key={s.id}>
                  <td>{fmtDate(s.date)}</td><td className="r">{money(s.amount, false)}</td><td className="n">{s.note}</td>
                  <td className="r"><button type="button" className="icon-btn" aria-label={`Delete snapshot ${fmtDate(s.date)}`} onClick={() => confirm(`Strike the snapshot from ${fmtDate(s.date)} from the ledger?`) && snap.remove(s.id)}><Ic n="trash" size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </section>
    </div>
  )
}

/* ---------- the owl's constellation easter egg ---------- */
const OWL_STARS = [[200, 50], [150, 78], [250, 78], [128, 40], [272, 40], [172, 112], [228, 112], [200, 138], [138, 170], [262, 170], [120, 232], [280, 232], [170, 262], [230, 262], [200, 200]]
const OWL_LINES = [[3, 1, 0, 2, 4], [1, 5, 7, 6, 2], [5, 8, 10, 12, 14, 13, 11, 9, 6], [8, 14, 9], [7, 14]]
function Sky({ onDone }) {
  useEffect(() => { const t = setTimeout(onDone, 4800); return () => clearTimeout(t) }, [onDone])
  return (
    <div className="olp-sky" aria-hidden="true">
      <svg viewBox="0 0 400 300">
        {OWL_LINES.map((l, i) => <polyline key={i} pathLength="1" className="sl" style={{ '--i': i }} points={l.map((s) => OWL_STARS[s].join(',')).join(' ')} />)}
        {[[172, 100], [228, 100]].map(([x, y], i) => <circle key={`e${i}`} className="sl eye" pathLength="1" style={{ '--i': 2 + i }} cx={x} cy={y} r="17" />)}
        {OWL_STARS.map(([x, y], i) => <circle key={i} className="ss" style={{ '--i': i }} cx={x} cy={y} r="3.500" />)}
      </svg>
      <p>Strix, Athena's owl, takes her place among the stars</p>
    </div>
  )
}

/* ---------- root ---------- */
export default function Olympus({ m }) {
  const { goals, goal, snap, error, clearError, loaded } = m
  const [view, setView] = useState('summit')
  const [cat, setCat] = useState('learn')
  const [openId, setOpenId] = useState(null)
  const [fx, setFx] = useState([])
  const [sky, setSky] = useState(false)
  const opener = useRef(null)
  const taps = useRef({ n: 0, t: 0 })

  const owl = () => {
    const now = Date.now(), d = taps.current
    d.n = now - d.t > 1600 ? 1 : d.n + 1; d.t = now
    if (d.n >= 3) { d.n = 0; if (!reduced()) setSky(true) }
  }
  // Victory: a wreath descends, gold sparks rise, VICTORY · NIKE appears (<1s). Nothing renders under reduced motion.
  const celebrate = (rect) => {
    if (reduced()) return
    const id = Math.random()
    setFx((f) => [...f, { id, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }])
    setTimeout(() => setFx((f) => f.filter((x) => x.id !== id)), 1000)
  }
  const tick = (g, el) => {
    const rect = el.getBoundingClientRect()
    goal.toggle(g).then((r) => { if (r?.done && !g.done) celebrate(rect) })
  }
  const patch = (g, body, el) => {
    const rect = el?.getBoundingClientRect()
    return goal.patch(g.id, body).then((r) => { if (r?.done && !g.done && rect) celebrate(rect) })
  }
  const openGoal = (id, el) => { opener.current = el; setOpenId(id) }
  const closeGoal = () => { setOpenId(null); setTimeout(() => opener.current?.isConnected && opener.current.focus(), 0) }
  const goLabors = (k) => { setCat(k); setView('labors') }
  const open = openId != null ? goals.find((g) => g.id === openId) : null
  useEffect(() => { if (openId != null && loaded && !open) setOpenId(null) }, [openId, loaded, open])

  if (!loaded) return <div className="skin-olympus"><p className="loading">The oracle gathers the omens…</p></div>
  const common = { m, goal, tick, openGoal }
  const done = m.totals.done

  return (
    <div className="skin-olympus">
      <header className="mast">
        <Meander className="mast-m" />
        <div className="mast-in">
          <div className="brand">
            <button type="button" className="owl" onClick={owl} aria-label="Athena's owl"><Ic n="owl" size={30} /></button>
            <h1><small>{MISSION.name}</small><b>{MISSION.year}</b><span>Olympus</span></h1>
          </div>
          <nav className="tabs" aria-label="Sections">
            {VIEWS.map(([k, label, icon]) => (
              <button key={k} type="button" className="tab" aria-current={view === k ? 'page' : undefined} onClick={() => setView(k)}>
                <Ic n={icon} size={18} /><span>{label}</span>
                {k === 'oracle' && m.overdue.length > 0 && <em className="dot-count" aria-label={`${m.overdue.length} overdue`}>{m.overdue.length}</em>}
              </button>
            ))}
          </nav>
          <div className="laurels" role="status" aria-label={`${done} labors won`}><Ic n="laurel" size={20} /><b>{done}</b><span>won</span></div>
        </div>
      </header>

      {error && <div className="err" role="alert"><Ic n="bolt" size={16} /> {error} <button type="button" className="btn sm" onClick={clearError}>Dismiss</button></div>}

      <main className="stage">
        {view === 'summit' && <Summit {...common} snap={snap} goLabors={goLabors} />}
        {view === 'labors' && <Labors {...common} cat={cat} setCat={setCat} />}
        {view === 'oracle' && <Oracle {...common} />}
        {view === 'treasury' && <Treasury m={m} snap={snap} />}
        {view === 'library' && <Books m={m} labels={BOOK_LABELS} />}
      </main>

      {open && <Editor g={open} patch={patch} goal={goal} onClose={closeGoal} />}

      <div className="fx-layer" aria-hidden="true">
        {fx.map((b) => (
          <div key={b.id} className="olp-fx" style={{ left: b.x, top: b.y }}>
            <svg className="fx-wreath" width="70" height="70" viewBox="-35 -35 70 70">
              {Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * Math.PI * 2 + 0.45; return <ellipse key={i} cx={Math.cos(a) * 26} cy={Math.sin(a) * 26} rx="8" ry="3.200" transform={`rotate(${(a * 180) / Math.PI + 90} ${Math.cos(a) * 26} ${Math.sin(a) * 26})`} fill={i % 2 ? '#8fb04a' : '#d9ad2e'} />})}
            </svg>
            {[0, 1, 2, 3, 4, 5].map((i) => <i key={i} className="fx-spark" style={{ '--i': i }} />)}
            <span className="fx-text">VICTORY · NIKE</span>
          </div>
        ))}
      </div>
      {sky && <Sky onDone={() => setSky(false)} />}
    </div>
  )
}
