import { useEffect, useRef, useState } from 'react'
import { MISSION, money, pct, date as fmtDate } from '../../mission.js'
import { today, short, STALE_DAYS } from '../../derive.js'
import { popXY } from '../../popover.js'
import WealthChart from '../../WealthChart.jsx'
import { ISLANDS, CHART, LEGS, legPath, shipPos, winds, ring, scatter } from './seafarer.js'
import Books from '../../Books.jsx'
import './seafarer.css'

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const isOverdue = (g) => !g.done && g.due && g.due < today()
const daysLate = (g) => Math.max(1, Math.round((new Date(`${today()}T00:00`) - new Date(`${g.due}T00:00`)) / 86_400_000))

// Hand-drawn 24px stroke icons (decorative: always aria-hidden, words sit next to them).
const P = (d) => <path d={d} />
const ICONS = {
  compass: <><circle cx="12" cy="12" r="9" /><path d="M15.500 8.500l-2 5-5 2 2-5z" /></>,
  hammer: P('M13 5l6 6-2.500 2.500-1.500-1.500L7 20l-3-3 8-8-1.500-1.500z'),
  palm: P('M12 21c0-5 .5-8 1-10M13 11c-4-4-8-2-9 0 3-1 6 0 9 0zM13 11c4-4 8-2 9 0-3-1-6 0-9 0zM13 11c-1-5-5-6-7-5 3 0 5 2 7 5zM13 11c1-5 5-6 7-5-3 0-5 2-7 5z'),
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.900 4.900l2.100 2.100M17 17l2.100 2.100M4.900 19.100L7 17M17 7l2.100-2.100" /></>,
  wind: P('M3 9h10a3 3 0 1 0-3-3M3 14h14a3 3 0 1 1-3 3M3 19h7'),
  calm: P('M3 9c3-3 6 3 9 0s6 3 9 0M3 15c3-3 6 3 9 0s6 3 9 0'),
  anchor: <><circle cx="12" cy="5" r="2" /><path d="M12 7v14M7 11h10M4 15c1 4 4 6 8 6s7-2 8-6" /></>,
  chest: P('M4 10a8 5 0 0 1 16 0v9H4zM4 13h16M12 12v3'),
  storm: P('M7 15a4 4 0 0 1 0-8 5 5 0 0 1 9.500 1A3.500 3.500 0 0 1 17 15zM12 14l-2 4h3l-2 4'),
  scope: P('M3 13l13-6 2 4-13 6zM16 7l3-1 1 3-2 2M9 17l-2 4M10 16l3 5'),
  bell: P('M6 17c1-2 1.500-4 1.500-7a4.500 4.500 0 0 1 9 0c0 3 .5 5 1.500 7zM10 20a2 2 0 0 0 4 0'),
  book: P('M5 4h12a2 2 0 0 1 2 2v14H7a2 2 0 0 1-2-2zM9 8h6M9 12h6'),
  map: P('M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14'),
  check: P('M5 12.500l4.500 4.500L19 7.500'),
  plus: P('M12 5v14M5 12h14'),
  trash: P('M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5'),
  pencil: P('M4 20l1-4L16 5l3 3L8 19zM14 7l3 3'),
  close: P('M6 6l12 12M18 6L6 18'),
  flag: P('M6 21V4M6 5c4-2 6 2 12 0v8c-6 2-8-2-12 0'),
  lock: P('M7 11V8a5 5 0 0 1 10 0v3M5 11h14v9H5z'),
}
const Ic = ({ n, size = 18, className }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{ICONS[n]}</svg>
)

const ROLES = {
  learn: { plain: 'Learn', role: 'Navigator', icon: 'compass', blurb: 'Reads the charts and finds the way.' },
  apply: { plain: 'Apply', role: 'Shipwright', icon: 'hammer', blurb: 'Builds the ship that does the sailing.' },
  side: { plain: 'Side Quests', role: 'Adventurer', icon: 'palm', blurb: 'Explores every island worth a detour.' },
}
const VIEWS = [['chart', 'The Chart', 'map'], ['logs', 'Voyage Logs', 'book'], ['captain', "Captain's Log", 'scope'], ['chest', 'Treasure Chest', 'chest'], ['books', 'Sea Charts', 'anchor']]
const BOOK_LABELS = { eyebrow: 'Captain’s books · sea charts', title: 'Sea Charts', sub: 'The books to read before the next horizon, in sailing order, each marked for the waters it covers.', add: 'Stow a book', queue: 'Sailing order', next: 'Next port', finished: 'Charted', empty: 'The shelf is bare. Stow the first book above.', emptyFilter: 'No books for these waters.', noneFinished: 'Nothing charted yet.' }

const RoleChip = ({ cat }) => <span className={`chip c-${cat}`}><Ic n={ROLES[cat].icon} size={14} />{ROLES[cat].role}<small>{ROLES[cat].plain}</small></span>
const Storm = ({ g }) => <span className="stamp storm"><Ic n="storm" size={14} />STORM-TOSSED<small>{daysLate(g)}d late</small></span>

function Panel({ title, icon, aside, className = '', children, ...rest }) {
  return (
    <section className={`panel ${className}`} {...rest}>
      <header className="panel-h"><h2>{icon && <Ic n={icon} size={20} />}{title}</h2>{aside}</header>
      {children}
    </section>
  )
}

// The crew flag: a laughing sun with a compass-needle smile. Defined once, reused with <use>.
const FlagDefs = () => (
  <defs>
    <symbol id="sea-flag" viewBox="0 0 48 30" overflow="visible">
      <path d="M0 0q12-6 24 0t24 0v24q-12 6-24 0t-24 0z" fill="#ffd23f" stroke="#7a3b00" strokeWidth="2" strokeLinejoin="round" />
      <g stroke="#7a3b00" strokeWidth="2" strokeLinecap="round" fill="none">
        <circle cx="24" cy="12" r="6" fill="#ff8a1f" />
        <path d="M24 1.500v2.500M24 20v2.500M13 12h2.500M32.500 12H35M16 4.500l1.800 1.800M30.200 17.700L32 19.500M32 4.500l-1.800 1.800M17.800 17.700L16 19.500" />
        <path d="M21 11v.4M27 11v.4" strokeWidth="2.600" /><path d="M21 14c1.500 2.500 4.500 2.500 6 0" strokeWidth="1.600" />
      </g>
    </symbol>
    <linearGradient id="sea-sea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style={{ stopColor: 'var(--sea-a)' }} /><stop offset="1" style={{ stopColor: 'var(--sea-b)' }} /></linearGradient>
    <clipPath id="sea-clip"><rect x="26" y="26" width="948" height="428" rx="20" /></clipPath>
  </defs>
)

const WAVE = (y) => `M-60 ${y}${'q15-9 30 0t30 0'.repeat(1)}${'t30 0'.repeat(36)}`
const STARS = [[150, 60], [300, 48], [430, 80], [560, 52], [680, 78], [790, 50], [880, 70], [210, 120], [90, 150], [610, 130], [740, 110], [510, 40], [980, 120], [380, 140]]

function Island({ x, y, name, reached, final, open }) {
  const s = final ? 1.45 : 1
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} className={`isle ${reached ? 'on' : 'off'}`}>
      <path className="foam" d="M-48 8Q-46-16-16-19Q0-36 18-19Q48-16 48 8Q36 25 0 25Q-36 25-48 8Z" />
      <path className="sand" d="M-40 6Q-38-14-14-16Q0-30 16-16Q40-14 40 6Q30 20 0 20Q-30 20-40 6Z" />
      <path className="palm" d="M-14-12q4-14 2-26M-12-38q-18-2-24 10M-12-38q18-4 26 6M-12-38q-4-14-18-16M-12-38q6-14 20-14" />
      {final ? (
        <g className={`chest ${open ? 'open' : ''}`}>
          <circle className="glow" cx="12" cy="-10" r="20" />
          <path d="M2-6a10 8 0 0 1 20 0v10H2z" className="chest-b" /><path d="M2-2h20M12-4v5" className="chest-l" />
          <path d="M-28 12l8 8M-20 12l-8 8" className="xmark" />
        </g>
      ) : reached ? (
        <g><circle className="lantern" cx="6" cy="-4" r="5" /><path d="M20 -8V-64" className="pole" /><use href="#sea-flag" x="20" y="-66" width="34" height="21" /></g>
      ) : null}
    </g>
  )
}

function Ship({ x, y, angle }) {
  const a = Math.max(-14, Math.min(14, angle))
  return (
    <g transform={`translate(${x} ${y}) rotate(${a}) scale(.9)`} className="ship-pos">
      <g className="ship-bob">
        <ellipse className="wake" cx="0" cy="20" rx="46" ry="5" />
        <path className="mast-p" d="M0 2V-66" />
        <path className="sail" d="M-3-60q-26 14-30 52h30z" /><path className="sail" d="M3-54q24 12 28 46H3z" />
        <path className="stitch" d="M-6-44q-14 10-18 30M7-38q12 8 15 24" />
        <use href="#sea-flag" x="0" y="-80" width="26" height="16" />
        <path className="hull" d="M-38 0h76q-6 18-24 20H-14Q-32 18-38 0z" /><path className="hull-s" d="M-34 7h68" />
        <circle className="lamp" cx="-26" cy="9" r="3.200" />
      </g>
    </g>
  )
}

function Rose({ x, y }) {
  const kite = (r, w) => `M0-${r}L${w} -${w}L${r} 0L${w} ${w}L0 ${r}L-${w} ${w}L-${r} 0L-${w} -${w}Z`
  return (
    <g transform={`translate(${x} ${y})`} className="rose">
      <circle r="50" className="rose-ring" />
      <path d={kite(46, 9)} className="rose-a" transform="rotate(45)" />
      <path d={kite(46, 9)} className="rose-b" />
      <circle r="5" className="rose-c" />
      <text y="-54" textAnchor="middle" className="rose-n">N</text>
    </g>
  )
}

function Chart({ m, onSet }) {
  const { latest, milestones, progress, pace, countdown: cd } = m
  const [tip, setTip] = useState(null)
  const amount = latest?.amount || 0
  const ship = shipPos(amount)
  const open = progress >= 1
  const w = winds(pace)
  useEffect(() => {
    if (tip == null) return
    const off = () => setTip(null)
    const key = (e) => e.key === 'Escape' && off()
    const away = (e) => !e.target.closest?.('.isle-hit') && off()
    addEventListener('scroll', off, true); addEventListener('keydown', key); addEventListener('pointerdown', away)
    return () => { removeEventListener('scroll', off, true); removeEventListener('keydown', key); removeEventListener('pointerdown', away) }
  }, [tip])
  const reachedN = milestones.filter((x) => x.reached).length
  const summary = `Treasure chart. ${latest ? `${money(amount, false)} in the chest, ${pct(progress)} of the ${money(MISSION.target)} treasure.` : 'The chest is empty; the ship is still in harbour.'} ${reachedN} of ${milestones.length} islands reached. ${milestones.map((x, i) => `${ISLANDS[i].name} ${short(x.amount)}: ${x.reached ? `reached ${fmtDate(x.date)}` : 'not yet'}`).join('; ')}. Winds ${w.label}. Landfall ${fmtDate(MISSION.deadline)}, ${cd.days.toLocaleString()} days at sea.`
  const t = tip != null ? ISLANDS[tip] : null
  const tm = tip != null ? milestones[tip] : null
  return (
    <figure className="chart" aria-label={`Treasure sea chart: ${latest ? `${money(amount, false)} in the chest` : 'chest empty'}`}>
      <figcaption className="sr">{summary}</figcaption>
      <div className="chart-wrap">
        <svg viewBox={`0 0 ${CHART.w} ${CHART.h}`} aria-hidden="true" focusable="false">
          <rect className="rope-a" x="9" y="9" width="982" height="462" rx="30" />
          <rect className="rope-b" x="9" y="9" width="982" height="462" rx="30" />
          <rect className="parch" x="22" y="22" width="956" height="436" rx="22" />
          <rect className="sea" x="26" y="26" width="948" height="428" rx="20" />
          <g clipPath="url(#sea-clip)">
            {STARS.map(([sx, sy], i) => <circle key={i} className="star" style={{ '--d': `${(i % 5) * 0.7}s` }} cx={sx} cy={sy} r={1.6 + (i % 3) * 0.5} />)}
            <g className="sun-g"><circle className="sun-core" cx="72" cy="76" r="26" />{Array.from({ length: 12 }, (_, i) => <path key={i} className="sun-ray" d="M72 36V24" transform={`rotate(${i * 30} 72 76)`} />)}<path className="sun-smile" d="M62 80q10 10 20 0M64 68v.5M80 68v.5" /></g>
            <g className="moon-g"><path className="moon" d="M92 52a30 30 0 1 0 8 52a24 24 0 0 1-8-52z" /></g>
            {[150, 235, 320, 400, 440].map((wy, i) => <path key={wy} className={`wave w${i % 3}`} d={WAVE(wy)} />)}
            {Array.from({ length: LEGS }, (_, i) => <path key={i} className={`route ${i < ship.leg ? 'sailed' : ''}`} d={legPath(i)} />)}
            {ISLANDS.map((s, i) => <Island key={s.amount} {...s} reached={milestones[i].reached} final={i === LEGS - 1} open={open} />)}
            {ISLANDS.map((s, i) => (
              <g key={`l${s.amount}`} className={`pill ${milestones[i].reached ? 'on' : ''}`} transform={`translate(${s.x} ${s.y + (i === LEGS - 1 ? 52 : 40)})`}>
                <rect x="-36" y="-14" width="72" height="26" rx="13" /><text textAnchor="middle" y="5">{short(s.amount)}</text>
              </g>
            ))}
            <Rose x={910} y={400} />
            <Ship {...ship} />
          </g>
        </svg>
        <div className="isle-hits">
          {ISLANDS.map((s, i) => (
            <button key={s.amount} type="button" className={`isle-hit ${tip === i ? 'sel' : ''}`} style={{ left: `${(s.x / CHART.w) * 100}%`, top: `${((s.y - 6) / CHART.h) * 100}%` }}
              aria-label={`${s.name}, ${short(s.amount)}: ${milestones[i].reached ? `reached ${fmtDate(milestones[i].date)}` : latest ? `${short(s.amount - amount)} to go` : 'not yet reached'}`}
              onMouseEnter={() => setTip(i)} onFocus={() => setTip(i)} onClick={() => setTip(i)} onMouseLeave={() => setTip(null)} onBlur={() => setTip(null)} />
          ))}
          {t && (
            <div className="tip" aria-hidden="true" style={{ left: `${(t.x / CHART.w) * 100}%`, top: `${(t.y / CHART.h) * 100}%`, ...popXY(t.x / CHART.w, t.y / CHART.h) }}>
              <b>{t.name}</b>
              <span className="tip-a">{short(t.amount)}</span>
              <span>{tm.reached ? <><Ic n="flag" size={12} /> Flag planted {fmtDate(tm.date)}</> : <><Ic n="anchor" size={12} /> Not yet{latest ? `: ${short(t.amount - amount)} to go` : ''}</>}</span>
            </div>
          )}
        </div>
      </div>
      <ol className="landmarks" aria-label="Islands">
        {ISLANDS.map((s, i) => (
          <li key={s.amount} className={milestones[i].reached ? 'on' : ''}>
            <Ic n={milestones[i].reached ? 'flag' : 'anchor'} size={16} />
            <span><b>{s.name}</b> <em>{short(s.amount)}</em><small>{milestones[i].reached ? `Reached ${fmtDate(milestones[i].date)}` : 'Not yet'}</small></span>
          </li>
        ))}
      </ol>
    </figure>
  )
}

function Rope({ p, label, ship = true }) {
  return (
    <div className="rope" style={{ '--p': p / 100 }} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-valuetext={`${p}%`}>
      <span className="rope-track" /><i className="rope-fill" />
      {ship && p > 0 && p < 100 && <i className="rope-knot" />}
      <b className="rope-pct">{p}%</b>
    </div>
  )
}

function Clicker({ g, tick }) {
  return (
    <button type="button" className="clicker" role="checkbox" aria-checked={!!g.done} aria-label={`Mark "${g.title}" ${g.done ? 'not done' : 'done'}`} onClick={(e) => tick(g, e.currentTarget)}>
      <Ic n="check" size={18} />
    </button>
  )
}

function Mini({ g, tick, openGoal, note }) {
  const over = isOverdue(g)
  return (
    <li className={`mini-i c-${g.category} ${g.done ? 'done' : ''}`}>
      <Clicker g={g} tick={tick} />
      <button type="button" className="mini-b" onClick={(e) => openGoal(g.id, e.currentTarget)} aria-label={`Open voyage log for "${g.title}"`}>
        <span className="mini-t">{g.title}</span>
        <span className="mini-m"><RoleChip cat={g.category} />
          {over && <Storm g={g} />}
          {!over && g.due && <span>Due {fmtDate(g.due)}</span>}
          {note && <span>{note}</span>}
          {!g.done && <span>{g.progress}%</span>}
        </span>
      </button>
    </li>
  )
}

function ChartView({ m, snap, goLogs, tick, openGoal }) {
  const { latest, countdown: cd, requiredGrowth: growth, categories, pace } = m
  const [start, setStart] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const n = Number(start)
    if (start === '' || !(n > 0)) return
    snap.add({ date: today(), amount: n })
    setStart('')
  }
  const w = winds(pace)
  const windLine = pace.status === 'none' ? 'Log the chest to feel the wind.'
    : pace.status === 'baseline' ? 'Anchors up. The first leg is under way.'
    : pace.diff >= 0 ? `${short(pace.diff)} ahead of the required pace. Sails full.` : `${short(-pace.diff)} behind the required pace. Trim the sails.`
  return (
    <div className="chart-grid">
      <div className="title-block">
        <p className="kicker">Treasure in the chest</p>
        <p className="big-money">{latest ? money(latest.amount, false) : money(0)}<small> of {money(MISSION.target)} · {pct(m.progress)}</small></p>
      </div>
      <Chart m={m} />
      {!latest && (
        <form className="first-form" onSubmit={submit}>
          <label htmlFor="sea-first"><b>Set sail!</b> How much is in the chest today?</label>
          <div className="row">
            <span className="dollar" aria-hidden="true">{MISSION.symbol}</span>
            <input id="sea-first" type="number" step="any" min="0" inputMode="decimal" placeholder="0" aria-label={`Net worth today in ${MISSION.currency}`} value={start} onChange={(e) => setStart(e.target.value)} />
            <button className="btn primary" type="submit"><Ic n="chest" size={16} />Log first snapshot</button>
          </div>
        </form>
      )}
      <div className="trio">
        <Panel title="Ship's log" icon="book" className="logbook">
          <p className="landfall">Landfall <b>{fmtDate(MISSION.deadline)}</b> <span aria-hidden="true">·</span> <span className="days">{cd.days.toLocaleString()} days at sea</span></p>
          <p className="muted">{cd.years} years and {cd.restDays} days of sailing left until the treasure island.</p>
        </Panel>
        <Panel title="Winds" icon={w.glyph} className={`winds w-${w.key}`}>
          <p className="wind-word" role="status"><Ic n={w.glyph} size={26} />WINDS: {w.label}</p>
          <ul className="wind-scale" aria-hidden="true">{[['FAIR', 'sun'], ['STEADY', 'wind'], ['BECALMED', 'calm']].map(([l, i]) => <li key={l} className={w.label === l ? 'lit' : ''}><Ic n={i} size={14} />{l}</li>)}</ul>
          <p className="muted">{windLine}</p>
        </Panel>
        <Panel title="Course to hold" icon="compass">
          <p className="big">{growth != null ? <>{pct(growth)}<small>/yr</small></> : 'N/A'}</p>
          <p className="muted">{growth != null ? 'Growth needed every year to reach Horizon\'s End by landfall.' : 'Needs a first snapshot to chart the course.'}</p>
        </Panel>
      </div>

      <section className="crew" aria-labelledby="sea-crew-h">
        <h2 id="sea-crew-h" className="band"><span>The crew</span><i aria-hidden="true" /></h2>
        <ul className="crew-cards">
          {Object.entries(ROLES).map(([k, r]) => {
            const cat = categories[k]
            return (
              <li key={k} className={`crew-card c-${k}`}>
                <h3><Ic n={r.icon} size={24} />{r.role}<small>{r.plain}</small></h3>
                <p className="muted">{r.blurb}</p>
                <Rope p={cat.avgProgress} label={`${r.role} average progress`} ship={false} />
                <p className="d-count">{cat.done} of {cat.total} logs complete · {cat.open} open</p>
                <button type="button" className="btn" onClick={() => goLogs(k)} aria-label={`Open ${r.role} logs, ${r.plain}: ${cat.open} open`}>Open logs <Ic n="plus" size={14} /></button>
              </li>
            )
          })}
        </ul>
      </section>

      <Panel title="Next bounties" icon="flag" className="moves">
        {m.upNext.length === 0 ? <p className="empty">No open logs. Chart a new voyage in Voyage Logs.</p> : <ul className="mini">{m.upNext.map((g) => <Mini key={g.id} g={g} tick={tick} openGoal={openGoal} />)}</ul>}
      </Panel>
    </div>
  )
}

/* ---------- voyage logs ---------- */
function LogsView({ m, cat, setCat, tick, openGoal, goal }) {
  const [filter, setFilter] = useState('active')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const r = ROLES[cat]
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
      <div className="role-tabs" role="group" aria-label="Crew role">
        {Object.entries(ROLES).map(([k, x]) => (
          <button key={k} type="button" aria-pressed={cat === k} className={`role-tab c-${k}`} onClick={() => setCat(k)}>
            <Ic n={x.icon} size={22} />
            <span><b>{x.role}</b><small>{x.plain}</small></span>
            <em aria-label={`${m.categories[k].open} open`}>{m.categories[k].open}</em>
          </button>
        ))}
      </div>
      <section className={`sheet c-${cat}`} aria-label={`${r.role} voyage logs`}>
        <header className="sheet-h">
          <div><p className="kicker">{r.role}'s voyage logs</p><h2>{r.plain}: the log</h2><p className="muted">{m.categories[cat].hint}</p></div>
          <div className="seg" role="group" aria-label="Show">
            {[['active', 'Active'], ['done', 'Done']].map(([k, l]) => <button key={k} type="button" aria-pressed={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
          </div>
        </header>
        <form className="add" onSubmit={submit}>
          <input aria-label="New log title" placeholder="Chart a new voyage…" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
          <input type="date" aria-label="New log due date" value={due} onChange={(e) => setDue(e.target.value)} />
          <button className="btn primary" type="submit"><Ic n="plus" size={16} />Add log</button>
        </form>
        <ol className="logs">{shown.map((g) => <LogRow key={g.id} g={g} tick={tick} openGoal={openGoal} />)}</ol>
        {!shown.length && <p className="empty">{filter === 'done' ? 'No treasure claimed here yet. The first landfall is the sweetest.' : 'The log is blank. Chart the first voyage above.'}</p>}
      </section>
    </>
  )
}

function LogRow({ g, tick, openGoal }) {
  const over = isOverdue(g)
  const p = g.done ? 100 : g.progress
  return (
    <li className={`log c-${g.category} ${g.done ? 'done' : ''} ${over ? 'over' : ''}`}>
      <Clicker g={g} tick={tick} />
      <div className="log-main">
        <h3>{g.title}</h3>
        <div className="log-meta">
          <RoleChip cat={g.category} />
          {!!g.done && <span className="stamp claimed"><Ic n="flag" size={13} />CLAIMED</span>}
          {over && <Storm g={g} />}
          {g.due && <span className="due">Due {fmtDate(g.due)}</span>}
          {g.notes && <span className="note-p">{g.notes}</span>}
        </div>
        <Rope p={p} label={`Progress for "${g.title}"`} />
      </div>
      <button type="button" className="btn sm" aria-label={`Edit log "${g.title}"`} onClick={(e) => openGoal(g.id, e.currentTarget)}><Ic n="pencil" size={14} />Edit</button>
    </li>
  )
}

/* ---------- editor drawer ---------- */
function Editor({ g, patch, goal, onClose }) {
  const [title, setTitle] = useState(g.title)
  const [notes, setNotes] = useState(g.notes || '')
  const [progress, setProgress] = useState(g.progress)
  const ref = useRef(null)
  useEffect(() => { setTitle(g.title); setNotes(g.notes || ''); setProgress(g.progress) }, [g])
  useEffect(() => { ref.current?.focus() }, [])
  // Escape closes even when focus has left the drawer.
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
  const idc = `sea-cat-${g.id}`
  return (
    <>
      <div className="scrim" onClick={onClose} aria-hidden="true" />
      <aside className={`editor c-${g.category}`} role="dialog" aria-modal="true" aria-label={`Voyage log: ${g.title}`} tabIndex={-1} ref={ref} onKeyDown={keys}>
        <header className="ed-h">
          <p className="kicker">Voyage log no. {String(g.id).padStart(4, '0')}</p>
          <button type="button" className="icon-btn" aria-label="Close editor" onClick={onClose}><Ic n="close" size={18} /></button>
        </header>
        <div className="ed-state">
          {g.done ? <span className="stamp claimed"><Ic n="flag" size={13} />CLAIMED</span> : isOverdue(g) ? <Storm g={g} /> : <span className="stamp under"><Ic n="wind" size={13} />UNDER SAIL</span>}
        </div>
        <label className="f">Log title
          <input aria-label="Log title" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
        </label>
        <div className="f">
          <span id={idc}>Crew role</span>
          <div className="seg" role="group" aria-labelledby={idc}>
            {Object.entries(ROLES).map(([k, x]) => (
              <button key={k} type="button" aria-pressed={g.category === k} onClick={() => k !== g.category && goal.patch(g.id, { category: k })}>{x.role}<small>{x.plain}</small></button>
            ))}
          </div>
        </div>
        <div className="f">
          <label htmlFor={`sea-due-${g.id}`}>Due</label>
          <span className="row">
            <input id={`sea-due-${g.id}`} type="date" aria-label="Due date" value={g.due || ''} onChange={(e) => goal.patch(g.id, { due: e.target.value || null })} />
            {g.due && <button type="button" className="btn sm" onClick={() => goal.patch(g.id, { due: null })}>Clear</button>}
          </span>
        </div>
        <label className="f">Progress <b>{progress}%</b>
          <input type="range" min="0" max="100" step="5" value={progress} aria-label="Progress" onChange={(e) => setProgress(Number(e.target.value))} onPointerUp={saveProgress} onKeyUp={saveProgress} onBlur={saveProgress} />
        </label>
        <label className="f">Notes
          <textarea aria-label="Notes" rows={4} maxLength={2000} placeholder="Charts, links, what landfall looks like…" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (g.notes || '') && goal.patch(g.id, { notes })} />
        </label>
        <div className="ed-a">
          <button type="button" className="btn danger" onClick={() => confirm(`Scuttle the log for "${g.title}" for good?`) && (goal.remove(g.id), onClose())}><Ic n="trash" size={16} />Delete log</button>
          <button type="button" className="btn primary" onClick={onClose}>Close</button>
        </div>
      </aside>
    </>
  )
}

/* ---------- captain's log ---------- */
function Captain({ m, tick, openGoal }) {
  const secs = [
    ['Storm-tossed', 'storm', 'Past their due date', m.overdue, 'Clear skies. Nothing is storm-tossed.', 'storm'],
    ['Adrift', 'anchor', `No movement for ${STALE_DAYS}+ days`, m.stalled, 'Nothing is adrift. Every crew member is moving.', 'adrift'],
    ['Land in sight', 'scope', '75% or more. One more push to shore', m.almost, 'No land on the horizon yet.', 'land'],
    ['Treasures found', 'chest', 'Claimed in the last 30 days', m.recent, 'No treasure claimed in the last 30 days. Yet.', 'found'],
  ]
  return (
    <div className="captain">
      <header className="cap-top"><p className="kicker">Entry for {fmtDate(today())}</p><h2 className="hand">Captain's Log</h2><p className="muted">What the storm took, who drifted, what is almost ashore, and what you brought home.</p></header>
      <div className="reports">
        {secs.map(([t, icon, sub, list, none, k]) => (
          <section key={t} className={`report r-${k}`} aria-label={t}>
            <h3><Ic n={icon} size={22} />{t}<span className="count" aria-label={`${list.length} items`}>{list.length}</span></h3>
            <p className="sub">{sub}</p>
            {list.length ? <ul className="mini">{list.map((g) => <Mini key={g.id} g={g} tick={tick} openGoal={openGoal} note={k === 'adrift' ? `Last touched ${fmtDate(g.updated_at.slice(0, 10))}` : k === 'found' && g.done_at ? `Claimed ${fmtDate(g.done_at.slice(0, 10))}` : null} />)}</ul> : <p className="empty">{none}</p>}
          </section>
        ))}
      </div>
    </div>
  )
}

/* ---------- treasure chest ---------- */
function Chest({ m, snap }) {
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
    <div className="chest-view">
      <section className="panel stow" aria-label="Log a snapshot">
        <header className="panel-h"><h2><Ic n="chest" size={20} />Stow treasure</h2></header>
        <form onSubmit={submit}>
          <label className="f">Date<input type="date" aria-label="Snapshot date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
          <label className="f">Net worth
            <span className="money"><span aria-hidden="true">{MISSION.symbol}</span><input type="number" step="any" min="0" inputMode="decimal" aria-label={`Net worth in ${MISSION.currency}`} placeholder="0.00" value={amount} onChange={(e) => setAmount(e.target.value)} required /></span>
          </label>
          <label className="f">Note<input aria-label="Note" placeholder="Optional" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <button className="btn primary" type="submit"><Ic n="plus" size={16} />Log snapshot</button>
        </form>
      </section>
      <Panel title="The course sailed" icon="map" className="chartp"><div className="chart-skin"><WealthChart snaps={m.snaps} /></div></Panel>
      <Panel title="The ledger" icon="book" className="ledger" aside={<span className="count" aria-label={`${m.snaps.length} entries`}>{m.snaps.length}</span>}>
        {m.snaps.length === 0 ? <p className="empty">The chest is empty. Stow the first treasure.</p> : (
          <div className="tw"><table>
            <thead><tr><th scope="col">Date</th><th scope="col" className="r">Net worth</th><th scope="col">Note</th><th scope="col"><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {[...m.snaps].reverse().map((s) => (
                <tr key={s.id}>
                  <td>{fmtDate(s.date)}</td><td className="r">{money(s.amount, false)}</td><td className="n">{s.note}</td>
                  <td className="r"><button type="button" className="icon-btn" aria-label={`Delete snapshot ${fmtDate(s.date)}`} onClick={() => confirm(`Throw the snapshot from ${fmtDate(s.date)} overboard?`) && snap.remove(s.id)}><Ic n="trash" size={16} /></button></td>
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
export default function Seafarer({ m }) {
  const { goals, goal, snap, error, clearError, loaded } = m
  const [view, setView] = useState('chart')
  const [cat, setCat] = useState('learn')
  const [openId, setOpenId] = useState(null)
  const [fx, setFx] = useState([])
  const [wave, setWave] = useState(0)
  const [said, setSaid] = useState('')
  const [swing, setSwing] = useState(0)
  const opener = useRef(null)
  const bell = useRef({ n: 0, t: 0 })
  const done = goals.filter((g) => g.done).length

  // LAND HO!: gulls and spray for under a second. Nothing is rendered under reduced motion.
  const celebrate = (title) => {
    setSaid(`Land ho! "${title}" claimed.`)
    if (reduced()) return
    const id = Math.random()
    setFx((f) => [...f, id])
    setTimeout(() => setFx((f) => f.filter((x) => x !== id)), 950)
  }
  const tick = (g) => { goal.toggle(g).then((r) => { if (r?.done && !g.done) celebrate(g.title) }) }
  const patch = (g, body) => goal.patch(g.id, body).then((r) => { if (r?.done && !g.done) celebrate(g.title) })
  const onBell = () => {
    if (!reduced()) setSwing((s) => s + 1)
    const s = ring(bell.current, Date.now())
    bell.current = s
    if (s.fired) { setSaid('The bell rings out and a great wave rolls by!'); if (!reduced()) { setWave((w) => w + 1); setTimeout(() => setWave(0), 1100) } }
  }
  const openGoal = (id, el) => { opener.current = el; setOpenId(id) }
  const closeGoal = () => { setOpenId(null); setTimeout(() => opener.current?.isConnected && opener.current.focus(), 0) }
  const goLogs = (k) => { setCat(k); setView('logs') }
  const open = openId != null ? goals.find((g) => g.id === openId) : null
  useEffect(() => { if (openId != null && loaded && !open) setOpenId(null) }, [openId, loaded, open])

  if (!loaded) return <div className="skin-seafarer"><p className="loading">Hoisting the sails…</p></div>
  const common = { m, goal, tick, openGoal }

  return (
    <div className="skin-seafarer">
      <svg className="defs" width="0" height="0" aria-hidden="true" focusable="false"><FlagDefs /></svg>
      <header className="mast">
        <div className="brand">
          <svg width="52" height="52" viewBox="0 0 52 52" aria-hidden="true"><use href="#sea-flag" x="2" y="8" width="48" height="30" /><path d="M2 46q12-6 24 0t24 0" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg>
          <h1><span>Grand</span><b className="hand">Voyage</b></h1>
        </div>
        <nav className="tabs" aria-label="Sections">
          {VIEWS.map(([k, label, icon]) => (
            <button key={k} type="button" className="tab" aria-current={view === k ? 'page' : undefined} onClick={() => setView(k)}>
              <Ic n={icon} size={18} /><span>{label}</span>
              {k === 'captain' && m.overdue.length > 0 && <em className="dot-count" aria-label={`${m.overdue.length} storm-tossed`}>{m.overdue.length}</em>}
            </button>
          ))}
        </nav>
        <div className="pile">
          <button type="button" className="bell" onClick={onBell} aria-label="Ship's bell. Ring it three times for a surprise."><span key={swing} className="bell-i"><Ic n="bell" size={22} /></span></button>
          <span className="doub" aria-label={`${done} treasures claimed`}><Ic n="chest" size={20} /><b>{done}</b><span>{done === 1 ? 'TREASURE' : 'TREASURES'}</span></span>
        </div>
      </header>

      {error && <div className="err" role="alert"><Ic n="storm" size={16} /> {error} <button type="button" className="btn sm" onClick={clearError}>Dismiss</button></div>}

      <main className="stage">
        {view === 'chart' && <ChartView {...common} snap={snap} goLogs={goLogs} />}
        {view === 'logs' && <LogsView {...common} cat={cat} setCat={setCat} />}
        {view === 'captain' && <Captain {...common} />}
        {view === 'chest' && <Chest m={m} snap={snap} />}
        {view === 'books' && <Books m={m} labels={BOOK_LABELS} />}
      </main>

      {open && <Editor g={open} patch={patch} goal={goal} onClose={closeGoal} />}
      <p className="sr" role="status">{said}</p>

      <div className="fx-layer" aria-hidden="true">
        {fx.map((id) => (
          <div key={id} className="sea-fx">
            <span className="fx-ho">LAND HO!</span>
            {Array.from({ length: 8 }, (_, i) => { const s = scatter(i, 8); return <svg key={`g${i}`} className="fx-gull" style={{ '--dx': `${s.dx}px`, '--dy': `${s.dy}px`, '--i': i }} width="34" height="16" viewBox="0 0 34 16"><path d="M2 12Q9 0 17 10Q25 0 32 12" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" /></svg> })}
            {Array.from({ length: 10 }, (_, i) => { const s = scatter(i + 3, 10); return <i key={`s${i}`} className="fx-spray" style={{ '--dx': `${s.dx * 0.8}px`, '--dy': `${-Math.abs(s.dy) - 30}px`, '--i': i }} /> })}
          </div>
        ))}
        {wave > 0 && (
          <svg key={wave} className="big-wave" viewBox="0 0 1200 220" preserveAspectRatio="none"><path d="M0 220V120Q60 20 150 90T300 70Q360-30 450 50T600 60Q690-60 780 40T930 60Q1020-40 1110 50T1200 80V220z" /><path className="foam" d="M0 130Q60 30 150 100T300 80Q360-20 450 60T600 70Q690-50 780 50T930 70Q1020-30 1110 60T1200 90" /></svg>
        )}
      </div>
    </div>
  )
}
