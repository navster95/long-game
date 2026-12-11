import { useEffect, useRef, useState } from 'react'
import { MISSION, money, pct, date as fmtDate } from '../../mission.js'
import { today, short } from '../../derive.js'
import WealthChart from '../../WealthChart.jsx'
import Books from '../../Books.jsx'
import { MODULES, SUBSYS, SEG, syncRate, reactor, launchDigits, tMinus, systemState } from './mecha.js'
import './mecha.css'

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/* ---------- icons: hand-drawn 24px strokes ---------- */
const P = (d) => <path d={d} />
const ICONS = {
  hangar: P('M3 21V9l9-6 9 6v12M8 21v-7h8v7'),
  link: P('M9 15l6-6M7 13l-2 2a3.500 3.500 0 0 0 5 5l2-2M17 11l2-2a3.500 3.500 0 0 0-5-5l-2 2'),
  cross: <><circle cx="12" cy="12" r="6.500" /><path d="M12 2v6M12 16v6M2 12h6M16 12h6" /></>,
  radar: <><circle cx="12" cy="12" r="9" /><circle cx="12" cy="12" r="4.500" /><path d="M12 12l6-6" /></>,
  diag: P('M2 12h5l2-6 4 12 2-6h7'),
  book: P('M5 4h13v16H7a2 2 0 0 1-2-2zM5 18a2 2 0 0 1 2-2h11M9 8h6'),
  fuel: P('M7 3h10v3H7zM6 6h12v15H6zM9 11h6M9 15h6'),
  warn: P('M12 3l10 18H2zM12 10v5M12 18v.5'),
  plus: P('M12 5v14M5 12h14'),
  trash: P('M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5'),
  close: P('M6 6l12 12M18 6L6 18'),
  check: P('M5 12.500l4.500 4.500L19 7.500'),
  bolt: P('M13 2L5 14h6l-1 8 8-12h-6z'),
  power: P('M12 3v8M6.500 6.500a8 8 0 1 0 11 0'),
}
const Ic = ({ n, size = 18 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{ICONS[n]}</svg>
)

function Panel({ title, tag, className = '', aside, children, ...rest }) {
  return (
    <section className={`pnl ${className}`} {...rest}>
      {title && <header className="pnl-h"><h2>{title}</h2>{tag && <span className="tag" aria-hidden="true">{tag}</span>}{aside}</header>}
      {children}
    </section>
  )
}
const CatChip = ({ cat }) => <span className={`catchip c-${cat}`}><Ic n={SUBSYS[cat].icon} size={13} />{SUBSYS[cat].plain}<small>{SUBSYS[cat].code}</small></span>
const Chevrons = ({ n = 6 }) => <span className="chevs" aria-hidden="true">{Array.from({ length: n }, (_, i) => <i key={i} />)}</span>

/* ---------- seven-segment digits ---------- */
const SEGP = {
  a: '6,6 10,2 30,2 34,6 30,10 10,10', d: '6,64 10,60 30,60 34,64 30,68 10,68', g: '6,35 10,31 30,31 34,35 30,39 10,39',
  f: '4,8 8,12 8,31 4,33 0,29 0,12', b: '36,8 40,12 40,29 36,33 32,31 32,12', e: '4,37 8,39 8,58 4,62 0,58 0,41', c: '36,37 40,41 40,58 36,62 32,58 32,39',
}
function Seg({ ch }) {
  if (ch === ',') return <svg className="seg sep" viewBox="0 0 12 70" aria-hidden="true"><path d="M3 64h6l-3 9z" /></svg>
  const on = SEG[ch] || ''
  return (
    <svg className="seg" viewBox="-2 0 44 70" aria-hidden="true">
      {Object.entries(SEGP).map(([k, pts]) => <polygon key={k} points={pts} className={on.includes(k) ? 'on' : ''} />)}
    </svg>
  )
}
const Digits = ({ days }) => <span className="digits" aria-hidden="true">{launchDigits(days).map((c, i) => <Seg key={i} ch={c} />)}</span>

/* ---------- the mech: 8 modules, wireframe until installed ---------- */
const Sym = ({ children }) => <><g>{children}</g><g transform="translate(480 0) scale(-1 1)">{children}</g></>
function Mech({ on, hot, power }) {
  const M = (i, ch) => <g className={`mod m-${MODULES[i].key} ${on[i] ? 'on' : 'off'} ${hot === i ? 'hot' : ''}`}>{ch}</g>
  return (
    <svg className={`mech ${power ? 'powered' : 'dead'}`} viewBox="0 0 480 540" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="mch-bay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--bay-1)' }} /><stop offset="1" style={{ stopColor: 'var(--bay-2)' }} /></linearGradient>
        <pattern id="mch-tape" width="16" height="16" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="8" height="16" className="tape-a" /><rect x="8" width="8" height="16" className="tape-b" /></pattern>
        <pattern id="mch-hex" width="24" height="41.600" patternUnits="userSpaceOnUse"><path className="hexl" d="M12 0l12 6.900v13.900L12 27.700 0 20.800V6.900zM12 27.700v13.900M0 20.800L-12 27.700M24 20.800l12 6.900" /></pattern>
        <linearGradient id="mch-beam" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--beam)' }} /><stop offset="1" stopColor="transparent" /></linearGradient>
      </defs>
      {/* launch bay */}
      <rect width="480" height="540" fill="url(#mch-bay)" />
      <rect y="300" width="480" height="240" fill="url(#mch-hex)" opacity=".7" />
      <path className="beam" d="M60 28L150 28L270 486L40 486Z" /><path className="beam" d="M420 28L330 28L210 486L440 486Z" />
      {[0, 1].map((s) => (
        <g key={s} transform={s ? 'translate(480 0) scale(-1 1)' : undefined}>
          <rect className="tower" x="8" y="28" width="46" height="460" />
          <rect x="8" y="28" width="12" height="460" fill="url(#mch-tape)" />
          {[96, 196, 296, 396].map((y) => <g key={y}><rect className="tower" x="54" y={y} width="92" height="14" /><rect x="54" y={y} width="92" height="14" fill="url(#mch-tape)" opacity=".85" /><rect className="clamp" x="140" y={y - 8} width="10" height="30" /></g>)}
          {[60, 150, 250, 350, 440].map((y) => <circle key={y} className="rivet" cx="38" cy={y} r="3" />)}
        </g>
      ))}
      <rect className="tower" x="0" y="0" width="480" height="30" /><rect y="6" width="480" height="18" fill="url(#mch-tape)" opacity=".9" />
      <path className="deck" d="M44 486H436L470 520H10Z" /><path d="M44 486H436L470 520H10Z" fill="url(#mch-tape)" opacity=".35" />
      <path className="hexl" d="M120 496H360M96 506H384" />
      <text className="stencil" x="240" y="513" textAnchor="middle">BAY 01 · UNIT {MISSION.year}</text>

      {/* module 8: full burst halo + pad ignition */}
      {M(7, <>
        <circle className="p2" cx="240" cy="250" r="216" /><circle className="ln" cx="240" cy="250" r="196" />
        {Array.from({ length: 24 }, (_, i) => { const a = (i * 15 * Math.PI) / 180; return <path key={i} className="ln" d={`M${240 + 200 * Math.sin(a)} ${250 - 200 * Math.cos(a)}L${240 + 214 * Math.sin(a)} ${250 - 214 * Math.cos(a)}`} /> })}
        <ellipse className="gl" cx="240" cy="486" rx="150" ry="12" /><path className="gl" d="M150 486L330 486L300 330L180 330Z" opacity=".22" />
      </>)}
      {/* module 7: wings */}
      {M(6, <Sym>
        <path className="p" d="M206 222L122 104L56 44L82 116L38 138L88 172L50 206L118 232L204 258Z" />
        <path className="p2" d="M208 240L128 196L98 238L150 258Z" /><path className="ac" d="M122 104L56 44L82 116Z" />
        <path className="ln" d="M196 228L110 122M190 240L70 190M196 250L96 226" />
      </Sym>)}
      {/* module 4: thruster pods + flame (drawn behind legs) */}
      {M(3, <Sym>
        <path className="p" d="M160 402L186 406L186 446L158 446Z" /><path className="p2" d="M158 446L186 446L182 458L162 458Z" />
        <path className="ac" d="M160 414L186 418L186 424L160 420Z" />
        <path className="flame" d="M162 458L182 458L172 508Z" />
      </Sym>)}
      {/* module 1: frame */}
      {M(0, <>
        <Sym>
          <path className="p" d="M196 336L236 336L232 392L192 392Z" /><path className="p2" d="M190 386L238 386L232 410L196 410Z" />
          <path className="p" d="M192 410L232 410L228 458L188 458Z" /><path className="p2" d="M190 458L232 458L238 480L180 480Z" />
          <path className="p2" d="M168 340L196 344L190 378L160 370Z" /><path className="ln" d="M204 346L202 384M210 416L208 452M198 466L226 466" />
          <circle className="rivet" cx="204" cy="400" r="2.500" /><circle className="rivet" cx="200" cy="434" r="2.500" />
        </Sym>
        <path className="p2" d="M184 318L296 318L290 346L190 346Z" />
        <path className="p" d="M184 222L296 222L308 262L292 318L188 318L172 262Z" />
        <path className="p2" d="M196 230L284 230L292 256L188 256Z" />
        <path className="ac" d="M196 300L284 300L286 310L194 310Z" />
        <path className="ln" d="M240 318V346M206 262L212 312M274 262L268 312M200 240H280" />
        <path className="p2" d="M226 206L254 206L254 224L226 224Z" />
        <path className="p" d="M218 156L262 156L270 184L256 206L224 206L210 184Z" />
        <path className="p2" d="M226 192L254 192L248 204L232 204Z" /><path className="ln" d="M222 164H258" />
      </>)}
      {/* module 2: reactor */}
      {M(1, <>
        <path className="p2" d="M240 246L261 258L261 282L240 294L219 282L219 258Z" />
        <circle className="p2" cx="240" cy="270" r="19" /><circle className="gl core" cx="240" cy="270" r="12" />
        <circle className="ln" cx="240" cy="270" r="25" />
        {Array.from({ length: 8 }, (_, i) => { const a = (i * 45 * Math.PI) / 180; return <path key={i} className="ln" d={`M${240 + 20 * Math.sin(a)} ${270 - 20 * Math.cos(a)}L${240 + 25 * Math.sin(a)} ${270 - 25 * Math.cos(a)}`} /> })}
      </>)}
      {/* module 3: arms */}
      {M(2, <Sym>
        <path className="p" d="M150 222L176 206L196 210L196 250L158 254L142 240Z" /><path className="ac" d="M158 228L176 214L190 218L190 226L160 238Z" />
        <path className="p" d="M150 254L186 254L182 306L148 306Z" /><path className="p2" d="M146 306L184 306L180 322L148 322Z" />
        <path className="p" d="M144 322L182 322L176 378L142 378Z" /><path className="p2" d="M142 378L176 378L174 404L146 406Z" />
        <path className="ln" d="M150 268L180 268M156 340L172 340M150 392H170M156 382V400M164 382V402" /><circle className="rivet" cx="186" cy="230" r="2.500" />
      </Sym>)}
      {/* module 5: shield */}
      {M(4, <>
        <path className="p" d="M70 268L138 282L136 354L104 398L68 352Z" /><path className="p2" d="M82 284L126 293L124 344L104 374L80 342Z" />
        <path className="gl" d="M92 312L104 324L116 312L116 324L104 336L92 324Z" /><path className="ac" d="M70 268L138 282L138 292L68 278Z" />
        <path className="p2" d="M136 300L148 300L148 330L136 330Z" />
      </>)}
      {/* module 6: sensors */}
      {M(5, <>
        <Sym><path className="p" d="M220 158L196 104L228 150Z" /><path className="p2" d="M212 186L221 186L219 202L212 194Z" /><path className="ln" d="M206 128L222 154" /></Sym>
        <path className="gl visor" d="M220 170L260 170L256 184L224 184Z" /><path className="gl" d="M240 158L246 164L240 170L234 164Z" />
      </>)}
    </svg>
  )
}

/* ---------- shared bits ---------- */
function SnapForm({ snap, first }) {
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
    <form className={`snapform ${first ? 'first' : ''}`} onSubmit={submit}>
      <label className="f">Date<input type="date" aria-label="Snapshot date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
      <label className="f">{first ? 'Starting capital' : 'Net worth'}
        <span className="money"><span aria-hidden="true">{MISSION.symbol}</span><input type="number" step="any" min="0" inputMode="decimal" aria-label={`Net worth in ${MISSION.currency}`} placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} required /></span>
      </label>
      <label className="f grow">Note<input aria-label="Note" placeholder="Optional" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></label>
      <button className="btn hot" type="submit"><Ic n={first ? 'power' : 'plus'} size={16} />{first ? 'Power on' : 'Log reading'}</button>
    </form>
  )
}

/* ---------- LOCK-IN: clamps slam, steam, sparks, SYSTEM ONLINE. Only rendered when motion is allowed. ---------- */
const Lockin = () => (
  <span className="lockin" aria-hidden="true">
    <i className="lc l" /><i className="lc r" />
    {[0, 1, 2].map((i) => <i key={i} className={`steam s${i}`} />)}
    {[0, 1, 2, 3, 4, 5, 6].map((i) => <i key={i} className="spark" style={{ '--a': `${-80 + i * 27}deg`, '--d': `${40 + (i % 3) * 18}px` }} />)}
    <b className="stamp">SYSTEM ONLINE</b>
  </span>
)

function Editor({ g, m, close }) {
  const [title, setTitle] = useState(g.title)
  const [notes, setNotes] = useState(g.notes || '')
  const [prog, setProg] = useState(g.progress)
  useEffect(() => setProg(g.progress), [g.progress])
  const saveTitle = () => { const t = title.trim(); if (!t) setTitle(g.title); else if (t !== g.title) m.goal.patch(g.id, { title: t }) }
  const saveProg = () => { if (prog !== g.progress) m.goal.patch(g.id, { progress: prog }) }
  useEffect(() => {
    const esc = (e) => e.key === 'Escape' && close()
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  })
  return (
    <div className="editor" role="group" aria-label={`Edit ${g.title}`}>
      <label className="f grow">System name<input aria-label="Goal title" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
      <div className="f" role="radiogroup" aria-label="Subsystem">
        <span className="lbl">Subsystem</span>
        <span className="seg-row">
          {Object.entries(SUBSYS).map(([k, s]) => (
            <button key={k} type="button" role="radio" aria-checked={g.category === k} className={`opt ${g.category === k ? 'sel' : ''}`} onClick={() => g.category !== k && m.goal.patch(g.id, { category: k })}>{s.plain}<small>{s.code}</small></button>
          ))}
        </span>
      </div>
      <label className="f grow">Charge <output>{prog}%</output>
        <input type="range" min="0" max="100" step="1" aria-label="Progress" value={prog} onChange={(e) => setProg(+e.target.value)} onPointerUp={saveProg} onKeyUp={saveProg} onBlur={saveProg} />
      </label>
      <div className="f"><span className="lbl">Deadline</span>
        <span className="seg-row"><input type="date" aria-label="Due date" value={g.due || ''} onChange={(e) => m.goal.patch(g.id, { due: e.target.value || null })} />
          {g.due && <button type="button" className="btn ghost" onClick={() => m.goal.patch(g.id, { due: null })}>Clear</button>}</span>
      </div>
      <label className="f full">Mission notes<textarea aria-label="Notes" rows="3" value={notes} maxLength={2000} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (g.notes || '') && m.goal.patch(g.id, { notes })} /></label>
      <div className="ed-actions">
        <button type="button" className="btn ghost" onClick={close}><Ic n="close" size={15} />Close</button>
        <button type="button" className="btn danger" onClick={() => { if (confirm(`Scrap "${g.title}"? This cannot be undone.`)) m.goal.remove(g.id) }}><Ic n="trash" size={15} />Delete</button>
      </div>
    </div>
  )
}

function Check({ g, m, open, setOpen, toggle, fx, showCat }) {
  const state = systemState(g, today())
  const isOpen = open === g.id
  const close = () => { setOpen(null); document.getElementById(`mch-t-${g.id}`)?.focus() }
  return (
    <li className={`chk st-${state.key} c-${g.category} ${isOpen ? 'open' : ''}`}>
      <div className="chk-main">
        <button type="button" role="checkbox" aria-checked={!!g.done} className="latch" aria-label={`${g.done ? 'Take offline' : 'Mark online'}: ${g.title}`} onClick={() => toggle(g)}>
          <Ic n="check" size={16} />
        </button>
        <button type="button" id={`mch-t-${g.id}`} className="ctitle" aria-expanded={isOpen} aria-label={`Edit: ${g.title}`} onClick={() => setOpen(isOpen ? null : g.id)}>
          <span className="t">{g.title}</span>
          <span className="meta">
            <span className={`state s-${state.key}`}><span aria-hidden="true">{state.glyph}</span> {state.label}{state.note ? ` · ${state.note}` : ''}</span>
            {g.due && <span className="due">DUE {fmtDate(g.due)}</span>}
            {showCat && <CatChip cat={g.category} />}
          </span>
        </button>
        <div className="chargewrap">
          <div className="charge" role="progressbar" aria-label={`Charge: ${g.title}`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={g.done ? 100 : g.progress}><i style={{ width: `${g.done ? 100 : g.progress}%` }} /></div>
          <span className="pcent" aria-hidden="true">{g.done ? 100 : g.progress}%</span>
        </div>
      </div>
      {isOpen && <Editor key={g.id} g={g} m={m} close={close} />}
      {fx === g.id && <Lockin />}
    </li>
  )
}

function CheckList({ goals, empty, ...rest }) {
  return goals.length === 0 ? <p className="empty">{empty}</p> : <ul className="checks">{goals.map((g) => <Check key={g.id} g={g} {...rest} />)}</ul>
}

/* ---------- views ---------- */
function Hangar({ m, go, ctx }) {
  const { latest, milestones, progress, pace, countdown: cd, requiredGrowth: rg } = m
  const [pin, setPin] = useState(null)
  const [hover, setHover] = useState(null)
  const on = milestones.map((x) => x.reached)
  const installed = on.filter(Boolean).length
  const sync = syncRate(latest?.amount || 0)
  const re = reactor(pace)
  const hot = hover ?? pin
  const shown = hot ?? (on.indexOf(false) === -1 ? 7 : on.indexOf(false))
  const mod = MODULES[shown], ms = milestones[shown]
  const togo = latest ? ms.amount - latest.amount : ms.amount
  const power = !!latest
  const summary = `Launch bay with your mech. ${power ? `${installed} of 8 modules installed: ${MODULES.map((x, i) => `${x.name} ${on[i] ? 'installed' : 'locked'}`).join(', ')}.` : 'Powered off, all modules are wireframes.'} Sync rate ${(sync * 100).toFixed(1)} percent. Reactor output ${re.label}.`

  return (
    <div className="hangar">
      <div className="launch-bar"><Chevrons /><h1>LAUNCH WINDOW <b className="mono">{fmtDate(MISSION.deadline)}</b> <span aria-hidden="true">·</span> <b className="mono">{tMinus(cd.days)}</b></h1><Chevrons /></div>
      <div className="hero">
        <Panel className="bay" title="Launch bay" tag={`MODULES ${installed}/8`}>
          <figure className="bay-fig" aria-label={`Your mech: ${installed} of 8 modules installed`}>
            <figcaption className="sr">{summary}</figcaption>
            <Mech on={on} hot={hot} power={power} />
            {!power && <div className="poweroff" aria-hidden="true">POWER OFF</div>}
          </figure>
        </Panel>
        <div className="hud">
          {!latest ? (
            <Panel className="register" title="Pilot registration" tag="NO SIGNAL">
              <p className="big-msg"><Ic n="warn" size={20} /> Pilot not registered</p>
              <p className="muted">Enter starting capital to power on.</p>
              <SnapForm snap={ctx.snap} first />
            </Panel>
          ) : (
            <Panel className="nw" title="Net worth" tag={`LOG ${fmtDate(latest.date)}`}>
              <div className="nw-val mono">{money(latest.amount)}</div>
              <p className="muted"><span className="mono">{money(latest.amount, false)}</span> · {pct(progress)} of {money(MISSION.target)}</p>
            </Panel>
          )}
          <Panel className="sync" title="Sync rate" tag="LOG SCALE">
            <div className="sync-top"><b className="mono">{(sync * 100).toFixed(1)}<small>%</small></b><span className="muted">{installed}/8 modules</span></div>
            <div className="gauge" role="progressbar" aria-label="Sync rate" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(sync * 100)}>
              {Array.from({ length: 40 }, (_, i) => <i key={i} className={i < Math.floor(sync * 40 + 0.001) ? 'on' : i < sync * 40 ? 'part' : ''} />)}
            </div>
            <div className="ticks" aria-hidden="true">{milestones.map((x, i) => <span key={i} className={x.reached ? 'got' : ''}>{short(x.amount)}</span>)}</div>
          </Panel>
          <Panel className={`reactor r-${re.key}`} title="Reactor output" tag="PACE">
            <div className="lamps" role="img" aria-label={`Reactor output ${re.label}`}>
              {[['unstable', 'UNSTABLE', '▼'], ['nominal', 'NOMINAL', '◆'], ['overdrive', 'OVERDRIVE', '▲']].map(([k, l, gl]) => <span key={k} className={`lamp ${re.key === k ? 'lit' : ''}`}><span aria-hidden="true">{gl}</span>{l}</span>)}
            </div>
            <p className="r-now"><span aria-hidden="true">{re.glyph}</span> {re.label}</p>
            <p className="muted">{pace.status === 'ahead' || pace.status === 'behind' ? `${money(Math.abs(pace.diff))} ${pace.diff >= 0 ? 'ahead of' : 'behind'} required pace` : pace.status === 'baseline' ? 'Baseline logged. A second reading sets the pace.' : 'No reading yet.'}</p>
          </Panel>
        </div>
      </div>

      <Panel className="seq" title="Launch sequence" tag="T-MINUS">
        <div className="seq-row"><Digits days={cd.days} /><span className="unit">DAYS</span>
          <p className="muted seq-y"><span className="lbl">Time to window</span><br /><b className="mono">{cd.years}y {cd.restDays}d</b> to {fmtDate(MISSION.deadline)}</p>
          <p className="burn"><span className="lbl">Required burn</span><b className="mono">{rg == null ? '—' : `${pct(rg)}/yr`}</b></p>
        </div>
      </Panel>

      <Panel className="manifest" title="Module manifest" tag="HOVER · FOCUS · TAP TO PIN">
        <ul className="mods">
          {MODULES.map((x, i) => (
            <li key={x.key}>
              <button type="button" className={`modbtn ${on[i] ? 'got' : 'lock'} ${pin === i ? 'sel' : ''}`} aria-pressed={pin === i}
                onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}
                onFocus={(e) => e.currentTarget.matches(':focus-visible') && setHover(i)} onBlur={() => setHover(null)}
                onClick={() => setPin(pin === i ? null : i)}>
                <span className="no mono">{String(i + 1).padStart(2, '0')}</span>
                <span className="nm">{x.name}</span>
                <span className="amt mono">{short(milestones[i].amount)}</span>
                <span className="stt">{on[i] ? '✓ INSTALLED' : '◌ LOCKED'}</span>
              </button>
            </li>
          ))}
        </ul>
        <div className="readout">
          <b>MODULE {String(shown + 1).padStart(2, '0')} · {mod.name.toUpperCase()}</b> <span className="muted">{mod.sys}</span>
          <p>{mod.blurb} {on[shown] ? `Installed ${ms.date ? fmtDate(ms.date) : ''} at ${short(ms.amount)}.` : `Locked: ${short(ms.amount)} to install${latest ? `, ${money(Math.max(0, togo))} to go` : ''}.`}</p>
        </div>
      </Panel>

      <div className="subs">
        {Object.values(m.categories).map((c) => (
          <button key={c.key} type="button" className={`subcard c-${c.key}`} onClick={() => go(c.key)}>
            <span className="sc-h"><Ic n={SUBSYS[c.key].icon} size={22} /><b>{SUBSYS[c.key].code}</b><small>{c.label}</small></span>
            <span className="sc-n mono">{c.done}<small>/{c.total} online</small></span>
            <span className="charge" role="progressbar" aria-label={`${SUBSYS[c.key].code} average charge`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.avgProgress}><i style={{ width: `${c.avgProgress}%` }} /></span>
            <span className="sc-f">{c.avgProgress}% avg charge · {c.open} open <span aria-hidden="true">→</span></span>
          </button>
        ))}
      </div>

      <Panel title="Next directives" tag="UP NEXT">
        <CheckList goals={m.upNext} empty="No open systems. Add a directive in any subsystem." showCat {...ctx} />
      </Panel>
    </div>
  )
}

function Subsystem({ m, cat, ctx }) {
  const [filter, setFilter] = useState('active')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const c = m.categories[cat], s = SUBSYS[cat]
  const list = m.goals.filter((g) => g.category === cat && (filter === 'active' ? !g.done || ctx.fx === g.id : !!g.done))
  const add = async (e) => {
    e.preventDefault()
    const t = title.trim()
    if (!t) return
    setTitle(''); setDue('')
    await m.goal.add({ title: t, category: cat, ...(due ? { due } : {}) })
  }
  return (
    <div className={`sub c-${cat}`}>
      <Panel className="sub-head" title={`${s.code}`} tag={`SUBSYSTEM ${s.no}`}>
        <div className="sh-row">
          <div><h1 className="sh-t"><Ic n={s.icon} size={30} />{s.code} <small>{c.label}</small></h1><p className="muted">{c.hint}</p></div>
          <div className="sh-stat"><b className="mono">{c.avgProgress}%</b><span className="muted">{c.done}/{c.total} online</span></div>
        </div>
        <div className="charge fat" role="progressbar" aria-label={`${s.code} average charge`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.avgProgress}><i style={{ width: `${c.avgProgress}%` }} /></div>
      </Panel>
      <Panel title="Directives" tag={filter === 'active' ? 'ACTIVE' : 'ONLINE'} aside={
        <div className="seg-row filt" role="radiogroup" aria-label="Filter">
          {[['active', `Active ${c.open}`], ['done', `Done ${c.done}`]].map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={filter === k} className={`opt ${filter === k ? 'sel' : ''}`} onClick={() => setFilter(k)}>{l}</button>)}
        </div>}>
        <form className="addform" onSubmit={add}>
          <label className="f grow">New directive<input aria-label="New goal" placeholder={`New ${s.code.toLowerCase()} directive…`} maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
          <label className="f">Deadline<input type="date" aria-label="New goal due date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
          <button className="btn hot" type="submit"><Ic n="plus" size={16} />Add</button>
        </form>
        <CheckList goals={list} empty={filter === 'active' ? 'All systems online. Add a directive above.' : 'No systems online yet. Lock one in.'} {...ctx} />
      </Panel>
    </div>
  )
}

function Diagnostics({ m, ctx }) {
  const online = [...m.recent].sort((a, b) => b.done_at.localeCompare(a.done_at))
  const G = [
    ['Faults', 'FAULT', 'warn', m.overdue, 'No faults. Nothing is overdue.', 'fault'],
    ['Idle systems', `${14}+ DAYS QUIET`, 'power', m.stalled, 'No idle systems. Everything moved recently.', 'idle'],
    ['Near ready', '75%+ CHARGED', 'bolt', m.almost, 'Nothing near ready yet.', 'near'],
    ['Online', 'LAST 30 DAYS', 'check', online, 'No systems locked in this month.', 'online'],
  ]
  return (
    <div className="diag">
      <Panel className="diag-head" title="Diagnostics" tag="SYSTEM REVIEW">
        <h1 className="sh-t"><Ic n="diag" size={30} />Diagnostics <small>Review</small></h1>
        <p className="muted">{m.overdue.length} fault{m.overdue.length === 1 ? '' : 's'} · {m.stalled.length} idle · {m.almost.length} near ready · {online.length} online this month</p>
      </Panel>
      <div className="diag-grid">
        {G.map(([t, tag, ic, list, empty, k]) => (
          <Panel key={k} className={`dg dg-${k}`} title={t} tag={tag} aside={<span className="count" aria-label={`${list.length} items`}><Ic n={ic} size={14} />{list.length}</span>}>
            <CheckList goals={list} empty={empty} showCat {...ctx} />
          </Panel>
        ))}
      </div>
    </div>
  )
}

function Fuel({ m }) {
  const del = (s) => { if (confirm(`Delete the ${fmtDate(s.date)} reading?`)) m.snap.remove(s.id) }
  return (
    <div className="fuel">
      <Panel className="diag-head" title="Fuel reserves" tag="WEALTH LOG">
        <h1 className="sh-t"><Ic n="fuel" size={30} />Fuel Reserves <small>Wealth</small></h1>
        <p className="muted">{m.latest ? <>Tank at <b className="mono">{money(m.latest.amount, false)}</b> on {fmtDate(m.latest.date)}. Target {money(MISSION.target)}.</> : 'Tank empty. Log your first reading.'}</p>
      </Panel>
      <Panel title="Log a reading" tag="NEW ENTRY"><SnapForm snap={m.snap} /></Panel>
      <Panel className="chartp" title="Trajectory" tag="LOG SCALE"><div className="chart-skin"><WealthChart snaps={m.snaps} /></div></Panel>
      <Panel title="Reading log" tag={`${m.snaps.length} ENTRIES`}>
        {m.snaps.length === 0 ? <p className="empty">No readings yet.</p> : (
          <div className="tw"><table>
            <thead><tr><th scope="col">Date</th><th scope="col" className="r">Net worth</th><th scope="col">Note</th><th scope="col"><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {[...m.snaps].reverse().map((s) => (
                <tr key={s.id}>
                  <td>{fmtDate(s.date)}</td><td className="r mono">{money(s.amount, false)}</td><td className="n">{s.note}</td>
                  <td className="x"><button type="button" className="btn ghost sm" aria-label={`Delete snapshot ${fmtDate(s.date)}`} onClick={() => del(s)}><Ic n="trash" size={15} />Delete</button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </Panel>
    </div>
  )
}

/* ---------- shell ---------- */
const NAV = [['hangar', 'Hangar', 'Dashboard', 'hangar'], ['learn', 'Neural Link', 'Learn', 'link'], ['apply', 'Weapons', 'Apply', 'cross'], ['side', 'Recon', 'Side Quests', 'radar'], ['diag', 'Diagnostics', 'Review', 'diag'], ['fuel', 'Fuel Reserves', 'Wealth', 'fuel'], ['books', 'Manuals', 'Pilot Docs', 'book']]
const BOOK_LABELS = { eyebrow: 'Pilot training docs', title: 'Manuals', sub: 'The load order for your training docs, and the subsystems each one upgrades.', add: 'Load a manual', queue: 'Load sequence', next: 'Load next', finished: 'Installed manuals', empty: 'The manual bay is empty. Load the first one above.', noneFinished: 'Nothing installed yet.' }

export default function Mecha({ m }) {
  const [view, setView] = useState('hangar')
  const [open, setOpen] = useState(null)
  const [fx, setFx] = useState(null)
  const [live, setLive] = useState('')
  const [ign, setIgn] = useState(false)
  const fxT = useRef(0)
  useEffect(() => () => clearTimeout(fxT.current), [])

  // easter egg: hold Space for 2s on the bare page and the whole hangar shakes for launch
  useEffect(() => {
    let t = 0, ignT = 0
    const down = (e) => {
      if (e.code !== 'Space' || e.repeat || t || /^(INPUT|TEXTAREA|BUTTON|SELECT|A)$/.test(e.target.tagName) || e.target.isContentEditable) return
      t = setTimeout(() => { t = 0; if (reduced()) { setLive('Ignition. Mech launched.'); return } setIgn(true); clearTimeout(ignT); ignT = setTimeout(() => setIgn(false), 1000) }, 2000)
    }
    const up = (e) => { if (e.code === 'Space') { clearTimeout(t); t = 0 } }
    addEventListener('keydown', down); addEventListener('keyup', up)
    return () => { removeEventListener('keydown', down); removeEventListener('keyup', up); clearTimeout(t); clearTimeout(ignT) }
  }, [])

  if (!m.loaded) return <div className="skin-mecha"><p className="loading">POWERING ON…</p></div>

  const toggle = (g) => {
    if (!g.done) {
      setLive(`System online: ${g.title}`)
      if (!reduced()) { setFx(g.id); clearTimeout(fxT.current); fxT.current = setTimeout(() => setFx(null), 1000) }
    } else setLive(`System offline: ${g.title}`)
    m.goal.toggle(g)
  }
  const ctx = { m, snap: m.snap, open, setOpen, toggle, fx }
  const go = (v) => { setView(v); setOpen(null); scrollTo(0, 0) }
  const sync = syncRate(m.latest?.amount || 0)
  const badge = (k) => (k === 'diag' ? m.overdue.length : m.categories[k]?.open)

  return (
    <div className={`skin-mecha ${ign ? 'ignite' : ''}`}>
      <div className="sr" role="status" aria-live="polite">{live}</div>
      <div className="shell">
        <aside className="rail">
          <div className="brand">
            <svg width="40" height="40" viewBox="0 0 40 40" aria-hidden="true"><path className="e-a" d="M20 2L36 11V29L20 38L4 29V11Z" /><path className="e-b" d="M20 9L30 15V25L20 31L10 25V15Z" /><path className="e-c" d="M14 24L20 12L26 24L20 20Z" /></svg>
            <div><b>MECHA LAUNCH</b><span>SORTIE {MISSION.year} · {money(MISSION.target)}</span></div>
          </div>
          <nav aria-label="Main">
            {NAV.map(([k, code, plain, ic]) => (
              <button key={k} type="button" className={`nav ${view === k ? 'sel' : ''}`} aria-current={view === k ? 'page' : undefined} onClick={() => go(k)}>
                <Ic n={ic} size={20} /><span className="nm"><b>{code}</b><small>{plain}</small></span>
                {badge(k) > 0 && <span className={`bdg ${k === 'diag' ? 'bad' : ''}`} aria-label={k === 'diag' ? `${badge(k)} faults` : `${badge(k)} open`}>{k === 'diag' ? '⚠ ' : ''}{badge(k)}</span>}
              </button>
            ))}
          </nav>
          <div className="mini" aria-hidden="true"><span>SYNC</span><b className="mono">{(sync * 100).toFixed(0)}%</b><span>{tMinus(m.countdown.days)}</span></div>
        </aside>
        <main className="main">
          {m.error && <div className="err" role="alert"><Ic n="warn" size={18} />{m.error}<button type="button" className="btn ghost sm" onClick={m.clearError}>Dismiss</button></div>}
          {view === 'hangar' && <Hangar m={m} go={go} ctx={ctx} />}
          {['learn', 'apply', 'side'].includes(view) && <Subsystem key={view} m={m} cat={view} ctx={ctx} />}
          {view === 'diag' && <Diagnostics m={m} ctx={ctx} />}
          {view === 'fuel' && <Fuel m={m} />}
          {view === 'books' && <Books m={m} labels={BOOK_LABELS} />}
        </main>
      </div>
      {ign && <div className="ignition" aria-hidden="true"><b>IGNITION</b></div>}
    </div>
  )
}
