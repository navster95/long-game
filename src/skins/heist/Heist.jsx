import { useEffect, useRef, useState } from 'react'
import { MISSION, money, pct, date as fmtDate } from '../../mission.js'
import { today, short, STALE_DAYS } from '../../derive.js'
import { popXY } from '../../popover.js'
import WealthChart from '../../WealthChart.jsx'
import Books from '../../Books.jsx'
import { dialAngle, heat, loot, crewStatus, tumblerPos, clockLeft } from './heist.js'
import './heist.css'

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const isOverdue = (g) => !g.done && g.due && g.due < today()
const daysLate = (g) => Math.max(1, Math.round((new Date(`${today()}T00:00`) - new Date(`${g.due}T00:00`)) / 86_400_000))

// Hand-drawn 24px stroke icons.
const P = (d) => <path d={d} />
const ICONS = {
  bulb: P('M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 10.900c.4.4.5 1 .5 1.600h6c0-.6.1-1.200.5-1.600A6 6 0 0 0 12 3z'),
  wrench: P('M15 4a4.500 4.500 0 0 0-4 6L4 17l3 3 7-7a4.500 4.500 0 0 0 6-4l-3 2-2-2 2-3z'),
  joker: <><path d="M12 3l7 9-7 9-7-9z" /><path d="M12 8.500l1 2.500 2.500.5-2 1.700.6 2.600-2.100-1.400-2.100 1.400.6-2.600-2-1.700L11 11z" strokeWidth="1.400" /></>,
  flame: P('M12 2.500c1 3.500 5.500 5.500 5.500 10.500a5.500 5.500 0 0 1-11 0c0-2.500 1.200-3.800 2.500-5 0 2 .8 3 1.800 3 .2-3.200-.6-5.500 1.200-8.500z'),
  snow: P('M12 3v18M4.200 7.500l15.600 9M19.800 7.500l-15.600 9M9.500 4.500L12 6.500l2.500-2M9.500 19.500L12 17.500l2.500 2'),
  dash: P('M5 12h14'),
  siren: P('M6 18v-5a6 6 0 0 1 12 0v5zM4 21h16M12 3v2M4.500 6L6 7.500M19.500 6L18 7.500'),
  bars: P('M3 17l3-7h12l3 7zM8.500 10l1.500-4h4l1.500 4M6 17v2h12v-2'),
  check: P('M5 12.500l4.500 4.500L19 7.500'),
  plus: P('M12 5v14M5 12h14'),
  trash: P('M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5'),
  pencil: P('M4 20l1-4L16 5l3 3L8 19zM14 7l3 3'),
  close: P('M6 6l12 12M18 6L6 18'),
  eye: <><path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z" /><circle cx="12" cy="12" r="2.800" /></>,
  book: P('M5 4h13v15H7a2 2 0 0 0-2 2zM5 19V4M9 8h6M9 11.500h6'),
  file: P('M6 3h8l4 4v14H6zM14 3v4h4M9 12h6M9 15.500h6'),
  coin: <><circle cx="12" cy="12" r="8.500" /><path d="M9.500 9.500c.6-1.400 4.200-1.400 4.800.3s-4.800 1.600-4.800 3.600 4 2 4.900.6M12 6.500v1.400M12 16.100v1.400" /></>,
  vault: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="3.200" /><path d="M12 3v3M12 18v3M3 12h3M18 12h3" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
  plan: P('M4 4h16v16H4zM4 9h16M9 4v16M13 13h4M13 16h3'),
  target: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.500" /><path d="M12 1.500v5M12 17.500v5M1.500 12h5M17.500 12h5" /></>,
  scope: <><circle cx="12" cy="12" r="8" /><path d="M12 5v14M5 12h14" /></>,
  moon: P('M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z'),
}
const Ic = ({ n, size = 18, className }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[n]}</svg>
)

const CREW = {
  learn: { plain: 'Learn', code: 'The Brain', icon: 'bulb', no: '01', blurb: 'Cases the joint. Learns the blueprints.' },
  apply: { plain: 'Apply', code: 'The Muscle', icon: 'wrench', no: '02', blurb: 'Does the heavy lifting on the night.' },
  side: { plain: 'Side Quests', code: 'The Wildcard', icon: 'joker', no: '03', blurb: 'Improvises. Chaos, but profitable.' },
}
const VIEWS = [['vault', 'The Vault', 'vault'], ['plan', 'The Plan', 'plan'], ['debrief', 'The Debrief', 'eye'], ['loot', 'The Loot', 'bars'], ['books', 'The Intel', 'book']]
const BOOK_LABELS = { eyebrow: 'Intel to study', title: 'The Reading List', sub: 'Case the briefing material in order. Each file notes which job it prepares you for.', add: 'File a briefing', queue: 'Study sequence', next: 'Study now', finished: 'Burned after reading', empty: 'The folder is empty. File your first briefing above.', noneFinished: 'Nothing burned yet.' }
const KONAMI = ['ArrowUp', 'ArrowUp', 'ArrowDown', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'ArrowLeft', 'ArrowRight', 'b', 'a']

const Redact = ({ w = 6 }) => <span className="redact" aria-hidden="true" style={{ width: `${w}ch` }} />
const CatChip = ({ cat }) => <span className={`chip c-${cat}`}><Ic n={CREW[cat].icon} size={13} />{CREW[cat].plain}<small>{CREW[cat].code}</small></span>
const Blown = ({ g }) => <span className="stamp blown"><Ic n="siren" size={14} />BLOWN<small>{daysLate(g)}d over</small></span>

function Plate({ title, fig, aside, className = '', children, ...rest }) {
  return (
    <section className={`plate ${className}`} {...rest}>
      <header className="plate-h"><h2>{title}</h2>{fig && <span className="fig" aria-hidden="true">{fig}</span>}{aside}</header>
      {children}
    </section>
  )
}

/* ---------- split-flap ---------- */
// Old half flips away to reveal the new one. Counting down, so the previous digit is one higher.
function Flap({ ch, delay = 0 }) {
  const prev = String((+ch + 1) % 10)
  return (
    <span className="flap" style={{ '--dl': `${delay}ms` }} aria-hidden="true">
      <span className="fh top"><i>{ch}</i></span>
      <span className="fh bot"><i>{prev}</i></span>
      <span className="fh top flip"><i>{prev}</i></span>
      <span className="fh bot flip"><i>{ch}</i></span>
    </span>
  )
}
const FlapRow = ({ text, base = 0 }) => <span className="flaps">{[...text].map((c, i) => <Flap key={`${i}${c}`} ch={c} delay={base + i * 90} />)}</span>

function Clock({ days }) {
  const [t, setT] = useState(() => clockLeft())
  useEffect(() => { const id = setInterval(() => setT(clockLeft()), 1000); return () => clearInterval(id) }, [])
  return (
    <div className="clock">
      <div className="clock-days"><FlapRow text={String(days).padStart(4, '0')} /><span className="unit">DAYS</span></div>
      <div className="clock-hms" aria-hidden="true">
        {t.map((p, i) => <span key={i} className="hms"><FlapRow text={p} base={400 + i * 160} />{i < 2 && <b>:</b>}</span>)}
        <span className="unit">LEFT TODAY</span>
      </div>
    </div>
  )
}

/* ---------- the vault door ---------- */
function Vault({ m, onDial }) {
  const { latest, milestones, progress, pace } = m
  const [ang, setAng] = useState(0)
  const [tip, setTip] = useState(null)
  const [wob, setWob] = useState(0)
  const target = dialAngle(latest?.amount)
  const open = progress >= 1
  useEffect(() => { const t = setTimeout(() => setAng(target), 120); return () => clearTimeout(t) }, [target])
  useEffect(() => {
    if (!tip) return
    const off = () => setTip(null)
    const key = (e) => e.key === 'Escape' && off()
    const away = (e) => !e.target.closest?.('.tum') && off()
    addEventListener('scroll', off, true); addEventListener('keydown', key); addEventListener('pointerdown', away)
    return () => { removeEventListener('scroll', off, true); removeEventListener('keydown', key); removeEventListener('pointerdown', away) }
  }, [tip])

  const reached = milestones.filter((x) => x.reached).length
  const h = heat(pace)
  const summary = `Vault door. ${latest ? `${money(latest.amount, false)} secured, ${pct(progress)} of the ${money(MISSION.target)} target.` : 'Nothing secured yet.'} ${reached} of ${milestones.length} tumblers engaged. ${milestones.map((x) => `${short(x.amount)} ${x.reached ? `engaged ${fmtDate(x.date)}` : 'locked'}`).join('; ')}. Heat: ${h.label}${pace.diff != null ? `, ${short(Math.abs(pace.diff))} ${pace.diff >= 0 ? 'ahead of' : 'behind'} the required pace` : ''}. Door is ${open ? 'open' : 'locked'}.`
  const showTip = (x, i) => setTip({ ...x, i })
  const tp = tip && tumblerPos(tip.i)

  return (
    <figure className={`vault ${open ? 'open' : ''}`} aria-label={`The vault: ${latest ? `${money(latest.amount, false)} secured` : 'empty'}`}>
      <figcaption className="sr">{summary}</figcaption>
      <div className="vault-box">
        <svg viewBox="0 0 400 400" aria-hidden="true" focusable="false">
          <defs>
            <radialGradient id="hst-steel" cx="38%" cy="30%" r="80%"><stop offset="0" stopColor="var(--st-1)" /><stop offset=".55" stopColor="var(--st-2)" /><stop offset="1" stopColor="var(--st-3)" /></radialGradient>
            <radialGradient id="hst-brass" cx="35%" cy="28%" r="85%"><stop offset="0" stopColor="#f6dc8a" /><stop offset=".5" stopColor="#c9a24a" /><stop offset="1" stopColor="#6e5217" /></radialGradient>
            <radialGradient id="hst-glow" cx="50%" cy="55%" r="55%"><stop offset="0" stopColor="#ffe08a" /><stop offset=".5" stopColor="#c98a1c" /><stop offset="1" stopColor="#1a1205" /></radialGradient>
            <linearGradient id="hst-bar" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#ffe27a" /><stop offset="1" stopColor="#c78a14" /></linearGradient>
          </defs>
          {/* frame */}
          <circle cx="200" cy="200" r="198" fill="url(#hst-steel)" stroke="var(--st-edge)" strokeWidth="2" />
          <circle cx="200" cy="200" r="176" fill="none" stroke="var(--st-edge)" strokeWidth="1.500" />
          {Array.from({ length: 24 }, (_, i) => { const a = (i * 15 * Math.PI) / 180; return <circle key={i} cx={200 + 187 * Math.sin(a)} cy={200 - 187 * Math.cos(a)} r="3.200" fill="url(#hst-brass)" stroke="var(--st-edge)" strokeWidth=".6" /> })}
          {/* inside: loot lit from within */}
          <circle cx="200" cy="200" r="174" fill="url(#hst-glow)" />
          <g className="stack">
            {[[150, 292, 0], [190, 292, 0], [230, 292, 0], [170, 272, 0], [210, 272, 0], [190, 252, 0], [110, 292, 0], [270, 292, 0]].map(([x, y], i) => (
              <g key={i} transform={`translate(${x - 18} ${y})`}><path d="M5 0h26l5 17H0z" fill="url(#hst-bar)" stroke="#6e4a05" strokeWidth="1" /><path d="M9 3h18" stroke="#fff3b8" strokeWidth="1.500" opacity=".8" /></g>
            ))}
          </g>
          <g className="hinges">{[110, 290].map((y) => <rect key={y} x="3" y={y - 14} width="16" height="28" rx="3" fill="url(#hst-brass)" stroke="var(--st-edge)" />)}</g>
          {/* the door */}
          <g className="door">
            <circle cx="200" cy="200" r="172" fill="url(#hst-steel)" stroke="var(--st-edge)" strokeWidth="2" />
            <circle cx="200" cy="200" r="168" fill="none" stroke="var(--st-hi)" strokeWidth="1" opacity=".5" />
            <circle cx="200" cy="200" r="146" fill="none" stroke="var(--st-edge)" strokeWidth="6" opacity=".35" />
            <circle cx="200" cy="200" r="146" fill="none" stroke="var(--st-hi)" strokeWidth="1" strokeDasharray="1 6" opacity=".6" />
            <circle cx="200" cy="200" r="92" fill="none" stroke="var(--st-edge)" strokeWidth="4" opacity=".5" />
            {milestones.map((x, i) => (
              <g key={x.amount} transform={`rotate(${i * 45} 200 200)`} className={`tumbler ${x.reached ? 'on' : ''}`}>
                <rect x="191" y="58" width="18" height="48" rx="9" fill="var(--st-slot)" stroke="var(--st-edge)" />
                <rect className="bolt" style={{ '--i': i }} x="195" y={x.reached ? 62 : 86} width="10" height={x.reached ? 40 : 16} rx="5" fill={x.reached ? 'url(#hst-bar)' : 'var(--st-dead)'} stroke={x.reached ? '#6e4a05' : 'var(--st-edge)'} strokeWidth="1" />
              </g>
            ))}
            <circle cx="200" cy="200" r="82" fill="url(#hst-steel)" stroke="var(--st-edge)" strokeWidth="2" />
            {[0, 120, 240].map((a) => <rect key={a} x="194" y="104" width="12" height="38" rx="3" fill="url(#hst-brass)" stroke="var(--st-edge)" transform={`rotate(${a + 60} 200 200)`} />)}
            <g className="dial" style={{ transform: `rotate(${ang}deg)` }}>
              <circle cx="200" cy="200" r="66" fill="url(#hst-brass)" stroke="var(--st-edge)" strokeWidth="2" />
              <circle cx="200" cy="200" r="63" fill="none" stroke="#3a2a08" strokeWidth="9" strokeDasharray="1.600 4.700" opacity=".55" />
              {Array.from({ length: 10 }, (_, i) => <text key={i} x="200" y="153" textAnchor="middle" fontSize="11" fontWeight="800" fill="#2b1f06" transform={`rotate(${i * 36} 200 200)`}>{i * 10}</text>)}
              <circle cx="200" cy="200" r="38" fill="url(#hst-steel)" stroke="var(--st-edge)" strokeWidth="2" />
              <path d="M200 166l-5 14h10z" fill="#ffd23f" stroke="#3a2a08" strokeWidth=".8" />
              <circle cx="200" cy="200" r="9" fill="url(#hst-brass)" stroke="var(--st-edge)" />
            </g>
            <path d="M200 124l-7-12h14z" className="index" />
          </g>
        </svg>

        <div className="tums">
          {milestones.map((x, i) => {
            const p = tumblerPos(i)
            return (
              <button key={x.amount} type="button" className={`tum ${x.reached ? 'on' : 'off'} ${tip?.i === i ? 'sel' : ''}`} style={{ left: `${p.x}%`, top: `${p.y}%` }}
                aria-label={`${short(x.amount)} tumbler: ${x.reached ? `engaged ${fmtDate(x.date)}` : 'locked'}`}
                onMouseEnter={() => showTip(x, i)} onFocus={() => showTip(x, i)} onClick={() => showTip(x, i)}
                onMouseLeave={() => setTip(null)} onBlur={() => setTip(null)}>
                {short(x.amount)}
              </button>
            )
          })}
          <button type="button" className="dial-hit" aria-label="Combination dial. Press it five times for a surprise." onClick={() => { setWob((w) => w + 1); onDial() }}>
            <span key={wob} className="dial-ring" />
          </button>
          {tip && (
            <div className="tip" aria-hidden="true" style={{ left: `${tp.x}%`, top: `${tp.y}%`, ...popXY(tp.x / 100, tp.y / 100) }}>
              <b>{short(tip.amount)} tumbler</b>
              <span className={tip.reached ? 'ok' : ''}>{tip.reached ? <><Ic n="check" size={12} /> ENGAGED {fmtDate(tip.date)}</> : <><Ic n="close" size={12} /> LOCKED{latest ? `, ${short(tip.amount - latest.amount)} to go` : ''}</>}</span>
            </div>
          )}
        </div>
        <span className="door-state" aria-hidden="true">{open ? 'DOOR OPEN' : 'DOOR LOCKED'}</span>
      </div>
      <div className="readout" aria-hidden="true">
        <span className="led">{latest ? `${money(latest.amount, false)} SECURED` : 'NOTHING SECURED YET'}</span>
        <span className="led dim">{pct(progress)} OF TARGET</span>
      </div>
    </figure>
  )
}

function HeatMeter({ pace }) {
  const h = heat(pace)
  const line = pace.status === 'none' ? 'Log a snapshot to switch the heat sensors on.'
    : pace.status === 'baseline' ? 'Starting point set. The alarm clock is ticking.'
    : pace.diff >= 0 ? `${short(pace.diff)} ahead of the required pace. Nobody is looking at you.` : `${short(-pace.diff)} behind the required pace. The guards are getting curious.`
  return (
    <div className={`heat l${h.level ?? 'x'}`}>
      <div className="heat-h"><Ic n={h.glyph} size={22} /><b>HEAT: {h.label}</b></div>
      <div className="heat-bar" role="meter" aria-label="Heat" aria-valuemin={0} aria-valuemax={3} aria-valuenow={h.level ?? 0} aria-valuetext={`${h.label}. ${line}`}>
        {['COOL', 'WARM', 'HOT', 'BLAZING'].map((w, i) => <i key={w} className={h.level != null && i <= h.level ? 'lit' : ''}><span>{w}</span></i>)}
      </div>
      <p>{line}</p>
    </div>
  )
}

/* ---------- briefing ---------- */
function VaultView({ m, snap, goPlan, tick, openGoal, onDial }) {
  const { latest, countdown: cd, requiredGrowth: growth, categories, stalled } = m
  const [start, setStart] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const n = Number(start)
    if (start === '' || !(n > 0)) return
    snap.add({ date: today(), amount: n })
    setStart('')
  }
  const lt = loot(m.goals)
  return (
    <div className="vault-grid">
      <div className="hero">
        <Plate title="Main vault door" fig="FIG. 1" className="vault-plate">
          <Vault m={m} onDial={onDial} />
          {!latest && (
            <form className="slip first" onSubmit={submit}>
              <label htmlFor="hst-first">The vault is empty. Open the account: what is your net worth today?</label>
              <div className="row">
                <span className="dollar" aria-hidden="true">{MISSION.symbol}</span>
                <input id="hst-first" type="number" step="any" min="0" inputMode="decimal" placeholder="0" aria-label={`Net worth today in ${MISSION.currency}`} value={start} onChange={(e) => setStart(e.target.value)} />
                <button className="btn gold" type="submit"><Ic n="coin" size={16} />Log first snapshot</button>
              </div>
            </form>
          )}
        </Plate>
      </div>
      <div className="side">
        <Plate title="The job" fig="FIG. 2">
          <p className="job-l"><b>{fmtDate(MISSION.deadline)}</b> <span aria-hidden="true">·</span> <span className="tminus">T-minus {cd.days.toLocaleString()} days</span></p>
          <Clock days={cd.days} />
          <p className="muted">{cd.years} years and {cd.restDays} days until the vault must be full.</p>
        </Plate>
        <Plate title="Heat" fig="FIG. 3"><HeatMeter pace={m.pace} /></Plate>
        <div className="two">
          <Plate title="The ask" fig="FIG. 4">
            <p className="big">{growth != null ? <>{pct(growth)}<small>/yr</small></> : <>N/A</>}</p>
            <p className="muted">{growth != null ? 'Growth needed every year to crack the vault by the deadline.' : 'Needs a first snapshot to work out the required growth.'}</p>
          </Plate>
          <Plate title="Loot pile" fig="FIG. 5">
            <p className="big"><Ic n="bars" size={26} className="gold-i" />{lt.bars}<small> {lt.bars === 1 ? 'bar' : 'bars'}</small></p>
            <p className="muted">{lt.bars ? `${lt.crates} ${lt.crates === 1 ? 'crate' : 'crates'} and ${lt.loose} loose. One bar per finished step.` : 'Finish a step in the plan to stack the first bar.'}</p>
          </Plate>
        </div>
        <Plate title="Tumbler log" fig="FIG. 7" className="tlog">
        <ol className="tl">
          {m.milestones.map((x) => (
            <li key={x.amount} className={x.reached ? 'on' : ''}>
              <span className="tl-i"><Ic n={x.reached ? 'check' : 'close'} size={13} /></span>
              <b>{short(x.amount)}</b>
              <span>{x.reached ? `ENGAGED ${fmtDate(x.date)}` : 'LOCKED'}</span>
            </li>
          ))}
        </ol>
        </Plate>
      </div>

      <section className="crew" aria-labelledby="hst-crew-h">
        <h2 id="hst-crew-h" className="band"><span>The crew</span><i aria-hidden="true" /></h2>
        <ul className="dossiers">
          {Object.entries(CREW).map(([k, c]) => {
            const cat = categories[k], st = crewStatus(cat, stalled)
            return (
              <li key={k} className={`dossier c-${k}`}>
                <svg className="clip" width="30" height="64" viewBox="0 0 30 64" aria-hidden="true"><path d="M9 52V14a6 6 0 0 1 12 0v38a9 9 0 0 1-18 0V10a12 12 0 0 1 24 0v34" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
                <div className="d-tab" aria-hidden="true">FILE {c.no}</div>
                <div className="d-body">
                  <p className="d-code">{c.code}</p>
                  <h3><Ic n={c.icon} size={22} />{c.plain}</h3>
                  <p className="d-blurb">{c.blurb}</p>
                  <div className="gauge" role="progressbar" aria-label={`${c.code} skill gauge`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={cat.avgProgress} aria-valuetext={`${cat.avgProgress}% average progress`}>
                    <svg viewBox="0 0 120 70" aria-hidden="true">
                      <path d="M12 62A48 48 0 0 1 108 62" pathLength="100" className="g-track" />
                      <path d="M12 62A48 48 0 0 1 108 62" pathLength="100" className="g-fill" style={{ strokeDasharray: `${cat.avgProgress} 100` }} />
                      {[0, 25, 50, 75, 100].map((t) => { const a = Math.PI * (1 - t / 100); return <line key={t} className="g-tick" x1={60 + 54 * Math.cos(a)} y1={62 - 54 * Math.sin(a)} x2={60 + 62 * Math.cos(a)} y2={62 - 62 * Math.sin(a)} /> })}
                    </svg>
                    <b>{cat.avgProgress}%</b><span>SKILL</span>
                  </div>
                  <p className="d-count">{cat.done} of {cat.total} steps cleared · {cat.open} open</p>
                  <span className={`stamp status s-${st.replace(' ', '').toLowerCase()}`}>{st}</span>
                  <button type="button" className="dossier-open" onClick={() => goPlan(k)} aria-label={`Open ${c.code} case file, ${c.plain}: ${st}, ${cat.open} open steps`}>Open file <Ic n="plus" size={14} /></button>
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      <Plate title="Next moves" fig="FIG. 6" className="moves">
        {m.upNext.length === 0 ? <p className="empty">No open steps. Draft the plan in The Plan.</p> : <ul className="mini">{m.upNext.map((g) => <Mini key={g.id} g={g} tick={tick} openGoal={openGoal} />)}</ul>}
      </Plate>
    </div>
  )
}

function Mini({ g, tick, openGoal, note }) {
  const over = isOverdue(g)
  return (
    <li className={`mini-i c-${g.category} ${g.done ? 'done' : ''}`}>
      <Clicker g={g} tick={tick} />
      <button type="button" className="mini-b" onClick={(e) => openGoal(g.id, e.currentTarget)} aria-label={`Open case file for "${g.title}"`}>
        <span className="mini-t">{g.title}</span>
        <span className="mini-m"><CatChip cat={g.category} />
          {over && <Blown g={g} />}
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

/* ---------- the plan ---------- */
function PlanView({ m, cat, setCat, tick, openGoal, goal }) {
  const [filter, setFilter] = useState('active')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const c = CREW[cat]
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
      <div className="crew-tabs" role="tablist" aria-label="Crew">
        {Object.entries(CREW).map(([k, x]) => (
          <button key={k} type="button" role="tab" aria-selected={cat === k} className={`crew-tab c-${k}`} onClick={() => setCat(k)}>
            <Ic n={x.icon} size={22} />
            <span><b>{x.plain}</b><small>{x.code}</small></span>
            <em aria-label={`${m.categories[k].open} open`}>{m.categories[k].open}</em>
          </button>
        ))}
      </div>
      <section className={`sheet c-${cat}`} role="tabpanel" aria-label={`${c.plain} steps`}>
        <header className="sheet-h">
          <div><p className="kicker">SHEET {c.no} OF 03 · {c.code.toUpperCase()}</p><h2>{c.plain}: the plan</h2><p className="muted">{m.categories[cat].hint}</p></div>
          <div className="seg" role="radiogroup" aria-label="Show">
            {[['active', 'Active'], ['done', 'Done']].map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
          </div>
        </header>
        <form className="add" onSubmit={submit}>
          <input aria-label="New step title" placeholder="Draft a new step…" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
          <input type="date" aria-label="New step due date" value={due} onChange={(e) => setDue(e.target.value)} />
          <button className="btn gold" type="submit"><Ic n="plus" size={16} />Add step</button>
        </form>
        <ol className="steps">
          {shown.map((g) => <Step key={g.id} g={g} n={list.indexOf(g) + 1} tick={tick} openGoal={openGoal} />)}
        </ol>
        {!shown.length && <p className="empty">{filter === 'done' ? 'Nothing cleared on this sheet yet. The first bar is the heaviest.' : 'The sheet is blank. Draft the first step above.'}</p>}
      </section>
    </>
  )
}

function Step({ g, n, tick, openGoal }) {
  const over = isOverdue(g)
  const p = g.done ? 100 : g.progress
  return (
    <li className={`step c-${g.category} ${g.done ? 'done' : ''} ${over ? 'over' : ''}`}>
      <span className="step-no" aria-hidden="true">STEP<b>{String(n).padStart(2, '0')}</b></span>
      <Clicker g={g} tick={tick} />
      <div className="step-main">
        <h3>{g.title}</h3>
        <div className="step-meta">
          <CatChip cat={g.category} />
          {!!g.done && <span className="stamp cleared"><Ic n="check" size={13} />CLEARED</span>}
          {over && <Blown g={g} />}
          {g.due && <span className="due">Due {fmtDate(g.due)}</span>}
          {g.notes && <span className="note-p">{g.notes}</span>}
        </div>
        <div className="laser" style={{ '--p': p / 100 }} role="progressbar" aria-label={`Progress for "${g.title}"`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-valuetext={`${p}%`}>
          <span className="laser-track" />
          <i className="laser-fill" />
          {p > 0 && p < 100 && <i className="laser-spark" />}
          <b className="laser-pct">{p}%</b>
        </div>
      </div>
      <button type="button" className="btn sm" aria-label={`Edit step "${g.title}"`} onClick={(e) => openGoal(g.id, e.currentTarget)}><Ic n="pencil" size={14} />Edit</button>
    </li>
  )
}

/* ---------- case-file drawer ---------- */
function CaseFile({ g, patch, goal, onClose }) {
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
    const f = [...ref.current.querySelectorAll('button, input, textarea, [tabindex="0"]')].filter((x) => !x.disabled)
    const first = f[0], last = f.at(-1)
    if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
  const idc = `hst-cat-${g.id}`
  return (
    <>
      <div className="scrim" onClick={onClose} aria-hidden="true" />
      <aside className={`casefile c-${g.category}`} role="dialog" aria-modal="true" aria-label={`Case file: ${g.title}`} tabIndex={-1} ref={ref} onKeyDown={keys}>
        <svg className="clip" width="30" height="64" viewBox="0 0 30 64" aria-hidden="true"><path d="M9 52V14a6 6 0 0 1 12 0v38a9 9 0 0 1-18 0V10a12 12 0 0 1 24 0v34" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
        <header className="cf-h">
          <p className="kicker">CASE FILE #{String(g.id).padStart(4, '0')} <Redact w={5} /></p>
          <button type="button" className="icon-btn" aria-label="Close case file" onClick={onClose}><Ic n="close" size={18} /></button>
        </header>
        <div className="cf-state">
          {g.done ? <span className="stamp cleared"><Ic n="check" size={13} />CLEARED</span> : isOverdue(g) ? <Blown g={g} /> : <span className="stamp status s-active">IN PLAY</span>}
        </div>
        <label className="f">Step title
          <input aria-label="Step title" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        </label>
        <div className="f">
          <span id={idc}>Crew</span>
          <div className="seg" role="radiogroup" aria-labelledby={idc}>
            {Object.entries(CREW).map(([k, x]) => (
              <button key={k} type="button" role="radio" aria-checked={g.category === k} onClick={() => k !== g.category && goal.patch(g.id, { category: k })}>{x.plain}<small>{x.code}</small></button>
            ))}
          </div>
        </div>
        <div className="f">
          <label htmlFor={`hst-due-${g.id}`}>Deadline</label>
          <span className="row">
            <input id={`hst-due-${g.id}`} type="date" aria-label="Due date" value={g.due || ''} onChange={(e) => goal.patch(g.id, { due: e.target.value || null })} />
            {g.due && <button type="button" className="btn sm" onClick={() => goal.patch(g.id, { due: null })}>Clear</button>}
          </span>
        </div>
        <label className="f">Progress <b className="mono">{progress}%</b>
          <input type="range" min="0" max="100" step="5" value={progress} aria-label="Progress" onChange={(e) => setProgress(Number(e.target.value))} onPointerUp={saveProgress} onKeyUp={saveProgress} onBlur={saveProgress} />
        </label>
        <label className="f">Notes
          <textarea aria-label="Notes" rows={4} maxLength={2000} placeholder="Intel, links, what done looks like…" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (g.notes || '') && goal.patch(g.id, { notes })} />
        </label>
        <div className="cf-a">
          <button type="button" className="btn danger" onClick={() => confirm(`Burn the file for "${g.title}" for good?`) && (goal.remove(g.id), onClose())}><Ic n="trash" size={16} />Delete step</button>
          <button type="button" className="btn gold" onClick={onClose}>Close file</button>
        </div>
      </aside>
    </>
  )
}

/* ---------- the debrief ---------- */
function Debrief({ m, tick, openGoal }) {
  const secs = [
    ['Blown', 'siren', 'Past their deadline', m.overdue, 'Nothing blown. The crew is clean.', 'blown', [7, 11, 5]],
    ['Gone dark', 'moon', `No movement for ${STALE_DAYS}+ days`, m.stalled, 'Nobody has gone dark. Everyone is checking in.', 'dark', [9, 4, 12]],
    ['Almost in', 'target', '75% or more. One push from the finish', m.almost, 'Nobody is close to the finish yet.', 'almost', [6, 13, 8]],
    ['Clean getaways', 'bars', 'Cleared in the last 30 days', m.recent, 'No clean getaways in the last 30 days. Yet.', 'clean', [10, 5, 9]],
  ]
  return (
    <div className="debrief">
      <header className="dossier-top">
        <div><p className="kicker">EYES ONLY · FILE {MISSION.year}-D</p><h2 className="stencil">The Debrief</h2><p className="muted">Surveillance report: what blew up, who went quiet, and what you got away with.</p></div>
        <span className="stamp top-secret" aria-hidden="true">CLASSIFIED</span>
      </header>
      <div className="reports">
        {secs.map(([t, icon, sub, list, none, k, rw], i) => (
          <section key={t} className={`report r-${k}`} aria-label={t}>
            <div className="meta" aria-hidden="true">EXHIBIT {String.fromCharCode(65 + i)} <Redact w={rw[0]} /> SUBJECT <Redact w={rw[1]} /></div>
            <h3><Ic n={icon} size={22} />{t}<span className="count" aria-label={`${list.length} items`}>{list.length}</span></h3>
            <p className="sub">{sub}</p>
            {list.length ? <ul className="mini">{list.map((g) => <Mini key={g.id} g={g} tick={tick} openGoal={openGoal} note={k === 'dark' ? `Last touched ${fmtDate(g.updated_at.slice(0, 10))}` : k === 'clean' && g.done_at ? `Cleared ${fmtDate(g.done_at.slice(0, 10))}` : null} />)}</ul> : <p className="empty">{none}</p>}
            <div className="redact-lines" aria-hidden="true"><Redact w={rw[2] + 14} /><Redact w={rw[0] + 3} /></div>
          </section>
        ))}
      </div>
    </div>
  )
}

/* ---------- the loot ---------- */
function Loot({ m, snap }) {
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
    <div className="loot">
      <section className="slip" aria-label="Deposit slip">
        <header><b>Deposit slip</b><span className="mono" aria-hidden="true">No. {String(m.snaps.length + 1).padStart(4, '0')}</span></header>
        <form onSubmit={submit}>
          <label className="f">Date<input type="date" aria-label="Snapshot date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
          <label className="f">Net worth
            <span className="money"><span aria-hidden="true">{MISSION.symbol}</span><input type="number" step="any" min="0" inputMode="decimal" aria-label={`Net worth in ${MISSION.currency}`} placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} required /></span>
          </label>
          <label className="f">Memo<input aria-label="Note" placeholder="Optional" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <button className="btn gold" type="submit"><Ic n="plus" size={16} />Log deposit</button>
        </form>
        <p className="micr" aria-hidden="true">A000041A {MISSION.year}C 0001C</p>
      </section>
      <Plate title="Trajectory" fig="FIG. 8" className="chartp"><div className="chart-skin"><WealthChart snaps={m.snaps} /></div></Plate>
      <Plate title="The ledger" fig="FIG. 9" className="ledger" aside={<span className="count" aria-label={`${m.snaps.length} entries`}>{m.snaps.length}</span>}>
        {m.snaps.length === 0 ? <p className="empty">The vault is empty. Make the first deposit.</p> : (
          <div className="tw"><table>
            <thead><tr><th scope="col">Date</th><th scope="col" className="r">Net worth</th><th scope="col">Memo</th><th scope="col"><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {[...m.snaps].reverse().map((s) => (
                <tr key={s.id}>
                  <td>{fmtDate(s.date)}</td><td className="r mono">{money(s.amount, false)}</td><td className="n">{s.note}</td>
                  <td className="r"><button type="button" className="icon-btn" aria-label={`Delete snapshot ${fmtDate(s.date)}`} onClick={() => confirm(`Shred the snapshot from ${fmtDate(s.date)}?`) && snap.remove(s.id)}><Ic n="trash" size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </Plate>
    </div>
  )
}

/* ---------- root ---------- */
export default function Heist({ m }) {
  const { goals, goal, snap, error, clearError, loaded } = m
  const [view, setView] = useState('vault')
  const [cat, setCat] = useState('learn')
  const [openId, setOpenId] = useState(null)
  const [fx, setFx] = useState([])
  const [sweep, setSweep] = useState(false)
  const [bump, setBump] = useState(0)
  const opener = useRef(null)
  const dials = useRef({ n: 0, t: 0 })
  const lt = loot(goals)

  const laser = () => { if (reduced()) return; setSweep(true); setTimeout(() => setSweep(false), 2400) }
  const onDial = () => {
    const now = Date.now(), d = dials.current
    d.n = now - d.t > 1500 ? 1 : d.n + 1; d.t = now
    if (d.n >= 5) { d.n = 0; laser() }
  }
  useEffect(() => {
    let i = 0
    const key = (e) => {
      if (e.target.closest?.('input, textarea, select')) return
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key
      i = k === KONAMI[i] ? i + 1 : k === KONAMI[0] ? 1 : 0
      if (i === KONAMI.length) { i = 0; laser() }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])

  // Completing a step: CLICK, three gold bars drop onto the pile, APPROVED stamp slams down (<1s). Nothing is rendered under reduced motion.
  const celebrate = (rect) => {
    if (reduced()) return
    const id = Math.random()
    setBump((b) => b + 1)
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
  const goPlan = (k) => { setCat(k); setView('plan') }
  const open = openId != null ? goals.find((g) => g.id === openId) : null
  useEffect(() => { if (openId != null && loaded && !open) setOpenId(null) }, [openId, loaded, open])

  if (!loaded) return <div className="skin-heist"><p className="loading">Casing the joint…</p></div>
  const common = { m, goal, tick, openGoal }

  return (
    <div className="skin-heist">
      <header className="mast">
        <div className="brand">
          <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true"><circle cx="23" cy="23" r="20" fill="none" stroke="currentColor" strokeWidth="3" /><circle cx="23" cy="23" r="12" fill="none" stroke="currentColor" strokeWidth="2" strokeDasharray="2 3.500" /><path d="M23 23V9" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
          <h1><span>Operation</span><b className="stencil">{MISSION.year}</b></h1>
        </div>
        <nav className="tabs" aria-label="Sections">
          {VIEWS.map(([k, label, icon]) => (
            <button key={k} type="button" className="tab" aria-current={view === k ? 'page' : undefined} onClick={() => setView(k)}>
              <Ic n={icon} size={18} /><span>{label}</span>
              {k === 'debrief' && m.overdue.length > 0 && <em className="dot-count" aria-label={`${m.overdue.length} blown`}>{m.overdue.length}</em>}
            </button>
          ))}
        </nav>
        <div className="pile" role="status" aria-label={`Loot: ${lt.bars} gold bars`}>
          <span key={bump} className="pile-i"><Ic n="bars" size={20} /></span><b>{lt.bars}</b><span className="pile-l">{lt.bars === 1 ? 'BAR' : 'BARS'}</span>
        </div>
      </header>

      {error && <div className="err" role="alert"><Ic n="siren" size={16} /> {error} <button type="button" className="btn sm" onClick={clearError}>Dismiss</button></div>}

      <main className="stage">
        {view === 'vault' && <VaultView {...common} snap={snap} goPlan={goPlan} onDial={onDial} />}
        {view === 'plan' && <PlanView {...common} cat={cat} setCat={setCat} />}
        {view === 'debrief' && <Debrief {...common} />}
        {view === 'loot' && <Loot m={m} snap={snap} />}
        {view === 'books' && <Books m={m} labels={BOOK_LABELS} />}
      </main>

      {open && <CaseFile g={open} patch={patch} goal={goal} onClose={closeGoal} />}

      <div className="fx-layer" aria-hidden="true">
        {fx.map((b) => (
          <div key={b.id} className="hst-fx" style={{ '--x': `${b.x}px`, top: b.y }}>
            <span className="fx-click">CLICK</span>
            {[0, 1, 2].map((i) => <svg key={i} className="fx-bar" style={{ '--i': i }} width="34" height="16" viewBox="0 0 40 18"><path d="M6 0h28l6 18H0z" fill="#f3c23a" stroke="#6e4a05" strokeWidth="1.500" /><path d="M10 4h20" stroke="#fff3b8" strokeWidth="2" /></svg>)}
            <span className="fx-stamp">APPROVED</span>
          </div>
        ))}
      </div>
      {sweep && <div className="hst-sweep" aria-hidden="true"><i /><span>MOTION DETECTED</span></div>}
    </div>
  )
}
