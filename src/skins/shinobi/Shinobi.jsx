import { useEffect, useRef, useState } from 'react'
import { MISSION, money, pct } from '../../mission.js'
import { today, daysSince, short, CATEGORIES } from '../../derive.js'
import { popXY } from '../../popover.js'
import WealthChart from '../../WealthChart.jsx'
import { RANKS, roofX, roofY, heroPos, rankNow, resolve, grade, daysLate, fmtDate, ZONES } from './shinobi.js'
import Books from '../../Books.jsx'
import './shinobi.css'

const useReduced = () => {
  const [r, setR] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion: reduce)'), f = () => setR(q.matches)
    q.addEventListener('change', f)
    return () => q.removeEventListener('change', f)
  }, [])
  return r
}
const isLate = (g) => !g.done && g.due && g.due < today()
const num = (n) => n.toLocaleString()

/* ---------- hand-drawn icons (24px) ---------- */
const ICONS = {
  village: 'M3 20h18M5 20V11l7-6 7 6v9M9 20v-5h6v5M12 5V3',
  learn: 'M6 4h11a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2zM8 9h8M8 13h8M8 17h5',
  apply: 'M12 3l7 3v6c0 4-3 7-7 9-4-2-7-5-7-9V6zM9 12l2 2 4-4',
  side: 'M12 3v3M9 6h6l2 3v6l-2 3H9l-2-3V9zM10 21h4M12 9v6',
  board: 'M4 5h16v11H4zM8 20l1-4M16 20l-1-4M8 9h8M8 12h5',
  scroll: 'M8 4h10v12M8 4a2 2 0 0 0-2 2v10h12M6 16a2 2 0 0 0 2 4h8a2 2 0 0 0 2-4M10 8h5M10 11h5',
  coin: 'M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM9.500 9.500c.6-1.400 4.200-1.400 4.800.3s-4.800 1.600-4.800 3.600 4 2 4.900.6M12 6.500v1.400M12 16.100v1.400',
  check: 'M5 12.500l4.500 4.500L19 7',
  plus: 'M12 5v14M5 12h14',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5',
  pencil: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  close: 'M6 6l12 12M18 6L6 18',
  fail: 'M12 3l9 17H3zM12 10v4M12 17v.5',
  cold: 'M12 3v18M4.500 7.500l15 9M19.500 7.500l-15 9',
  near: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  trophy: 'M8 4h8v6a4 4 0 0 1-8 0zM8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 14v4M8 20h8',
  star: 'M12 3l2.600 5.600 6.100.7-4.500 4.200 1.200 6L12 16.500 6.600 19.500l1.200-6L3.300 9.300l6.100-.7z',
}
const Ic = ({ n, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={ICONS[n]} /></svg>
)
const ZONE_ICON = { learn: 'learn', apply: 'apply', side: 'side' }

const Shuriken = ({ size = 18, className }) => (
  <svg className={className} width={size} height={size} viewBox="-12 -12 24 24" aria-hidden="true">
    <path fill="currentColor" fillRule="evenodd" d="M0-11L2.600-2.600 11 0 2.600 2.600 0 11-2.600 2.600-11 0-2.600-2.600zM0-1.800a1.800 1.800 0 1 0 .01 0z" />
  </svg>
)
const Divider = () => (
  <div className="shi-divider" aria-hidden="true"><i /><Shuriken size={16} /><i /></div>
)
const Crest = ({ size = 44 }) => (
  <svg className="shi-crest" width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
    <circle cx="24" cy="24" r="21" className="c-ring" />
    <path className="c-moon" d="M30 9a15 15 0 1 0 0 30 11 11 0 0 1 0-30z" />
    <path className="c-roof" d="M9 33q9-2 15-14 6 12 15 14z" />
    <circle cx="24" cy="30" r="2.400" className="c-dot" />
  </svg>
)
// An original ninja in mid-leap: wrapped hood with an eye slit, trailing scarf, forward kunai.
const NinjaShape = () => (
  <>
    <path className="n-scarf" d="M17 9C11 6 6 8 2 5c1 5 4 9 9 10 3 .6 5 0 6-1z" />
    <path className="n-body" d="M17 13l11-2 1 5-3 9-9 .5z" />
    <circle className="n-body" cx="23" cy="7.500" r="5.600" />
    <rect className="n-eye" x="21" y="6.200" width="7.600" height="2.400" rx="1.200" />
    <path className="n-limb" d="M27 15l9-4M18 15l-9 5M24 25l8 4-2 7M19 25l-9 5-6-2" />
    <path className="n-blade" d="M35 8l5 1.500-4.500 3z" />
  </>
)
const Ninja = ({ size = 40 }) => (
  <svg className="shi-ninja" width={size} height={size} viewBox="0 0 40 40" aria-hidden="true"><NinjaShape /></svg>
)

/* ---------- the hero panorama ---------- */
function Panorama({ m, reduced }) {
  const [hov, setHov] = useState(null)
  const [pin, setPin] = useState(null)
  const root = useRef(null)
  const open = hov ?? pin
  useEffect(() => {
    if (pin == null) return
    const key = (e) => e.key === 'Escape' && setPin(null)
    const away = (e) => !root.current?.contains(e.target) && setPin(null)
    addEventListener('keydown', key); addEventListener('pointerdown', away)
    return () => { removeEventListener('keydown', key); removeEventListener('pointerdown', away) }
  }, [pin])

  const amount = m.latest?.amount > 0 ? m.latest.amount : 0
  const hero = heroPos(amount)
  const { held, next, index } = rankNow(m.milestones)
  const carved = m.progress >= 1
  const spots = [{ x: 22, y: 350 }, ...RANKS.map((_, i) => ({ x: roofX(i), y: roofY(i) - 18 }))]
  const trail = spots.map((p, i) => { const q = spots[i + 1]; return q ? `M${p.x} ${p.y}Q${(p.x + q.x) / 2} ${Math.min(p.y, q.y) - 38} ${q.x} ${q.y}` : '' }).join('')
  const houses = Array.from({ length: 21 }, (_, i) => ({ x: 6 + i * 37, h: 12 + ((i * 7) % 4) * 6, lit: i % 3 !== 1 }))
  const summary = `Village panorama at sunset. ${amount ? `You stand at ${money(amount, false)}, ${held ? `holding the rank ${held.name}` : 'still at the village gate'}.` : 'You have not logged a net worth yet, so you wait at the village gate.'} ${index} of 8 rank lanterns are lit.${next ? ` Next rooftop: ${next.name} at ${money(next.amount)}.` : ' Every rooftop is conquered.'} ${carved ? 'The beacon on the cliff top is lit, and the village banner flies beside it.' : `The beacon on the cliff top is still dark; it is lit at ${short(MISSION.target)}.`}`
  const tip = open != null ? m.milestones[open] : null
  const tipFx = open != null ? roofX(open) / 1000 : 0, tipFy = open != null ? (roofY(open) - 38) / 400 : 0

  return (
    <section className="shi-pano" aria-label="Hidden Village panorama" ref={root}>
      <p className="sr">{summary}</p>
      <div className="shi-sky">
        <svg viewBox="0 0 1000 400" aria-hidden="true" focusable="false">
          {[[90, 40], [210, 70], [330, 30], [520, 55], [640, 25], [760, 48], [440, 90]].map(([x, y]) => <circle key={x} className="shi-star" cx={x} cy={y} r="1.600" />)}
          <circle className="shi-sun-glow" cx="360" cy="215" r="150" />
          <circle className="shi-sun" cx="360" cy="215" r="64" />
          <path className="shi-hill-far" d="M0 250Q120 190 260 235T520 215T800 240V400H0z" />
          <path className="shi-hill-near" d="M0 300Q160 250 330 290T640 275T900 300V400H0z" />
          {houses.map((h) => (
            <g key={h.x}>
              <path className="shi-house" d={`M${h.x} 372v-${h.h}l13-9 13 9v${h.h}z`} />
              {h.lit && <rect className="shi-win" x={h.x + 10} y={372 - h.h + 6} width="6" height="5" />}
            </g>
          ))}
          <path className="shi-cliff" d="M772 400V196Q782 128 836 100L896 70Q958 56 1000 76V400z" />
          <path className="shi-strata" d="M776 250q40-14 90-6t134-12M776 310q50 10 110 0t114 8M790 170q36-10 74-4M900 100q36-14 86-8" />
          <path className="shi-pine" d="M806 128l10-26 10 26-6 0 8 18H794l8-18zM958 82l9-24 9 24-5 0 8 16h-24l7-16z" />
          <g transform="translate(890 88) scale(.8)">
            {carved ? (
              <g className="shi-beacon">
                <path className="shi-tower" d="M-13 0L-9-40h18L13 0z" />
                <path className="shi-tower" d="M-16-40h32l-4-8h-24z" />
                <circle className="shi-beacon-halo" cx="0" cy="-60" r="34" />
                <path className="shi-flame" d="M0-50C-12-58-8-68-2-74-2-68 8-66 8-58 8-54 4-50 0-50z" />
                <path className="shi-flame-core" d="M0-52C-5-56-3-61 0-64 1-60 5-59 4-56 3-54 2-52 0-52z" />
              </g>
            ) : (
              <g className="shi-beacon-sketch">
                <path d="M-13 0L-9-40h18L13 0zM-16-40h32l-4-8h-24z" />
                <path d="M0-50C-12-58-8-68-2-74-2-68 8-66 8-58 8-54 4-50 0-50z" />
              </g>
            )}
          </g>
          <g transform="translate(956 70)">
            <path className="shi-pole" d="M0 0V-52" />
            <g className="shi-banner">
              <path className="shi-cloth" d="M0-50h30v34l-15-8-15 8z" transform="translate(1 0)" />
              <path className="shi-cloth-moon" d="M19-44a8 8 0 1 0 0 16 6 6 0 0 1 0-16z" />
              <path className="shi-cloth-roof" d="M7-26q7-1 10-8 3 7 10 8z" />
            </g>
          </g>
          <path className="shi-trail" d={trail} />
          {RANKS.map((r, i) => {
            const x = roofX(i), y = roofY(i), lit = m.milestones[i]?.reached
            return (
              <g key={r.name} transform={`translate(${x} ${y})`}>
                <rect className="shi-wall" x="-28" y="0" width="56" height={420 - y} />
                <path className="shi-plank" d={`M-28 44h56M-28 88h56M-28 132h56M-28 176h56M-28 220h56M-28 264h56M-28 308h56M0 0v${420 - y}`} />
                <rect className="shi-win" x="-16" y="16" width="10" height="16" rx="1" /><rect className="shi-win" x="6" y="16" width="10" height="16" rx="1" />
                {i % 2 === 0 && <><rect className="shi-wall" x="-10" y="-28" width="20" height="30" /><path className="shi-roof" d="M-17-26q10-2 17-14 7 12 17 14z" /></>}
                <path className="shi-roof" d="M-42 0Q-20-2 0-22 20-2 42 0z" />
                <path className="shi-eave" d="M-42 0Q-36 4-30 0M42 0Q36 4 30 0" />
                {lit && <circle className="shi-glow-halo" cx="0" cy="-38" r="26" />}
                <path className="shi-cord" d="M0-22V-29" />
                <g className={lit ? 'shi-lantern lit' : 'shi-lantern'}>
                  <ellipse cx="0" cy="-38" rx="8" ry="9.500" />
                  <path d="M-5-47h10M-5-29h10" />
                </g>
              </g>
            )
          })}
          <g transform={`translate(${hero.x} ${hero.y}) scale(1.7) translate(-20 -30)`}>
            <g className="shi-ninja shi-bob"><NinjaShape /></g>
          </g>
        </svg>
        <div className="shi-ambient" aria-hidden="true">
          {Array.from({ length: 7 }, (_, i) => <span key={i} className="shi-leaf" style={{ '--i': i }} />)}
          {Array.from({ length: 9 }, (_, i) => <span key={i} className="shi-fly" style={{ '--i': i, left: `${6 + i * 10.500}%`, top: `${40 + ((i * 37) % 45)}%` }} />)}
        </div>
        <div className="shi-lanterns">
          {RANKS.map((r, i) => {
            const ms = m.milestones[i]
            return (
              <button key={r.name} type="button" className={`shi-lbtn${open === i ? ' open' : ''}`} aria-pressed={pin === i}
                style={{ left: `${roofX(i) / 10}%`, top: `${(roofY(i) - 38) / 4}%` }}
                aria-label={`${r.name}, ${money(r.amount)}: ${ms?.reached ? `reached ${fmtDate(ms.date)}` : 'not yet reached'}`}
                onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} onFocus={() => setHov(i)} onBlur={() => setHov(null)}
                onClick={() => setPin((p) => (p === i ? null : i))} />
            )
          })}
          {tip && (
            <div className="shi-pop" aria-hidden="true" style={{ left: `${tipFx * 100}%`, top: `${tipFy * 100}%`, ...popXY(tipFx, tipFy) }}>
              <b>{RANKS[open].name}</b>
              <span>{money(RANKS[open].amount)}</span>
              <em>{tip.reached ? `✦ Lantern lit · ${fmtDate(tip.date)}` : '○ Not yet leapt to'}</em>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}

/* ---------- dashboard ---------- */
function FirstSnap({ m }) {
  const [amount, setAmount] = useState(''), [date, setDate] = useState(today()), [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (!amount.trim() || !Number.isFinite(+amount)) return
    setBusy(true); await m.snap.add({ date, amount: +amount, note: 'Starting point' }); setBusy(false)
  }
  return (
    <form className="shi-card shi-first" onSubmit={submit}>
      <h2>Nobody believed in you. Prove them wrong.</h2>
      <p>Enter your starting net worth and take the first leap.</p>
      <div className="shi-row">
        <label>Starting net worth<input type="number" step="any" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="25000" /></label>
        <label>As of<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <button className="shi-btn primary" disabled={busy}><Ic n="star" /> Begin the climb</button>
      </div>
    </form>
  )
}

function Dashboard({ m, go, open, reduced }) {
  const empty = !m.latest
  const rz = resolve(m.pace)
  const { held, next } = rankNow(m.milestones)
  const { days, years, restDays } = m.countdown
  const p100 = Math.round(m.progress * 1000) / 10
  return (
    <>
      <Panorama m={m} reduced={reduced} />
      <div className="shi-ladder" aria-label="Rank ladder">
        <ol>
          {RANKS.map((r, i) => {
            const ms = m.milestones[i]
            return (
              <li key={r.name} className={ms.reached ? 'lit' : ''}>
                <span aria-hidden="true">{ms.reached ? '✦' : '○'}</span>
                <b>{r.name}</b>
                <small>{short(r.amount)} · {ms.reached ? `lit ${fmtDate(ms.date)}` : 'not yet'}</small>
              </li>
            )
          })}
        </ol>
      </div>
      {empty ? <FirstSnap m={m} /> : (
        <div className="shi-grid3">
          <div className="shi-card">
            <h2>Net worth</h2>
            <div className="shi-big">{money(m.latest.amount, false)}</div>
            <div className="shi-meter big" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p100} aria-label={`Net worth is ${p100}% of ${money(MISSION.target)}`}><i style={{ width: `${Math.max(m.progress * 100, 0.8)}%` }} /></div>
            <p>{p100}% of {money(MISSION.target)}</p>
            <p><b>{held ? held.name : 'Village gate'}</b>{next ? <> · next: {next.name} at {money(next.amount)}</> : ' · every rooftop conquered'}</p>
          </div>
          <div className="shi-card">
            <h2>Resolve</h2>
            <div className={`shi-resolve ${rz.word.toLowerCase()}`}><span aria-hidden="true">{rz.glyph}</span> {rz.word}</div>
            <p>{rz.line}</p>
            {m.pace.diff != null && <p>{money(Math.abs(m.pace.diff))} {m.pace.diff >= 0 ? 'ahead of' : 'behind'} the steady pace.</p>}
            <p>Required growth: <b>{m.requiredGrowth == null ? 'n/a' : `${pct(m.requiredGrowth)} a year`}</b></p>
          </div>
          <Final days={days} years={years} restDays={restDays} />
        </div>
      )}
      {empty && <Final days={days} years={years} restDays={restDays} wide />}
      <Divider />
      <div className="shi-grid3">
        {Object.values(m.categories).map((c) => (
          <button key={c.key} type="button" className="shi-card shi-zone" onClick={() => go(c.key)}>
            <span className="shi-zname"><Ic n={ZONE_ICON[c.key]} /> {ZONES[c.key].name}</span>
            <small>{c.label} · {c.hint}</small>
            <span className="shi-meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.avgProgress} aria-label={`${ZONES[c.key].name} average focus ${c.avgProgress}%`}><i style={{ width: `${c.avgProgress}%` }} /></span>
            <small>{c.open} open · {c.done} done · {c.avgProgress}% focus</small>
          </button>
        ))}
      </div>
      <section className="shi-card">
        <h2>Next on the board</h2>
        {m.upNext.length === 0 ? <p>No open missions. Add one in any training ground.</p> : (
          <ul className="shi-list">
            {m.upNext.map((g) => (
              <li key={g.id}>
                <Chip cat={g.category} />
                <button type="button" className="shi-link" onClick={() => open(g)}>{g.title}</button>
                <span className="shi-dim">{isLate(g) ? '✗ MISSION FAILED' : g.due ? `due ${fmtDate(g.due)}` : 'no deadline'} · {g.progress}% focus</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}

function Final({ days, years, restDays, wide }) {
  return (
    <div className={`shi-scroll${wide ? ' wide' : ''}`}>
      <div className="shi-scroll-body">
        <h2>Countdown</h2>
        <p className="shi-exam">The Final Exam · {fmtDate(MISSION.deadline)} · {num(days)} days</p>
        <p>{years} years and {restDays} days to reach {money(MISSION.target)}.</p>
      </div>
    </div>
  )
}

const Chip = ({ cat }) => (
  <span className="shi-chip" style={{ '--cat': `var(--c-${cat})` }}><i aria-hidden="true" />{CATEGORIES[cat].label} · {ZONES[cat].name}</span>
)

/* ---------- training grounds ---------- */
function Editor({ g, m, onClose, onMove }) {
  const [title, setTitle] = useState(g.title), [notes, setNotes] = useState(g.notes || ''), [prog, setProg] = useState(g.progress)
  const cats = Object.keys(CATEGORIES)
  const saveTitle = () => { const t = title.trim(); if (t && t !== g.title) m.goal.patch(g.id, { title: t }); else setTitle(g.title) }
  const saveProg = () => { if (prog !== g.progress) m.goal.patch(g.id, { progress: prog }) }
  const move = async (c) => { if (c !== g.category && (await m.goal.patch(g.id, { category: c }))) onMove(c) }
  const del = async () => { if (confirm(`Delete "${g.title}"? This cannot be undone.`)) { await m.goal.remove(g.id); onClose(false) } }
  return (
    <div className="shi-editor" role="group" aria-label={`Edit mission: ${g.title}`}>
      <label className="wide">Mission title<input value={title} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
      <fieldset className="shi-radios">
        <legend>Training ground</legend>
        {cats.map((c) => (
          <label key={c} className="shi-radio" style={{ '--cat': `var(--c-${c})` }}>
            <input type="radio" name={`cat-${g.id}`} checked={g.category === c} onChange={() => move(c)} />
            <span><i aria-hidden="true" />{CATEGORIES[c].label} · {ZONES[c].name}</span>
          </label>
        ))}
      </fieldset>
      <label>Focus: {prog}%
        <input type="range" min="0" max="100" value={prog} onChange={(e) => setProg(+e.target.value)} onPointerUp={saveProg} onKeyUp={saveProg} onBlur={saveProg} />
      </label>
      <label>Due date<input type="date" value={g.due || ''} onChange={(e) => m.goal.patch(g.id, { due: e.target.value || null })} /></label>
      <label className="wide">Notes<textarea rows="3" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (g.notes || '') && m.goal.patch(g.id, { notes })} /></label>
      <div className="shi-row wide">
        <button type="button" className="shi-btn danger" onClick={del}><Ic n="trash" /> Delete mission</button>
        <button type="button" className="shi-btn" onClick={() => onClose(true)}><Ic n="close" /> Close editor</button>
      </div>
    </div>
  )
}

function GoalCard({ g, m, editing, setEditing, complete, onMove, closeEditor }) {
  const late = isLate(g)
  const p = g.done ? 100 : g.progress
  const gr = grade(g)
  return (
    <li className={`shi-goal${g.done ? ' is-done' : ''}${late ? ' is-late' : ''}`}>
      <div className="shi-goal-main">
        <button type="button" className="shi-tick" aria-pressed={!!g.done} aria-label={`${g.done ? 'Reopen' : 'Complete'} mission: ${g.title}`} onClick={() => (g.done ? m.goal.toggle(g) : complete(g))}>
          {g.done ? <Ic n="check" size={20} /> : null}
        </button>
        <span className="shi-grade" role="img" aria-label={`Mission grade ${gr}`}><small>GRADE</small><b>{gr}</b></span>
        <div className="shi-goal-body">
          <button type="button" className="shi-goal-title" data-edit={g.id} aria-expanded={editing} onClick={() => (editing ? closeEditor(true) : setEditing(g.id))}>{g.title}</button>
          <div className="shi-meta">
            <Chip cat={g.category} />
            {g.done ? <span className="shi-badge good"><Ic n="check" size={14} /> COMPLETE</span> : late ? <span className="shi-badge bad"><Ic n="fail" size={14} /> MISSION FAILED · {daysLate(g.due)}d late</span> : null}
            {g.due && !late && <span className="shi-dim">due {fmtDate(g.due)}</span>}
            {g.due && late && <span className="shi-dim">was due {fmtDate(g.due)}</span>}
          </div>
          <div className="shi-focus">
            <span className="shi-meter" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-label={`Focus ${p}% on ${g.title}`}><i style={{ width: `${p}%` }} /></span>
            <span className="shi-dim">{p}% focus</span>
          </div>
        </div>
        <button type="button" className="shi-icon" aria-label={`Edit mission: ${g.title}`} aria-expanded={editing} onClick={() => (editing ? closeEditor(true) : setEditing(g.id))}><Ic n="pencil" /></button>
      </div>
      {editing && <Editor g={g} m={m} onClose={closeEditor} onMove={onMove} />}
    </li>
  )
}

function Ground({ cat, m, editingId, setEditing, complete, onMove, closeEditor }) {
  const [filter, setFilter] = useState('active')
  const [title, setTitle] = useState(''), [due, setDue] = useState('')
  const c = m.categories[cat]
  const list = m.goals.filter((g) => g.category === cat && (g.id === editingId || filter === 'all' || (filter === 'done') === !!g.done))
  const add = async (e) => {
    e.preventDefault()
    const t = title.trim(); if (!t) return
    const r = await m.goal.add({ title: t, category: cat, ...(due ? { due } : {}) })
    if (r) { setTitle(''); setDue('') }
  }
  return (
    <section>
      <header className="shi-ghead">
        <h2><Ic n={ZONE_ICON[cat]} size={26} /> {ZONES[cat].name} <small>{c.label}</small></h2>
        <p>{c.hint}. {c.open} open · {c.done} done · {c.avgProgress}% average focus.</p>
      </header>
      <form className="shi-card shi-add" onSubmit={add}>
        <label>New mission<input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={cat === 'learn' ? 'A skill to study' : cat === 'apply' ? 'Something to put into practice' : 'A detour worth taking'} /></label>
        <label>Due date (optional)<input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
        <button className="shi-btn primary"><Ic n="plus" /> Accept mission</button>
      </form>
      <div className="shi-radios filter" role="radiogroup" aria-label="Show missions">
        {[['active', 'Active'], ['done', 'Done'], ['all', 'All']].map(([k, l]) => (
          <label key={k} className="shi-radio"><input type="radio" name="shi-filter" checked={filter === k} onChange={() => setFilter(k)} /><span>{l}</span></label>
        ))}
      </div>
      {list.length === 0 ? <p className="shi-empty">{filter === 'done' ? 'No completed missions here yet.' : 'The training ground is quiet. Accept a mission above.'}</p> : (
        <ul className="shi-goals">
          {list.map((g) => <GoalCard key={g.id} g={g} m={m} editing={editingId === g.id} setEditing={setEditing} complete={complete} onMove={onMove} closeEditor={closeEditor} />)}
        </ul>
      )}
    </section>
  )
}

/* ---------- the mission board ---------- */
function Board({ m, open }) {
  const secs = [
    { k: 'fail', icon: 'fail', title: 'Failed', list: m.overdue, note: (g) => `✗ MISSION FAILED · ${daysLate(g.due)} days late` },
    { k: 'cold', icon: 'cold', title: 'Gone cold', list: m.stalled, note: (g) => `${Math.floor(daysSince(g.updated_at))} days untouched · ${g.progress}% focus` },
    { k: 'near', icon: 'near', title: 'Nearly complete', list: m.almost, note: (g) => `${g.progress}% focus, one more push` },
    { k: 'won', icon: 'trophy', title: 'Completed', list: m.recent, note: (g) => `✓ done ${g.done_at ? fmtDate(g.done_at.slice(0, 10)) : ''}` },
  ]
  return (
    <section>
      <header className="shi-ghead"><h2><Ic n="board" size={26} /> The Mission Board <small>Review</small></h2><p>What failed, what went cold, what is nearly done, and what you won this month.</p></header>
      <div className="shi-grid2">
        {secs.map((s) => (
          <div key={s.k} className={`shi-card shi-sec ${s.k}`}>
            <h3><Ic n={s.icon} /> {s.title} <span className="shi-count">{s.list.length}</span></h3>
            {s.list.length === 0 ? <p className="shi-dim">Nothing here. The village is quiet.</p> : (
              <ul className="shi-list">
                {s.list.map((g) => (
                  <li key={g.id}><Chip cat={g.category} /><button type="button" className="shi-link" onClick={() => open(g)}>{g.title}</button><span className="shi-dim">{s.note(g)}</span></li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    </section>
  )
}

/* ---------- the village treasury ---------- */
function Treasury({ m }) {
  const [date, setDate] = useState(today()), [amount, setAmount] = useState(''), [note, setNote] = useState('')
  const add = async (e) => {
    e.preventDefault()
    if (!amount.trim() || !Number.isFinite(+amount)) return
    const r = await m.snap.add({ date, amount: +amount, note: note.trim() || undefined })
    if (r) { setAmount(''); setNote('') }
  }
  const del = (s) => { if (confirm(`Remove the ${fmtDate(s.date)} entry from the treasury?`)) m.snap.remove(s.id) }
  return (
    <section>
      <header className="shi-ghead"><h2><Ic n="coin" size={26} /> The Village Treasury <small>Wealth</small></h2><p>Every snapshot is a leap you can look back on.</p></header>
      <form className="shi-card shi-add four" onSubmit={add}>
        <label>Snapshot date<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label>Net worth<input type="number" step="any" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="340000" /></label>
        <label>Note (optional)<input value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <button className="shi-btn primary"><Ic n="plus" /> Add to treasury</button>
      </form>
      <div className="shi-card shi-chartbox"><WealthChart snaps={m.snaps} /></div>
      <div className="shi-card shi-ledger">
        <h3>The Ledger</h3>
        {m.snaps.length === 0 ? <p className="shi-dim">The ledger is empty.</p> : (
          <div className="shi-tablewrap">
            <table>
              <thead><tr><th scope="col">Date</th><th scope="col">Net worth</th><th scope="col">Note</th><th scope="col"><span className="sr">Actions</span></th></tr></thead>
              <tbody>
                {[...m.snaps].reverse().map((s) => (
                  <tr key={s.id}>
                    <td>{fmtDate(s.date)}</td><td className="num">{money(s.amount, false)}</td><td>{s.note}</td>
                    <td><button type="button" className="shi-icon" aria-label={`Delete snapshot ${fmtDate(s.date)}`} onClick={() => del(s)}><Ic n="trash" /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </section>
  )
}

/* ---------- shell ---------- */
const NAV = [
  ['dash', 'Village', 'Dashboard', 'village'],
  ['learn', 'Scroll Study', 'Learn', 'learn'],
  ['apply', 'Training Yard', 'Apply', 'apply'],
  ['side', 'Missions', 'Side Quests', 'side'],
  ['board', 'Mission Board', 'Review', 'board'],
  ['wealth', 'Village Treasury', 'Wealth', 'coin'],
  ['books', 'Scroll Archive', 'Books', 'scroll'],
]
const BOOK_LABELS = { eyebrow: 'Forbidden reading list', title: 'Scroll Archive', sub: 'Which scroll to unseal next, and which skill each one trains.', add: 'File a scroll', queue: 'Unsealing order', next: 'Unseal next', finished: 'Fully studied', empty: 'The archive is empty. File the first scroll above.', noneFinished: 'No scroll fully studied yet.' }

export default function Shinobi({ m }) {
  const reduced = useReduced()
  const [view, setView] = useState('dash')
  const [editingId, setEditingId] = useState(null)
  const [fx, setFx] = useState(null)
  const [burst, setBurst] = useState(null)
  const [say, setSay] = useState('')
  const timers = useRef([])
  const later = (f, ms) => { const t = setTimeout(f, ms); timers.current.push(t) }
  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  const closeEditor = (refocus) => {
    const id = editingId
    setEditingId(null)
    if (refocus && id != null) requestAnimationFrame(() => document.querySelector(`[data-edit="${id}"]`)?.focus())
  }
  // Escape closes the editor from anywhere, even if focus has left it.
  useEffect(() => {
    if (editingId == null) return
    const k = (e) => e.key === 'Escape' && closeEditor(true)
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  })

  // Easter egg: type "believe" anywhere outside a field for a smoke-clone burst.
  const typed = useRef('')
  useEffect(() => {
    const k = (e) => {
      if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.key.length !== 1 || e.ctrlKey || e.metaKey) return
      typed.current = (typed.current + e.key.toLowerCase()).slice(-7)
      if (typed.current === 'believe') {
        typed.current = ''
        setSay('Smoke clones appear!')
        if (!reduced) {
          setBurst(Array.from({ length: 14 }, (_, i) => ({ i, left: 4 + Math.random() * 90, top: 12 + Math.random() * 72, size: 22 + Math.random() * 18, delay: Math.random() * 0.22, flip: Math.random() < 0.5 })))
          later(() => setBurst(null), 1000)
        }
      }
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  }, [reduced])

  const complete = async (g) => {
    const r = await m.goal.toggle(g)
    if (!r) return
    setSay(`Mission complete: ${g.title}`)
    if (!reduced) { setFx({ k: Date.now() }); later(() => setFx(null), 950) }
  }
  const go = (v) => { setView(v); setEditingId(null) }
  const open = (g) => { setView(g.category); setEditingId(g.id) }

  if (!m.loaded) return <div className="skin-shinobi"><div className="shi-wrap"><p className="shi-empty" role="status">Gathering the village…</p></div></div>

  const groundProps = { m, editingId, setEditing: setEditingId, complete, closeEditor, onMove: (c) => setView(c) }
  return (
    <div className="skin-shinobi">
      <div className="shi-wrap">
        <header className="shi-top">
          <div className="shi-brand"><Crest /><div><h1>Hidden Village</h1><p>{MISSION.name} · become the village guardian</p></div></div>
          <nav aria-label="Village sections">
            {NAV.map(([k, label, plain, icon]) => (
              <button key={k} type="button" className="shi-nav" aria-current={view === k ? 'page' : undefined} onClick={() => go(k)}>
                <Ic n={icon} size={16} /><span>{label}<small>{plain}</small></span>
              </button>
            ))}
          </nav>
        </header>
        {m.error && <div className="shi-error" role="alert"><Ic n="fail" /> {m.error}<button type="button" className="shi-icon" aria-label="Dismiss error" onClick={m.clearError}><Ic n="close" /></button></div>}
        <main>
          {view === 'dash' && <Dashboard m={m} go={go} open={open} reduced={reduced} />}
          {['learn', 'apply', 'side'].includes(view) && <Ground cat={view} {...groundProps} />}
          {view === 'board' && <Board m={m} open={open} />}
          {view === 'wealth' && <Treasury m={m} />}
          {view === 'books' && <Books m={m} labels={BOOK_LABELS} />}
        </main>
      </div>
      <div className="sr" role="status">{say}</div>
      {fx && (
        <div className="shi-fx" aria-hidden="true" key={fx.k}>
          {[0, 1, 2, 3, 4].map((i) => <i key={i} className="puff" style={{ '--i': i }} />)}
          <Shuriken size={64} className="spin" />
          <b>MISSION COMPLETE!</b>
        </div>
      )}
      {burst && (
        <div className="shi-burst" aria-hidden="true">
          {burst.map((b) => (
            <span key={b.i} style={{ left: `${b.left}%`, top: `${b.top}%`, animationDelay: `${b.delay}s`, '--s': b.flip ? -1 : 1 }}><i className="puff" /><Ninja size={b.size} /></span>
          ))}
        </div>
      )}
    </div>
  )
}
