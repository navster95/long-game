import { useEffect, useRef, useState } from 'react'
import { MISSION, money, pct, date as fmtDate } from '../../mission.js'
import { today, short, STALE_DAYS, FLOOR } from '../../derive.js'
import WealthChart from '../../WealthChart.jsx'
import { HERO, BOSS, STAGE_ICONS } from './sprites.js'
import { youPower, bossHp, superMeter, stageList, hits, finishCall, comboRank, scoreDate, rankLabel, scoreDigits, board, codeStep, SECRET } from './fighter.js'
import Books from '../../Books.jsx'
import './fighter.css'

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const isOverdue = (g) => !g.done && g.due && g.due < today()
const daysLate = (g) => Math.max(1, Math.round((new Date(`${today()}T00:00`) - new Date(`${g.due}T00:00`)) / 86_400_000))

const P = (d) => <path d={d} />
const ICONS = {
  plus: P('M12 5v14M5 12h14'),
  book: P('M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3zM5 17a3 3 0 0 1 3-3h11M9 8h6'),
  trash: P('M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5'),
  pencil: P('M4 20l1-4L16 5l3 3L8 19zM14 7l3 3'),
  close: P('M6 6l12 12M18 6L6 18'),
  check: P('M5 12.500l4.500 4.500L19 7.500'),
  hourglass: P('M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9'),
  zzz: P('M5 5h6l-6 7h6M13 12h5l-5 6h5'),
  bolt: P('M13 2L5 14h6l-1 8 8-12h-6z'),
  trophy: P('M7 4h10v5a5 5 0 0 1-10 0zM7 6H4v2a3 3 0 0 0 3 3M17 6h3v2a3 3 0 0 1-3 3M12 14v4M8 21h8M9 18h6'),
  coin: <><circle cx="12" cy="12" r="8.500" /><path d="M9.500 9.500c.6-1.400 4.200-1.400 4.800.3s-4.800 1.600-4.800 3.600 4 2 4.900.6M12 6.500v1.400M12 16.100v1.400" /></>,
  fist: P('M6 11V7a2 2 0 0 1 4 0 2 2 0 0 1 4 0 2 2 0 0 1 4 0v7a6 6 0 0 1-6 6h-1a6 6 0 0 1-5-3l-2-3a2 2 0 0 1 3-2z'),
  brain: P('M12 4v16M8 6a3 3 0 0 0-3 3 3 3 0 0 0-1 5 3 3 0 0 0 4 4M16 6a3 3 0 0 1 3 3 3 3 0 0 1 1 5 3 3 0 0 1-4 4'),
  star: P('M12 3l2.600 5.600 6.100.700-4.500 4.200 1.200 6L12 16.500 6.600 19.500l1.200-6L3.300 9.300l6.100-.7z'),
  vs: P('M3 5l5 14 5-14M16 5h5M16 12h5M16 19h5'),
}
const Ic = ({ n, size = 18, className }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.600" strokeLinecap="square" strokeLinejoin="miter" aria-hidden="true">{ICONS[n]}</svg>
)

// ASCII bitmap -> crisp SVG rects (runs merged per row).
function Sprite({ rows, className }) {
  const w = rows[0].length
  const rects = []
  rows.forEach((r, y) => {
    for (let x = 0; x < w;) {
      const c = r[x]
      if (c === '.') { x++; continue }
      let n = 1
      while (r[x + n] === c) n++
      rects.push(<rect key={`${x}-${y}`} className={`s-${c}`} x={x} y={y} width={n} height={1} />)
      x += n
    }
  })
  return <svg className={className} viewBox={`0 0 ${w} ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true" focusable="false">{rects}</svg>
}

const MOVES = {
  learn: { plain: 'Learn', move: 'Technique', icon: 'brain', no: '1', blurb: 'Study the frame data. Learn the fundamentals.' },
  apply: { plain: 'Apply', move: 'Power', icon: 'fist', no: '2', blurb: 'Land the heavy hits that actually move the needle.' },
  side: { plain: 'Side Quests', move: 'Special', icon: 'star', no: '3', blurb: 'Fancy inputs, wild detours. Big style points.' },
}
const VIEWS = [['fight', 'FIGHT', 'vs'], ['moves', 'MOVES', 'fist'], ['continue', 'CONTINUE?', 'hourglass'], ['scores', 'HIGH SCORES', 'trophy'], ['books', 'MANUALS', 'book']]
const BOOK_LABELS = { eyebrow: '★ TRAINING MANUALS ★', title: 'Move List', sub: 'Read in this order to learn the next big move. Each manual feeds the skill it is tagged with.', add: 'Add a manual', queue: 'Study order', next: 'Study next', finished: 'Mastered', empty: 'The shelf is empty. Add your first manual above.', emptyFilter: 'No manuals for this skill.', noneFinished: 'No manuals mastered yet. Round one!' }

const CatChip = ({ cat }) => <span className={`chip c-${cat}`}><Ic n={MOVES[cat].icon} size={14} />{MOVES[cat].move}<small>{MOVES[cat].plain}</small></span>
const TimeOver = ({ g }) => <span className="stamp over"><Ic n="hourglass" size={14} />TIME OVER<small>{daysLate(g)}d late</small></span>

function Panel({ title, tag, className = '', children, ...rest }) {
  return (
    <section className={`panel ${className}`} {...rest}>
      <header className="panel-h"><h2>{title}</h2>{tag}</header>
      {children}
    </section>
  )
}

/* ---------- health bars + round timer ---------- */
function Bar({ side, label, frac, value, sub, name }) {
  const p = Math.round(frac * 100)
  return (
    <div className={`hp ${side}`}>
      <div className="hp-top"><b>{label}</b><span>{value}</span></div>
      <div className="hp-bar" role="progressbar" aria-label={name} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-valuetext={`${p}%. ${sub}`}>
        <i className="hp-fill" style={{ '--f': frac }} />
        <i className="hp-notches" aria-hidden="true" />
      </div>
      <p className="hp-sub">{sub}</p>
    </div>
  )
}

function Round({ days, years, restDays }) {
  const digits = String(days).padStart(4, '0')
  return (
    <div className="round">
      <p className="round-l">ROUND {MISSION.year}</p>
      <div className="digits" aria-hidden="true">{[...digits].map((d, i) => <span key={i}>{d}</span>)}</div>
      <p className="round-u" aria-hidden="true">DAYS LEFT</p>
      <p className="round-s">{years} yr {restDays} d on the clock</p>
    </div>
  )
}

function Arena({ m, snap }) {
  const { latest, progress } = m
  const [start, setStart] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const n = Number(start)
    if (start === '' || !(n > 0)) return
    snap.add({ date: today(), amount: n })
    setStart('')
  }
  const ko = progress >= 1
  return (
    <>
    <div className="arena">
      <div className="sky" aria-hidden="true">{[8, 22, 37, 55, 71, 88].map((x, i) => <i key={i} style={{ left: `${x}%`, top: `${6 + ((i * 17) % 30)}%` }} />)}<span className="moon" /></div>
      <div className="skyline" aria-hidden="true">
        {[26, 40, 22, 54, 34, 46, 28, 60, 36, 24, 48].map((h, i) => <i key={i} style={{ height: `${h}%` }} />)}
      </div>
      <div className="fighter you-s"><Sprite rows={HERO} className="spr hero" /><span className="nm">YOU</span></div>
      <div className="vs-mark" aria-hidden="true"><b>VS</b></div>
      <div className={`fighter boss-s ${ko ? 'ko' : ''}`}><Sprite rows={BOSS} className="spr boss" /><span className="nm">TITAN {MISSION.year}</span></div>
      <div className="floor" aria-hidden="true" />
      {ko && <div className="ko-banner" aria-hidden="true">K.O.</div>}
    </div>
    {!latest && (
        <form className="coin" onSubmit={submit}>
          <p className="coin-t"><span aria-hidden="true" className="blink">INSERT COIN</span><span className="sr">Insert coin.</span></p>
          <label htmlFor="fgt-first">Enter your starting net worth to press START</label>
          <div className="coin-row">
            <span aria-hidden="true" className="dollar">{MISSION.symbol}</span>
            <input id="fgt-first" type="number" step="any" min="0" inputMode="decimal" placeholder="0" aria-label={`Net worth today in ${MISSION.currency}`} value={start} onChange={(e) => setStart(e.target.value)} />
            <button className="btn go" type="submit"><Ic n="coin" size={16} />START</button>
          </div>
        </form>
      )}
    </>
  )
}

function VsScreen({ m, snap }) {
  const { latest, progress, countdown: cd } = m
  const amt = latest?.amount || 0
  const power = youPower(amt)
  const boss = bossHp(amt)
  const togo = Math.max(0, MISSION.target - amt)
  const summary = `Versus screen. You against the ${MISSION.year} titan. ${latest ? `Your net worth is ${money(amt, false)}, ${pct(progress)} of the ${money(MISSION.target)} target. On a log scale from ${short(FLOOR)} that is ${Math.round(power * 100)} percent power, leaving the boss at ${Math.round(boss * 100)} percent health, with ${money(togo, false)} still to go.` : 'No net worth logged yet. Insert coin by entering your starting net worth.'} Round ${MISSION.year} timer: ${cd.days.toLocaleString()} days, which is ${cd.years} years and ${cd.restDays} days.`
  return (
    <figure className="vs" aria-label={`Versus screen: ${latest ? `${money(amt, false)} of ${money(MISSION.target)}` : 'insert coin'}`}>
      <figcaption className="sr">{summary}</figcaption>
      <div className="hud">
        <Bar side="l" label="P1 · YOU" name="Your power" frac={power} value={latest ? money(amt, false) : money(0)} sub={`Log scale ${short(FLOOR)} to ${short(MISSION.target)}`} />
        <Round {...cd} />
        <Bar side="r" label={`${MISSION.year} · TITAN`} name="Boss health" frac={boss} value={`${money(togo)} to go`} sub={boss <= 0 ? 'DEFEATED' : 'Deplete the boss'} />
      </div>
      <Arena m={m} snap={snap} />
    </figure>
  )
}

function SuperMeter({ pace }) {
  const s = superMeter(pace)
  const line = pace.status === 'none' ? 'Log a snapshot to start charging the meter.'
    : pace.status === 'baseline' ? 'Starting point set. The meter charges as time passes.'
    : pace.diff >= 0 ? `${short(pace.diff)} ahead of the required pace. Unleash it.` : `${short(-pace.diff)} behind the required pace. Keep landing hits.`
  return (
    <div className={`super s-${s.key}`}>
      <div className="super-h"><b>PACE</b><span className="super-w"><span aria-hidden="true">{s.glyph}</span> {s.label}</span></div>
      <div className="super-bar" role="meter" aria-label="Super meter, pace status" aria-valuemin={0} aria-valuemax={3} aria-valuenow={s.level} aria-valuetext={`${s.label}. ${line}`}>
        {['LOW', 'CHARGING', 'MAX'].map((w, i) => <i key={w} className={i < s.level ? 'lit' : ''}><span aria-hidden="true">{w}</span></i>)}
      </div>
      <p>{line}</p>
    </div>
  )
}

function Ladder({ m }) {
  const list = stageList(m.milestones, m.latest)
  const cleared = list.filter((x) => x.reached).length
  return (
    <Panel title="Stage select" className="ladder" tag={<span className="tag" aria-label={`${cleared} of ${list.length} stages cleared`}>{cleared}/{list.length} CLEAR</span>}>
      <ol className="stages">
        {[...list].reverse().map((x) => (
          <li key={x.amount} className={`stage ${x.reached ? 'clear' : ''} ${x.current ? 'cur' : ''}`}>
            <span className="st-ico" aria-hidden="true"><Sprite rows={STAGE_ICONS[x.icon]} className="ico" /></span>
            <span className="st-txt"><b>{short(x.amount)}</b><span>{x.name}</span></span>
            <span className="st-state">
              {x.reached ? <span className="stamp clear"><Ic n="check" size={13} />CLEAR<small>{scoreDate(x.date)}</small></span>
                : x.current ? <span className="stamp here"><span aria-hidden="true">▶</span> NEXT FIGHT{x.togo != null && <small>{short(x.togo)} to go</small>}</span>
                : <span className="stamp lock"><span aria-hidden="true">■</span> LOCKED</span>}
            </span>
          </li>
        ))}
      </ol>
    </Panel>
  )
}

function Tick({ g, tick }) {
  return (
    <button type="button" className="tick" role="checkbox" aria-checked={!!g.done} aria-label={`Mark "${g.title}" ${g.done ? 'not done' : 'done'}`} onClick={(e) => tick(g, e.currentTarget)}>
      <Ic n="check" size={20} />
    </button>
  )
}

function Mini({ g, tick, openGoal, note }) {
  const over = isOverdue(g)
  return (
    <li className={`mini-i c-${g.category} ${g.done ? 'done' : ''}`}>
      <Tick g={g} tick={tick} />
      <button type="button" className="mini-b" onClick={(e) => openGoal(g.id, e.currentTarget)} aria-label={`Open move editor for "${g.title}"`}>
        <span className="mini-t">{g.title}</span>
        <span className="mini-m"><CatChip cat={g.category} />
          {over && <TimeOver g={g} />}
          {!over && g.due && <span>Due {fmtDate(g.due)}</span>}
          {note && <span>{note}</span>}
          {!g.done && <span>{hits(g)}/10 hits</span>}
        </span>
      </button>
    </li>
  )
}

function FightView({ m, snap, tick, openGoal, goMoves }) {
  const { requiredGrowth: growth, categories } = m
  return (
    <div className="fight">
      <VsScreen m={m} snap={snap} />
      <div className="cols">
        <Ladder m={m} />
        <div className="stack">
          <Panel title="Super meter" tag={<span className="tag" aria-hidden="true">PACE</span>}><SuperMeter pace={m.pace} /></Panel>
          <Panel title="Power needed" tag={<span className="tag" aria-hidden="true">RATE</span>}>
            <p className="big">{growth != null ? <>{pct(growth)}<small>/yr</small></> : <>N/A</>}</p>
            <p className="muted">{growth != null ? `Growth needed every year to flatten the titan by ${fmtDate(MISSION.deadline)}.` : 'Needs a first snapshot to work out the required growth.'}</p>
          </Panel>
          <Panel title="Next moves" tag={<span className="tag" aria-hidden="true">QUEUE</span>}>
            {m.upNext.length === 0 ? <p className="empty">No open moves. Add one in MOVES.</p> : <ul className="mini">{m.upNext.map((g) => <Mini key={g.id} g={g} tick={tick} openGoal={openGoal} />)}</ul>}
          </Panel>
        </div>
      </div>
      <section aria-labelledby="fgt-sel-h" className="select">
        <h2 id="fgt-sel-h" className="band"><span>Choose your move list</span></h2>
        <ul className="cards">
          {Object.entries(MOVES).map(([k, c]) => {
            const cat = categories[k]
            return (
              <li key={k} className={`card c-${k}`}>
                <div className="card-h"><Ic n={c.icon} size={26} /><div><b>{c.move}</b><small>{c.plain}</small></div><span className="no" aria-hidden="true">{c.no}P</span></div>
                <p className="blurb">{c.blurb}</p>
                <div className="meter" role="progressbar" aria-label={`${c.move} (${c.plain}) average progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={cat.avgProgress} aria-valuetext={`${cat.avgProgress}% average`}>
                  <i style={{ '--f': cat.avgProgress / 100 }} /><b>{cat.avgProgress}%</b>
                </div>
                <p className="count">{cat.done} of {cat.total} mastered · {cat.open} open</p>
                <button type="button" className="btn" onClick={() => goMoves(k)} aria-label={`Open ${c.move} move list, ${c.plain}: ${cat.open} open`}>Open list <Ic n="plus" size={14} /></button>
              </li>
            )
          })}
        </ul>
      </section>
    </div>
  )
}

/* ---------- move list ---------- */
function MovesView({ m, cat, setCat, tick, openGoal, goal }) {
  const [filter, setFilter] = useState('active')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const c = MOVES[cat]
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
      <div className="tabs3" role="tablist" aria-label="Move lists">
        {Object.entries(MOVES).map(([k, x]) => (
          <button key={k} type="button" role="tab" aria-selected={cat === k} className={`ctab c-${k}`} onClick={() => setCat(k)}>
            <Ic n={x.icon} size={22} />
            <span><b>{x.move}</b><small>{x.plain}</small></span>
            <em aria-label={`${m.categories[k].open} open`}>{m.categories[k].open}</em>
          </button>
        ))}
      </div>
      <section className={`sheet c-${cat}`} role="tabpanel" aria-label={`${c.move}, ${c.plain} moves`}>
        <header className="sheet-h">
          <div><p className="kicker">MOVE LIST {c.no} OF 3</p><h2>{c.move}<small> / {c.plain}</small></h2><p className="muted">{m.categories[cat].hint}</p></div>
          <div className="seg" role="radiogroup" aria-label="Show">
            {[['active', 'Active'], ['done', 'Done']].map(([k, l]) => <button key={k} type="button" role="radio" aria-checked={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
          </div>
        </header>
        <form className="add" onSubmit={submit}>
          <input aria-label="New move title" placeholder="Name a new move…" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
          <input type="date" aria-label="New move due date" value={due} onChange={(e) => setDue(e.target.value)} />
          <button className="btn go" type="submit"><Ic n="plus" size={16} />Add move</button>
        </form>
        <ol className="moves">{shown.map((g) => <Move key={g.id} g={g} tick={tick} openGoal={openGoal} />)}</ol>
        {!shown.length && <p className="empty">{filter === 'done' ? 'No moves mastered here yet. Land the first hit.' : 'The move list is blank. Name a move above.'}</p>}
      </section>
    </>
  )
}

function Move({ g, tick, openGoal }) {
  const over = isOverdue(g)
  const h = hits(g)
  return (
    <li className={`move c-${g.category} ${g.done ? 'done' : ''} ${over ? 'over' : ''}`}>
      <Tick g={g} tick={tick} />
      <div className="move-main">
        <h3>{g.title}</h3>
        <div className="move-meta">
          <CatChip cat={g.category} />
          {!!g.done && <span className="stamp clear"><Ic n="check" size={13} />MASTERED</span>}
          {over && <TimeOver g={g} />}
          {g.due && <span className="due">Due {fmtDate(g.due)}</span>}
          {g.notes && <span className="note-p">{g.notes}</span>}
        </div>
        <div className="combo" role="progressbar" aria-label={`Combo meter for "${g.title}"`} aria-valuemin={0} aria-valuemax={10} aria-valuenow={h} aria-valuetext={g.done ? '10 of 10 hits, mastered' : `${h} of 10 hits`}>
          {Array.from({ length: 10 }, (_, i) => <i key={i} className={i < h ? 'on' : ''} />)}
          <b>{h} HIT{h === 1 ? '' : 'S'}</b>
        </div>
      </div>
      <button type="button" className="btn sm" aria-label={`Edit move "${g.title}"`} onClick={(e) => openGoal(g.id, e.currentTarget)}><Ic n="pencil" size={14} />Edit</button>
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
    const f = [...ref.current.querySelectorAll('button, input, textarea, [tabindex="0"]')].filter((x) => !x.disabled)
    const first = f[0], last = f.at(-1)
    if (e.shiftKey && (document.activeElement === first || document.activeElement === ref.current)) { e.preventDefault(); last.focus() }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus() }
  }
  const idc = `fgt-cat-${g.id}`
  return (
    <>
      <div className="scrim" onClick={onClose} aria-hidden="true" />
      <aside className={`editor c-${g.category}`} role="dialog" aria-modal="true" aria-label={`Move editor: ${g.title}`} tabIndex={-1} ref={ref} onKeyDown={keys}>
        <header className="ed-h">
          <p className="kicker">MOVE EDITOR · NO. {String(g.id).padStart(3, '0')}</p>
          <button type="button" className="icon-btn" aria-label="Close move editor" onClick={onClose}><Ic n="close" size={18} /></button>
        </header>
        <div className="ed-state">
          {g.done ? <span className="stamp clear"><Ic n="check" size={13} />MASTERED</span> : isOverdue(g) ? <TimeOver g={g} /> : <span className="stamp here">IN TRAINING</span>}
        </div>
        <label className="f">Move title
          <input aria-label="Move title" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        </label>
        <div className="f">
          <span id={idc}>Move list</span>
          <div className="seg" role="radiogroup" aria-labelledby={idc}>
            {Object.entries(MOVES).map(([k, x]) => (
              <button key={k} type="button" role="radio" aria-checked={g.category === k} onClick={() => k !== g.category && goal.patch(g.id, { category: k })}>{x.move}<small>{x.plain}</small></button>
            ))}
          </div>
        </div>
        <div className="f">
          <label htmlFor={`fgt-due-${g.id}`}>Round timer (due)</label>
          <span className="row">
            <input id={`fgt-due-${g.id}`} type="date" aria-label="Due date" value={g.due || ''} onChange={(e) => goal.patch(g.id, { due: e.target.value || null })} />
            {g.due && <button type="button" className="btn sm" onClick={() => goal.patch(g.id, { due: null })}>Clear</button>}
          </span>
        </div>
        <label className="f">Progress <b className="mono">{progress}% · {Math.floor(progress / 10)} hits</b>
          <input type="range" min="0" max="100" step="5" value={progress} aria-label="Progress" onChange={(e) => setProgress(Number(e.target.value))} onPointerUp={saveProgress} onKeyUp={saveProgress} onBlur={saveProgress} />
        </label>
        <label className="f">Notes
          <textarea aria-label="Notes" rows={4} maxLength={2000} placeholder="Inputs, links, what mastered looks like…" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (g.notes || '') && goal.patch(g.id, { notes })} />
        </label>
        <div className="ed-a">
          <button type="button" className="btn danger" onClick={() => confirm(`Delete the move "${g.title}" for good?`) && (goal.remove(g.id), onClose())}><Ic n="trash" size={16} />Delete move</button>
          <button type="button" className="btn go" onClick={onClose}>Close</button>
        </div>
      </aside>
    </>
  )
}

/* ---------- continue? ---------- */
function Continue({ m, tick, openGoal }) {
  const secs = [
    ['TIME OVER', 'hourglass', 'Past the round timer (overdue)', m.overdue, 'No time over. Every round is on the clock.', 'over'],
    ['IDLE', 'zzz', `Standing still for ${STALE_DAYS}+ days (stalled)`, m.stalled, 'Nobody is idle. Everything is moving.', 'idle'],
    ['FINAL BLOW READY', 'bolt', '75% or more. One more hit to finish (almost there)', m.almost, 'Nothing is close to the finishing blow yet.', 'blow'],
    ['WINS', 'trophy', 'Mastered in the last 30 days (recent wins)', m.recent, 'No wins in the last 30 days. Yet.', 'wins'],
  ]
  return (
    <div className="cont">
      <header className="cont-top">
        <div><p className="kicker">PLAYER 1</p><h2 className="neon">CONTINUE?</h2><p className="muted">What ran out of time, what stopped moving, what is one hit from done, and what you already won.</p></div>
        <span className="cd" aria-hidden="true">9</span>
      </header>
      <div className="reports">
        {secs.map(([t, icon, sub, list, none, k]) => (
          <section key={t} className={`report r-${k}`} aria-label={t}>
            <h3><Ic n={icon} size={22} />{t}<span className="count" aria-label={`${list.length} items`}>{list.length}</span></h3>
            <p className="sub">{sub}</p>
            {list.length ? <ul className="mini">{list.map((g) => <Mini key={g.id} g={g} tick={tick} openGoal={openGoal} note={k === 'idle' ? `Last touched ${fmtDate(g.updated_at.slice(0, 10))}` : k === 'wins' && g.done_at ? `Won ${fmtDate(g.done_at.slice(0, 10))}` : null} />)}</ul> : <p className="empty">{none}</p>}
          </section>
        ))}
      </div>
    </div>
  )
}

/* ---------- high scores ---------- */
function Scores({ m, snap }) {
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
  const rows = board(m.snaps)
  return (
    <div className="scores">
      <section className="entry panel" aria-label="Enter score">
        <header className="panel-h"><h2>Enter your score</h2><span className="tag" aria-hidden="true">NEW ENTRY</span></header>
        <form onSubmit={submit}>
          <label className="f">Date<input type="date" aria-label="Snapshot date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
          <label className="f">Net worth
            <span className="money"><span aria-hidden="true">{MISSION.symbol}</span><input type="number" step="any" min="0" inputMode="decimal" aria-label={`Net worth in ${MISSION.currency}`} placeholder="0" value={amount} onChange={(e) => setAmount(e.target.value)} required /></span>
          </label>
          <label className="f">Note<input aria-label="Note" placeholder="Optional" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <button className="btn go" type="submit"><Ic n="plus" size={16} />Log score</button>
        </form>
      </section>
      <Panel title="Score trajectory" tag={<span className="tag" aria-hidden="true">LOG SCALE</span>} className="chartp"><div className="chart-skin"><WealthChart snaps={m.snaps} /></div></Panel>
      <Panel title="High scores" tag={<span className="tag" aria-label={`${m.snaps.length} entries`}>{m.snaps.length} ENTRIES</span>} className="board">
        {rows.length === 0 ? <p className="empty">No scores yet. Insert coin on the FIGHT screen.</p> : (
          <div className="tw"><table>
            <thead><tr><th scope="col">Rank</th><th scope="col">Date</th><th scope="col" className="r">Score</th><th scope="col">Note</th><th scope="col"><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {rows.map((s, i) => (
                <tr key={s.id} className={i === 0 ? 'top' : ''}>
                  <td className="rk">{rankLabel(i)}</td>
                  <td className="ini">{scoreDate(s.date)}<span className="sr"> ({fmtDate(s.date)})</span></td>
                  <td className="r sc"><span aria-hidden="true">{scoreDigits(s.amount)}</span><span className="sr">{money(s.amount, false)}</span></td>
                  <td className="n">{s.note}</td>
                  <td className="r"><button type="button" className="icon-btn" aria-label={`Delete score ${fmtDate(s.date)}`} onClick={() => confirm(`Delete the score from ${fmtDate(s.date)}?`) && snap.remove(s.id)}><Ic n="trash" size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </Panel>
    </div>
  )
}

/* ---------- root ---------- */
export default function Fighter({ m }) {
  const { goals, goal, snap, error, clearError, loaded } = m
  const [view, setView] = useState('fight')
  const [cat, setCat] = useState('learn')
  const [openId, setOpenId] = useState(null)
  const [fx, setFx] = useState([])
  const [shake, setShake] = useState(false)
  const [swap, setSwap] = useState(false)
  const [toast, setToast] = useState('')
  const opener = useRef(null)
  const combo = m.totals.done

  useEffect(() => {
    let i = 0
    const key = (e) => {
      if (e.target.closest?.('input, textarea, select')) return
      i = codeStep(i, e.key)
      if (i === SECRET.length) {
        i = 0
        setSwap((s) => !s)
        setToast('SECRET FIGHTER UNLOCKED: SHADOW MODE (enter the code again to switch back)')
        setTimeout(() => setToast(''), 3000)
      }
    }
    addEventListener('keydown', key)
    return () => removeEventListener('keydown', key)
  }, [])

  // Finishing a move: hit sparks, PERFECT!/+1 HIT call-out and a short screen shake (<1s). Nothing is rendered under reduced motion.
  const celebrate = (rect, call, n) => {
    if (reduced()) return
    const id = Math.random()
    setShake(true)
    setTimeout(() => setShake(false), 500)
    setFx((f) => [...f, { id, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, call, n }])
    setTimeout(() => setFx((f) => f.filter((x) => x.id !== id)), 950)
  }
  const tick = (g, el) => {
    const rect = el.getBoundingClientRect()
    goal.toggle(g).then((r) => { if (r?.done && !g.done) celebrate(rect, finishCall(g, today()), combo + 1) })
  }
  const patch = (g, body, el) => {
    const rect = el?.getBoundingClientRect()
    return goal.patch(g.id, body).then((r) => { if (r?.done && !g.done && rect) celebrate(rect, finishCall(g, today()), combo + 1) })
  }
  const openGoal = (id, el) => { opener.current = el; setOpenId(id) }
  const closeGoal = () => { setOpenId(null); setTimeout(() => opener.current?.isConnected && opener.current.focus(), 0) }
  const goMoves = (k) => { setCat(k); setView('moves') }
  const open = openId != null ? goals.find((g) => g.id === openId) : null
  useEffect(() => { if (openId != null && loaded && !open) setOpenId(null) }, [openId, loaded, open])

  if (!loaded) return <div className="skin-fighter"><p className="loading">LOADING…</p></div>
  const common = { m, goal, tick, openGoal }

  return (
    <div className={`skin-fighter ${swap ? 'swap' : ''}`}>
      <div className={`cab ${shake ? 'shake' : ''}`}>
        <header className="mast">
          <div className="brand">
            <p className="sub" aria-hidden="true">★ 1 CREDIT ★ ARCADE FIGHTER ★</p>
            <h1><span className="chrome hot">{MISSION.name}</span></h1>
          </div>
          <nav className="nav" aria-label="Sections">
            {VIEWS.map(([k, label, icon]) => (
              <button key={k} type="button" className="navb" aria-current={view === k ? 'page' : undefined} onClick={() => setView(k)}>
                <Ic n={icon} size={18} /><span>{label}</span>
                {k === 'continue' && m.overdue.length > 0 && <em aria-label={`${m.overdue.length} time over`}>{m.overdue.length}</em>}
              </button>
            ))}
          </nav>
          <div className="combo-c" role="status" aria-label={`Combo ${combo} hits, rank ${comboRank(combo)}`}>
            <span key={combo} className="cc-n">{combo}</span>
            <span className="cc-l"><b>HIT COMBO</b><i>RANK {comboRank(combo)}</i></span>
          </div>
        </header>

        {error && <div className="err" role="alert"><Ic n="hourglass" size={16} /> {error} <button type="button" className="btn sm" onClick={clearError}>Dismiss</button></div>}

        <main className="screen">
          {view === 'fight' && <FightView {...common} snap={snap} goMoves={goMoves} />}
          {view === 'moves' && <MovesView {...common} cat={cat} setCat={setCat} />}
          {view === 'continue' && <Continue {...common} />}
          {view === 'scores' && <Scores m={m} snap={snap} />}
          {view === 'books' && <Books m={m} labels={BOOK_LABELS} />}
        </main>
      </div>

      {open && <Editor g={open} patch={patch} goal={goal} onClose={closeGoal} />}
      {toast && <p className="toast" role="status">{toast}</p>}

      <div className="fx-layer" aria-hidden="true">
        {fx.map((b) => (
          <div key={b.id} className="fgt-fx" style={{ left: b.x, top: b.y }}>
            {Array.from({ length: 8 }, (_, i) => <i key={i} className="spark" style={{ '--a': `${i * 45}deg` }} />)}
            <span className="call">{b.call}</span>
            <span className="cmb">{b.n} HIT COMBO</span>
          </div>
        ))}
      </div>
    </div>
  )
}
