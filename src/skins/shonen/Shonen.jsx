import { useEffect, useId, useRef, useState } from 'react'
import { MISSION, money, pct, date as fmtDate } from '../../mission.js'
import { today, short, STALE_DAYS } from '../../derive.js'
import { popXY } from '../../popover.js'
import WealthChart from '../../WealthChart.jsx'
import Books from '../../Books.jsx'
import { STAGES, DISCIPLINES, stageOf, stageName, momentum, charge, dueInfo, spikes } from './shonen.js'
import './shonen.css'

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const KEYS = ['learn', 'apply', 'side']

const P = (d) => <path d={d} />
const ICONS = {
  up: P('M12 4l8 10h-5v6H9v-6H4z'), down: P('M12 20L4 10h5V4h6v6h5z'), dot: <circle cx="12" cy="12" r="6" />, diamond: P('M12 3l8 9-8 9-8-9z'),
  scroll: P('M6 4h11a2 2 0 0 1 2 2v12H8a2 2 0 0 1-2-2zM6 4a2 2 0 0 0-2 2v2h2M9 9h7M9 13h7'),
  fist: P('M6 11V7a1.500 1.500 0 0 1 3 0v-1a1.500 1.500 0 0 1 3 0v1a1.500 1.500 0 0 1 3 0v1a1.500 1.500 0 0 1 3 0v6c0 4-3 7-7 7s-5-2-5-5z'),
  leaf: P('M5 19C5 9 11 4 20 4c0 9-5 15-13 15M5 19l8-8'),
  check: P('M4 12.500l5 5L20 6.500'), plus: P('M12 4v16M4 12h16'), pen: P('M4 20l1-4L16 5l3 3L8 19zM14 7l3 3'), x: P('M5 5l14 14M19 5L5 19'),
  bolt: P('M13 2L5 14h6l-1 8 8-12h-6z'), lock: P('M7 11V8a5 5 0 0 1 10 0v3M5 11h14v10H5z'), star: P('M12 2l2.800 6.300 6.700.6-5 4.600 1.500 6.700-6-3.500-6 3.500 1.500-6.700-5-4.600 6.700-.6z'),
  trash: P('M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13'), warn: P('M12 3l10 18H2zM12 10v5M12 17.500v1'),
}
const Icon = ({ n, size = 18 }) => <svg className="ic" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.400" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[n]}</svg>

const Sfx = ({ children, className = '' }) => <span className={`sfx ${className}`} aria-hidden="true">{children}</span>
const Ht = ({ className = '' }) => <span className={`ht ${className}`} aria-hidden="true" />

function Panel({ shape = 0, tone = '', as: Tag = 'section', className = '', children, ...rest }) {
  return <Tag className={`pn s${shape} ${tone} ${className}`} {...rest}>{children}</Tag>
}

/* ---------- the protagonist: original chibi silhouette inside a power aura ---------- */
function Hero({ stage }) {
  const layers = Math.min(stage, 8)
  return (
    <svg className={`hero st${stage}`} viewBox="0 0 240 330" role="img" aria-label={`The Protagonist, power stage ${stage} of 8: ${stageName(stage)}`}>
      <g className="aura" aria-hidden="true">
        {Array.from({ length: layers }, (_, i) => layers - 1 - i).map((i) => (
          <polygon key={i} className={`flame f${i % 3}`} points={spikes(9 + i * 2, 70 + i * 11, 86 + i * 14, i * 0.7)} style={{ '--d': `${i * 90}ms` }} />
        ))}
        {stage >= 8 && <circle className="halo" cx="120" cy="150" r="128" />}
      </g>
      <g className="body" aria-hidden="true">
        <path className="ink" d="M104 292h14v24h-14zM122 292h14v24h-14z" />
        <path className="ink" d="M98 318q6-6 20-2v8H98zM122 316q14-4 20 2v6h-20z" />
        <path className="ink" d="M92 296c-4-22-2-44 8-62h40c10 18 12 40 8 62z" />
        <path className="gi" d="M96 292c-3-20-1-38 6-50h36c7 12 9 30 6 50z" />
        <rect className="sash" x="99" y="262" width="40" height="9" rx="2" />
        <path className="sash" d="M136 266l16 22-9 3-12-20z" />
        <path className="ink" d="M100 242l-30-34a9 9 0 0 1 13-12l26 24zM140 242l26-30c5-6 14-1 12 6l-2 14c-1 5-4 9-8 12l-16 14z" />
        <circle className="skin" cx="76" cy="196" r="12" />
        <circle className="skin" cx="170" cy="204" r="11" />
        <circle className="skin" cx="120" cy="142" r="44" />
        <path className="ink" d="M74 138c-6-22 6-50 24-58l-4-26 20 18 6-30 12 28 20-24-2 30 24 6-16 14c8 8 10 22 6 34-4-18-14-28-30-30-18-2-36 6-60 38z" />
        <path className="sash" d="M77 130h86v14H77z" />
        <path className="sash" d="M163 134l32-12 6 10-30 20zM163 138l30 16-4 10-32-12z" />
        <path className="ink" d="M92 150l14 5M148 150l-14 5" />
        <path className="brow" d="M88 158l16 4M152 158l-16 4" />
        <circle className="ink" cx="102" cy="164" r="4.500" /><circle className="ink" cx="138" cy="164" r="4.500" />
        <path className="mouth" d="M108 178q12 12 24 0z" />
      </g>
    </svg>
  )
}

/* ---------- stage ladder with tap/hover/focus tooltips ---------- */
function Ladder({ milestones, stage }) {
  const [tip, setTip] = useState(null)
  const box = useRef(null)
  const id = useId()
  useEffect(() => {
    if (tip == null) return
    const off = () => setTip(null)
    const key = (e) => e.key === 'Escape' && off()
    const away = (e) => !e.target.closest?.('.rung') && off()
    document.addEventListener('keydown', key); document.addEventListener('pointerdown', away)
    return () => { document.removeEventListener('keydown', key); document.removeEventListener('pointerdown', away) }
  }, [tip])
  const show = (i, el) => { const b = box.current; setTip({ i, x: el.offsetLeft + el.offsetWidth / 2, y: el.offsetTop, fx: (el.offsetLeft + el.offsetWidth / 2) / b.offsetWidth }) }
  const m = tip && milestones[tip.i]
  return (
    <div className="ladder" ref={box}>
      <ol className="rungs">
        {milestones.map((x, i) => {
          const cls = x.reached ? 'got' : i === stage ? 'next' : 'lock'
          return (
            <li key={x.amount}>
              <button type="button" className={`rung ${cls}`} aria-describedby={tip?.i === i ? id : undefined}
                onPointerEnter={(e) => e.pointerType === 'mouse' && show(i, e.currentTarget)} onPointerLeave={(e) => e.pointerType === 'mouse' && setTip(null)}
                onFocus={(e) => show(i, e.currentTarget)} onBlur={() => setTip(null)} onClick={(e) => show(i, e.currentTarget)}>
                <span className="rung-n"><Icon n={x.reached ? 'check' : i === stage ? 'bolt' : 'lock'} size={14} /> Stage {i + 1}</span>
                <b>{STAGES[i]}</b>
                <small>{short(x.amount)} · {x.reached ? 'REACHED' : i === stage ? 'NEXT' : 'LOCKED'}</small>
              </button>
            </li>
          )
        })}
      </ol>
      {tip && (
        <div id={id} role="tooltip" className="tip" style={{ left: tip.x, top: tip.y, ...popXY(tip.fx, 0.5) }}>
          <b>Stage {tip.i + 1}: {STAGES[tip.i]}</b>
          <span>Power threshold {money(m.amount, false)}</span>
          <span>{m.reached ? `Reached ${m.date ? fmtDate(m.date) : ''}` : tip.i === stage ? 'The very next breakthrough' : 'Locked. Train harder.'}</span>
        </div>
      )}
    </div>
  )
}

/* ---------- forms ---------- */
function SnapForm({ m, label, cta = 'Log reading', id }) {
  const [date, setDate] = useState(today())
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    const n = Number(amount)
    if (amount.trim() === '' || !Number.isFinite(n)) return
    setBusy(true)
    const r = await m.snap.add({ date, amount: n, note: note.trim() || undefined })
    setBusy(false)
    if (r) { setAmount(''); setNote('') }
  }
  return (
    <form className="form" onSubmit={submit}>
      <label>Date<input type="date" value={date} onChange={(e) => setDate(e.target.value)} required aria-label={`${id} date`} /></label>
      <label>{label}<input type="number" step="any" inputMode="decimal" placeholder="e.g. 75000" value={amount} onChange={(e) => setAmount(e.target.value)} required aria-label={label} /></label>
      <label>Note<input type="text" maxLength={120} placeholder="optional" value={note} onChange={(e) => setNote(e.target.value)} aria-label={`${id} note`} /></label>
      <button type="submit" className="btn go" disabled={busy}><Icon n="bolt" size={16} /> {cta}</button>
    </form>
  )
}

/* ---------- technique card with charging meter + editor ---------- */
function Meter({ value, done, cat, label }) {
  return (
    <div className={`meter c-${cat} ${done ? 'full' : ''}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={done ? 100 : value} aria-label={label}>
      <span className="fill" style={{ width: `${done ? 100 : value}%` }} />
      <span className="ticks" aria-hidden="true" />
    </div>
  )
}

function Technique({ g, m, onWin, onEdit }) {
  const [open, setOpen] = useState(false)
  const [title, setTitle] = useState(g.title)
  const [notes, setNotes] = useState(g.notes || '')
  const [prog, setProg] = useState(g.progress)
  const editBtn = useRef(null)
  const eid = useId()
  const d = DISCIPLINES[g.category]
  const due = dueInfo(g, today())
  const done = !!g.done
  useEffect(() => { setTitle(g.title); setNotes(g.notes || ''); setProg(g.progress) }, [g.title, g.notes, g.progress])

  const toggle = async () => { const r = await m.goal.toggle(g); if (r && !done) onWin('MASTERED!') }
  const saveTitle = () => { const t = title.trim(); if (!t) setTitle(g.title); else if (t !== g.title) m.goal.patch(g.id, { title: t }) }
  const saveProg = () => { if (prog !== g.progress) m.goal.patch(g.id, { progress: prog }) }
  const flip = (v) => { setOpen(v); onEdit?.(v ? g.id : null) }
  const close = () => { flip(false); editBtn.current?.focus() }
  const del = () => { if (confirm(`Delete the technique "${g.title}"? This cannot be undone.`)) m.goal.remove(g.id) }

  return (
    <li onKeyDown={(e) => { if (open && e.key === 'Escape') { e.stopPropagation(); close() } }} className={`tech c-${g.category} ${done ? 'done' : ''} ${due.kind === 'late' ? 'late' : ''} ${open ? 'open' : ''}`}>
      <div className="tech-row">
        <button type="button" className="tick" aria-pressed={done} aria-label={`${done ? 'Unmark' : 'Master'} ${g.title}`} onClick={toggle}>
          <Icon n={done ? 'check' : 'bolt'} size={16} />
        </button>
        <div className="tech-main">
          <h4>{g.title}</h4>
          <div className="tags">
            <span className={`cat c-${g.category}`}><Icon n={d.glyph} size={13} /> {d.name} · {d.plain}</span>
            <span className={`due ${due.kind}`}>{due.kind === 'late' && <Icon n="warn" size={13} />} {due.text}</span>
          </div>
        </div>
        <div className="tech-meter">
          <Meter value={g.progress} done={done} cat={g.category} label={`${g.title} mastery`} />
          <span className="charge">{done ? <><Icon n="star" size={12} /> MASTERED</> : <>{charge(g.progress, done)} {g.progress}%</>}</span>
        </div>
        <button type="button" ref={editBtn} className="btn sm" aria-expanded={open} aria-controls={eid} aria-label={`${open ? 'Close editor for' : 'Edit'} ${g.title}`} onClick={() => flip(!open)}>
          <Icon n={open ? 'x' : 'pen'} size={15} /> {open ? 'Close' : 'Edit'}
        </button>
      </div>
      {open && (
        <div className="editor" id={eid} role="group" aria-label={`Edit ${g.title}`}>
          <label className="wide">Technique name
            <input type="text" value={title} maxLength={140} aria-label="Technique name" onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
          </label>
          <fieldset className="wide"><legend>Discipline</legend>
            <div className="seg" role="radiogroup" aria-label="Discipline">
              {KEYS.map((k) => (
                <button key={k} type="button" role="radio" aria-checked={g.category === k} className={`segb c-${k}`} onClick={() => g.category !== k && m.goal.patch(g.id, { category: k })}>
                  <Icon n={DISCIPLINES[k].glyph} size={14} /> {DISCIPLINES[k].name} · {DISCIPLINES[k].plain}
                </button>
              ))}
            </div>
          </fieldset>
          <label className="wide">Mastery <b>{prog}%</b>
            <input type="range" min="0" max="100" step="1" value={prog} aria-label="Mastery progress" className={`c-${g.category}`} style={{ '--v': `${prog}%` }}
              onChange={(e) => setProg(+e.target.value)} onPointerUp={saveProg} onKeyUp={saveProg} onBlur={saveProg} />
          </label>
          <label>Due date
            <span className="inline"><input type="date" value={g.due || ''} aria-label="Due date" onChange={(e) => m.goal.patch(g.id, { due: e.target.value || null })} />
              {g.due && <button type="button" className="btn sm" onClick={() => m.goal.patch(g.id, { due: null })}>Clear</button>}</span>
          </label>
          <label className="wide">Notes
            <textarea rows="3" value={notes} aria-label="Notes" maxLength={2000} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (g.notes || '') && m.goal.patch(g.id, { notes })} />
          </label>
          <div className="row-actions wide">
            <button type="button" className="btn go" onClick={toggle}><Icon n={done ? 'x' : 'bolt'} size={16} /> {done ? 'Unmaster' : 'Mark mastered'}</button>
            <button type="button" className="btn danger" onClick={del}><Icon n="trash" size={16} /> Delete technique</button>
            <button type="button" className="btn" onClick={close}>Done editing</button>
          </div>
        </div>
      )}
    </li>
  )
}

const Techniques = ({ list, m, onWin, empty, onEdit }) =>
  list.length ? <ul className="techs">{list.map((g) => <Technique key={g.id} g={g} m={m} onWin={onWin} onEdit={onEdit} />)}</ul> : <p className="none">{empty}</p>

/* ---------- screens ---------- */
function Chapter({ m, go, onWin }) {
  const { latest, countdown: c, progress, pace, requiredGrowth, categories, milestones, upNext } = m
  const stage = stageOf(milestones)
  const mo = momentum(pace)
  if (!latest) {
    return (
      <div className="page">
        <Panel shape={0} className="hero-pn span12 empty-pn">
          <Ht className="br" />
          <div className="hero-fig"><Hero stage={0} /></div>
          <div className="hero-copy">
            <p className="kicker">Chapter 1</p>
            <h2 className="big">Every legend<br />starts at <em>zero</em>.</h2>
            <p>The protagonist has no power reading yet. Log your first net worth snapshot to begin the arc toward {money(MISSION.target)} by {MISSION.deadline.slice(0, 4)}.</p>
            <SnapForm m={m} label="Net worth today" id="First" cta="Begin the arc" />
          </div>
          <Sfx className="s1">GO!</Sfx>
        </Panel>
        <Panel shape={1} tone="spot" className="span6"><p className="kicker">The Final Tournament — {MISSION.year}</p><p className="days"><b>{c.days.toLocaleString()}</b> days</p><p>{c.years} years and {c.restDays} days to prepare.</p></Panel>
        <Panel shape={2} className="span6"><p className="kicker">Training disciplines</p>
          <div className="mini-disc">{KEYS.map((k) => <button key={k} type="button" className={`btn c-${k}`} onClick={() => go(k)}><Icon n={DISCIPLINES[k].glyph} size={16} /> {DISCIPLINES[k].name} · {DISCIPLINES[k].plain}</button>)}</div>
        </Panel>
      </div>
    )
  }
  return (
    <div className="page">
      <Panel shape={0} className="hero-pn span8">
        <Ht className="br" /><span className="lines" aria-hidden="true" />
        <div className="hero-fig"><Hero stage={stage} /></div>
        <div className="hero-copy">
          <p className="kicker">The Protagonist · Power Stage {stage} of 8</p>
          <h2 className="stage">{stageName(stage)}</h2>
          <p className="power" aria-label={`Net worth ${money(latest.amount, false)}`}>{money(latest.amount, false)}</p>
          <div className="gauge" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 1000) / 10} aria-label={`Progress to ${money(MISSION.target)}`}>
            <span style={{ width: `${Math.max(progress * 100, 0.8)}%` }} />
          </div>
          <p className="sub">{pct(progress)} of the way to <b>Limit Break</b> at {money(MISSION.target)}</p>
          <p className="shn-sr">The Protagonist is at power stage {stage} of 8, {stageName(stage)}. {stage < 8 ? `Next stage ${STAGES[stage]} at ${money(milestones[stage].amount, false)}.` : 'Limit Break achieved.'} Last reading {fmtDate(latest.date)}.</p>
        </div>
        <Sfx className="s1">DOOM</Sfx>
      </Panel>
      <div className="stack span4">
        <Panel shape={1} tone="spot" className="tourney">
          <Sfx className="s2">WHOOSH</Sfx>
          <p className="kicker">The Final Tournament — {MISSION.year}</p>
          <p className="days"><b>{c.days.toLocaleString()}</b> <span>days left</span></p>
          <p className="small">{c.years} years, {c.restDays} days until {fmtDate(MISSION.deadline)}</p>
        </Panel>
        <Panel shape={2} className={`mom ${mo.key}`}>
          <p className="kicker">Momentum</p>
          <p className="mo-word"><Icon n={mo.glyph} size={26} /> {mo.label}</p>
          <p className="small">{mo.text}{pace.diff != null && <> ({pace.diff >= 0 ? '+' : '-'}{money(Math.abs(pace.diff))} vs pace)</>}</p>
          <p className="small">Required power-up: <b>{requiredGrowth == null ? 'n/a' : `${pct(requiredGrowth)} per year`}</b></p>
        </Panel>
      </div>
      <Panel shape={3} className="span12 ladder-pn">
        <h3 className="h">Power stages <span>Eight breakthroughs from First Steps to Limit Break</span></h3>
        <Ladder milestones={milestones} stage={stage} />
      </Panel>
      {KEYS.map((k, i) => {
        const x = categories[k], d = DISCIPLINES[k]
        return (
          <Panel key={k} shape={i + 1} className={`span4 disc c-${k}`}>
            <Sfx className="s3">{d.sfx}</Sfx>
            <p className="kicker"><Icon n={d.glyph} size={15} /> {d.plain} · {d.sub}</p>
            <h3 className="disc-name">{d.name}</h3>
            <Meter value={x.avgProgress} cat={k} label={`${d.name} average mastery`} />
            <p className="small">{x.avgProgress}% average · {x.done} of {x.total} mastered · {x.open} in training</p>
            <button type="button" className="btn" onClick={() => go(k)}>Enter the dojo <Icon n="up" size={14} /></button>
          </Panel>
        )
      })}
      <Panel shape={0} className="span12">
        <h3 className="h">Techniques up next <span>Soonest deadline first</span></h3>
        <Techniques list={upNext} m={m} onWin={onWin} empty="No techniques in training. Open a dojo and learn one." />
      </Panel>
    </div>
  )
}

function Dojo({ k, m, onWin }) {
  const d = DISCIPLINES[k], cat = m.categories[k]
  const [view, setView] = useState('active')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const [pin, setPin] = useState(null) // the technique being edited stays listed even if a change moves it elsewhere
  const list = m.goals.filter((g) => g.id === pin || (g.category === k && (view === 'done' ? !!g.done : !g.done)))
  const add = async (e) => {
    e.preventDefault()
    const t = title.trim(); if (!t) return
    const r = await m.goal.add({ title: t, category: k, ...(due ? { due } : {}) })
    if (r) { setTitle(''); setDue('') }
  }
  return (
    <div className="page">
      <Panel shape={0} className={`span12 dojo-head c-${k}`}>
        <Sfx className="s1">{d.sfx}</Sfx><Ht className="br" />
        <p className="kicker"><Icon n={d.glyph} size={16} /> {d.plain} · {d.sub}</p>
        <h2 className="big">{d.name} <small>discipline</small></h2>
        <Meter value={cat.avgProgress} cat={k} label={`${d.name} average mastery`} />
        <p className="small">{cat.avgProgress}% average mastery · {cat.done} of {cat.total} techniques mastered · {cat.open} in training</p>
      </Panel>
      <Panel shape={2} className="span12">
        <div className="toolbar">
          <div className="seg" role="radiogroup" aria-label="Filter techniques">
            {[['active', 'In training'], ['done', 'Mastered']].map(([v, l]) => <button key={v} type="button" role="radio" aria-checked={view === v} className="segb" onClick={() => setView(v)}>{l}</button>)}
          </div>
        </div>
        <form className="add" onSubmit={add}>
          <label>New technique<input type="text" value={title} maxLength={140} placeholder={`Name a ${d.name.toLowerCase()} technique`} aria-label="New technique" onChange={(e) => setTitle(e.target.value)} /></label>
          <label>Due (optional)<input type="date" value={due} aria-label="New technique due date" onChange={(e) => setDue(e.target.value)} /></label>
          <button type="submit" className="btn go" disabled={!title.trim()}><Icon n="plus" size={16} /> Add technique</button>
        </form>
        <Techniques list={list} m={m} onWin={onWin} onEdit={setPin} empty={view === 'done' ? 'Nothing mastered yet. Your first MASTERED! shout is waiting.' : 'No techniques in training here. Add one above.'} />
      </Panel>
    </div>
  )
}

function Recap({ m, onWin }) {
  const { overdue, stalled, almost, recent } = m
  const blocks = [
    ['Overdue', 'KRAK!', overdue, 'Deadlines that cracked. Nothing overdue. Clean sheet.', 'Past their deadline'],
    ['Stalled', 'ZZZ', stalled, `Nothing stalled. Every technique moved in the last ${STALE_DAYS} days.`, `Untouched for ${STALE_DAYS}+ days`],
    ['Almost there', 'ZING', almost, 'No technique at 75% yet.', 'At 75% or more, one push away'],
    ['Recent wins', 'BOOM', recent, 'No wins in the last 30 days. The next one is yours.', 'Mastered in the last 30 days'],
  ]
  return (
    <div className="page">
      <Panel shape={0} className="span12 dojo-head">
        <Sfx className="s1">PREVIOUSLY</Sfx><Ht className="br" />
        <p className="kicker">Recap page</p>
        <h2 className="big">Previously on <em>{MISSION.name}</em>…</h2>
      </Panel>
      {blocks.map(([name, sfx, list, empty, hint], i) => (
        <Panel key={name} shape={i + 1} className={`span6 recap r-${name.split(' ')[0].toLowerCase()}`}>
          <Sfx className="s3">{sfx}</Sfx>
          <h3 className="h">{name} <span>{list.length} · {hint}</span></h3>
          <Techniques list={list} m={m} onWin={onWin} empty={empty} />
        </Panel>
      ))}
    </div>
  )
}

function Readings({ m }) {
  const rows = [...m.snaps].reverse()
  const del = (s) => { if (confirm(`Delete the reading from ${fmtDate(s.date)} (${money(s.amount, false)})?`)) m.snap.remove(s.id) }
  return (
    <div className="page">
      <Panel shape={0} className="span12 dojo-head">
        <Sfx className="s1">THUD</Sfx><Ht className="br" />
        <p className="kicker">Scouting log</p>
        <h2 className="big">Power <em>Readings</em></h2>
      </Panel>
      <Panel shape={1} className="span12">
        <h3 className="h">Log a new reading <span>Net worth on a date</span></h3>
        <SnapForm m={m} label="Net worth in USD" id="Reading" />
      </Panel>
      <Panel shape={2} className="span12 chart-pn">
        <h3 className="h">Power curve <span>Your readings against the required pace</span></h3>
        <WealthChart snaps={m.snaps} />
      </Panel>
      <Panel shape={3} className="span12">
        <h3 className="h">Scouting table <span>{rows.length} readings, newest first</span></h3>
        {rows.length ? (
          <div className="tablewrap">
            <table>
              <thead><tr><th scope="col">Date</th><th scope="col">Power reading</th><th scope="col">Stage note</th><th scope="col"><span className="shn-sr">Actions</span></th></tr></thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td>{fmtDate(s.date)}</td><td className="num">{money(s.amount, false)}</td><td>{s.note || <span className="dim">·</span>}</td>
                    <td><button type="button" className="btn sm danger" aria-label={`Delete reading ${fmtDate(s.date)}`} onClick={() => del(s)}><Icon n="trash" size={14} /> Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="none">No readings yet. Log the first one above.</p>}
      </Panel>
    </div>
  )
}

/* ---------- impact frame (celebration), skipped under reduced motion ---------- */
const Impact = ({ fx, onEnd }) => (
  <div className={`impact ${fx.big ? 'big' : ''}`} aria-hidden="true" onAnimationEnd={(e) => e.target === e.currentTarget && onEnd()}>
    <span className="im-lines" /><span className="im-burst" /><span className="im-text">{fx.text}</span>
  </div>
)

const NAV = [
  ['chapter', 'The Hero', 'Dashboard'], ['learn', 'Mind', 'Learn'], ['apply', 'Body', 'Apply'], ['side', 'Spirit', 'Side Quests'], ['recap', 'Previously on…', 'Review'], ['readings', 'Power Readings', 'Wealth'], ['books', 'Training Scrolls', 'Reading'],
]
const BOOK_LABELS = { eyebrow: 'Required reading', title: 'Training Scrolls', sub: 'Study them in this order. Each scroll sharpens a different part of your training.', add: 'Add a scroll', queue: 'Study order', next: 'Study next', finished: 'Mastered scrolls', empty: 'No scrolls yet. Add the first one above.', noneFinished: 'No scroll mastered yet.' }

export default function Shonen({ m }) {
  const [view, setView] = useState('chapter')
  const [fx, setFx] = useState(null)
  const seq = useRef(0)
  const win = (text, big) => { if (reduced()) return; setFx({ text, big, n: ++seq.current }) }

  // Easter egg: tap L three times.
  useEffect(() => {
    let n = 0, t
    const key = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) || e.target.isContentEditable) return
      if (e.key.toLowerCase() !== 'l') { n = 0; return }
      clearTimeout(t); t = setTimeout(() => { n = 0 }, 1200)
      if (++n >= 3) { n = 0; win('LIMIT BREAK!', true) }
    }
    window.addEventListener('keydown', key)
    return () => { window.removeEventListener('keydown', key); clearTimeout(t) }
  }, [])

  if (!m.loaded) return <div className="skin-shonen"><p className="loading" role="status">Turning the page…</p></div>
  const counts = { learn: m.categories.learn.open, apply: m.categories.apply.open, side: m.categories.side.open, recap: m.overdue.length + m.stalled.length }
  return (
    <div className="skin-shonen">
      <header className="mast">
        <div className="logo"><span className="vol">Vol. 1 · Training Arc</span><h1><b>{MISSION.name}</b></h1></div>
        <nav aria-label="Chapters">
          {NAV.map(([k, name, plain], i) => (
            <button key={k} type="button" className="navb" aria-current={view === k ? 'page' : undefined} onClick={() => { setView(k); window.scrollTo?.({ top: 0 }) }}>
              <span className="ch">Ch.{i + 1}</span><b>{name}</b><small>{plain}{counts[k] ? ` · ${counts[k]}` : ''}</small>
            </button>
          ))}
        </nav>
      </header>
      {m.error && (
        <div className="error" role="alert"><Icon n="warn" size={18} /> <span>{m.error}</span> <button type="button" className="btn sm" onClick={m.clearError}>Dismiss</button></div>
      )}
      <main>
        {view === 'chapter' && <Chapter m={m} go={setView} onWin={win} />}
        {KEYS.includes(view) && <Dojo key={view} k={view} m={m} onWin={win} />}
        {view === 'recap' && <Recap m={m} onWin={win} />}
        {view === 'readings' && <Readings m={m} />}
        {view === 'books' && <Books m={m} labels={BOOK_LABELS} />}
      </main>
      {fx && <Impact key={fx.n} fx={fx} onEnd={() => setFx(null)} />}
    </div>
  )
}
