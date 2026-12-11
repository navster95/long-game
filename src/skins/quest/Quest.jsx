import { useEffect, useRef, useState } from 'react'
import { MISSION, money, pct, date as fmtDate } from '../../mission.js'
import { today, short, STALE_DAYS } from '../../derive.js'
import { popXY } from '../../popover.js'
import WealthChart from '../../WealthChart.jsx'
import Books from '../../Books.jsx'
import { TIERS, levelInfo, goalXp, totalXp, statsOf, streakOf, badgesOf } from './xp.js'
import './quest.css'

const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches
const isOverdue = (g) => !g.done && g.due && g.due < today()

// Hand-drawn 24px icons (stroke only unless noted).
const P = (d) => <path d={d} />
const ICONS = {
  book: P('M3 5c3-1 6-1 9 1 3-2 6-2 9-1v13c-3-1-6-1-9 1-3-2-6-2-9-1zM12 6v13'),
  hammer: P('M14 4.5l5.5 5.5-3.2 3.2-5.5-5.5zM12.5 11.5L5 19a1.6 1.6 0 0 0 2.2 2.2l7.5-7.5'),
  die: <><path d="M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1z" /><path d="M8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01" strokeWidth="3" /></>,
  sword: P('M14 3h7v7L11 20l-3-1-1-3zM8 16l-4 4M6 14l4 4'),
  coin: <><circle cx="12" cy="12" r="8.5" /><path d="M9.5 9.5c.6-1.4 4.2-1.4 4.8.3s-4.8 1.6-4.8 3.6 4 2 4.9.6M12 6.5v1.4M12 16.1v1.4" /></>,
  chest: P('M4 11h16v8.5H4zM4 11V8a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v3M12 13.5v3M2.5 14.5H4M20 14.5h1.5'),
  flame: P('M12 3c.8 3 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3.2 2-4 .2 2 1 3 2 3 .4-3-.8-6 1-9z'),
  skull: <><path d="M12 3.5c-4.4 0-7 2.9-7 6.3 0 2.2 1 3.7 2.5 4.6V19h9v-4.6c1.5-.9 2.5-2.4 2.5-4.6 0-3.4-2.6-6.3-7-6.3zM10.5 19v-2.6M13.5 19v-2.6" /><path d="M9 10.5h.01M15 10.5h.01" strokeWidth="3.2" /><path d="M12 13l-.8 1.6h1.6z" /></>,
  hourglass: P('M6 3h12M6 21h12M7 3c0 5 5 6 5 9s-5 4-5 9M17 3c0 5-5 6-5 9s5 4 5 9'),
  scroll: P('M7 4h11a2 2 0 0 1 2 2v1H9v11a2 2 0 0 1-4 0V6a2 2 0 0 1 2-2zM9 18a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-1M12 11h5M12 14h5'),
  shield: P('M12 3l7.5 3v5.5c0 4.7-3.2 7.8-7.5 9.5-4.300-1.700-7.500-4.800-7.500-9.500V6z'),
  board: P('M5 4h14v16H5zM8.500 8.500h7M8.500 12h7M8.500 15.500h4M12 2v3'),
  tick: P('M5 12.5l4.5 4.500L19 7.500'),
  plus: P('M12 5v14M5 12h14'),
  trash: P('M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5'),
  lock: P('M6 11h12v9H6zM8.500 11V8a3.500 3.500 0 0 1 7 0v3'),
  close: P('M6 6l12 12M18 6L6 18'),
  star: P('M12 3l2.700 5.800 6.300.7-4.700 4.300 1.300 6.200L12 17l-5.600 3 1.300-6.200L3 9.500l6.300-.7z'),
  crown: P('M3 8l4.500 4L12 5l4.500 7L21 8l-2 11H5z'),
  pencil: P('M4 20l1-4L16 5l3 3L8 19zM14 7l3 3'),
  prism: P('M12 3l9 16H3zM12 3v16'),
  wind: P('M3 9h10a3 3 0 1 0-3-3M3 14h14a3 3 0 1 1-3 3M3 19h6'),
  sun: P('M12 7.500a4.500 4.500 0 1 0 0 9 4.500 4.500 0 0 0 0-9zM12 2v2.500M12 19.500V22M2 12h2.500M19.500 12H22M5 5l1.800 1.800M17.200 17.200L19 19M5 19l1.800-1.800M17.200 6.800L19 5'),
  bag: P('M9 4h6l-1.500 3h-3zM8.500 8C4 11 4.500 20 12 20s8-9 3.500-12M12 12v4M10.500 13.500h3'),
  chart: P('M3 17l6-6 4 4 8-8M15 7h6v6'),
  quill: P('M20 4C12 4 7 9 6 17l-2 3M20 4c0 7-5 11-12 11M9 14h6'),
}
const Ic = ({ n, size = 18, className }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[n]}</svg>
)

const CATS = {
  learn: { label: 'Learn', stat: 'INT', trait: 'Wisdom', icon: 'book', line: 'Main quest' },
  apply: { label: 'Apply', stat: 'STR', trait: 'Craft', icon: 'hammer', line: 'Main quest' },
  side: { label: 'Side Quests', stat: 'LCK', trait: 'Spirit', icon: 'die', line: 'Side quest' },
}
const BADGE_ICON = { first: 'sword', five: 'star', roll: 'flame', spectrum: 'prism', ontime: 'hourglass', wind: 'wind', clear: 'sun', scribe: 'quill', k10: 'coin', k100: 'bag', m1: 'crown', ahead: 'chart' }
const VIEWS = [['hero', 'Hero', 'shield'], ['quests', 'Quest Log', 'scroll'], ['bounty', 'Bounty Board', 'board'], ['treasury', 'Treasury', 'chest'], ['books', 'Tomes', 'book']]
const BOOK_LABELS = { eyebrow: 'Spellbook queue', title: 'Tome Library', sub: 'Choose the order to study your tomes in, and which skills each one will sharpen.', add: 'Shelve a tome', queue: 'Study order', next: 'Cast next', finished: 'Mastered tomes', empty: 'The shelves are bare. Shelve your first tome above.', noneFinished: 'No tome mastered yet.' }

// 12x14 pixel adventurer. o outline, h hood, s skin, e eye, t tunic, c cape, g gold, w steel, b boots.
const SPRITE = [
  '....oooo....', '...ohhhho...', '..ohhhhhho..', '..ohssssho..', '..osesseso..', '..osssssso..', '...oossoo...',
  '.occttttto..', '.occttttttow', '.ocotttttowo', '.ocoggggg.ow', '..ootttttoow', '...otttttoo.', '...obbo.bbo.',
]
const CROWN = ['..g.g.g.g...', '..gggggggg..']
function Hero({ tier, size = 6 }) {
  const rows = tier >= 5 ? [...CROWN, ...SPRITE] : SPRITE
  const cls = (ch, r) => (ch === 'w' && tier < 2 ? null : ch === 'c' && tier < 3 ? 't' : ch)
  return (
    <svg className={`hero t${tier}`} width={12 * size} height={rows.length * size} viewBox={`0 0 12 ${rows.length}`} shapeRendering="crispEdges" aria-hidden="true">
      {rows.map((row, y) => [...row].map((ch, x) => { const c = ch === '.' ? null : cls(ch, y); return c && <rect key={`${x}.${y}`} className={`px-${c}`} x={x} y={y} width="1" height="1" /> }))}
    </svg>
  )
}

function Panel({ title, icon, aside, className = '', children, ...rest }) {
  return (
    <section className={`pn ${className}`} {...rest}>
      <div className="pn-o"><div className="pn-i">
        {title && <header className="pn-h"><h2>{icon && <Ic n={icon} size={20} />}{title}</h2>{aside}</header>}
        {children}
      </div></div>
    </section>
  )
}

const Bar = ({ frac, label, now, className = '' }) => (
  <div className={`bar ${className}`} role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(frac * 100)} aria-valuetext={now}>
    <i style={{ width: `${Math.max(frac > 0 ? 2 : 0, frac * 100)}%` }} />
  </div>
)

function Pips({ value, label }) {
  return (
    <span className="pips" role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={value}>
      {Array.from({ length: 10 }, (_, i) => <b key={i}><i style={{ width: `${Math.min(1, Math.max(0, (value - i * 10) / 10)) * 100}%` }} /></b>)}
    </span>
  )
}

const CatChip = ({ cat }) => <span className={`chip c-${cat}`}><span className="chip-i"><Ic n={CATS[cat].icon} size={13} /></span>{CATS[cat].label}</span>

export default function Quest({ m }) {
  const { goals, snaps, goal, snap, error, clearError, loaded, latest, countdown: cd } = m
  const [view, setView] = useState('hero')
  const [cat, setCat] = useState('learn')
  const [open, setOpen] = useState(null)
  const [bursts, setBursts] = useState([])
  const [lvl, setLvl] = useState(null)
  const [tip, setTip] = useState(null)
  const info = levelInfo(latest?.amount)
  const prev = useRef(null)

  useEffect(() => {
    if (!loaded) return
    if (prev.current != null && info.level > prev.current) setLvl(info.tier)
    prev.current = info.level
  }, [loaded, info.level, info.tier])
  useEffect(() => { if (lvl) { const t = setTimeout(() => setLvl(null), 6000); return () => clearTimeout(t) } }, [lvl])
  useEffect(() => {
    if (!tip) return
    const off = () => setTip(null)
    const key = (e) => e.key === 'Escape' && off()
    const away = (e) => !e.target.closest?.('.badge') && off()
    addEventListener('scroll', off, true); addEventListener('keydown', key); addEventListener('pointerdown', away)
    return () => { removeEventListener('scroll', off, true); removeEventListener('keydown', key); removeEventListener('pointerdown', away) }
  }, [tip])

  const celebrate = (rect, xp) => {
    if (reduced()) return
    const id = Math.random()
    setBursts((b) => [...b, { id, x: rect.left + rect.width / 2, y: rect.top + rect.height / 2, xp }])
    setTimeout(() => setBursts((b) => b.filter((x) => x.id !== id)), 1000)
  }
  // Tick/untick; completing a quest pops confetti and a +XP float where the button was.
  const tick = (g, el) => {
    const rect = el.getBoundingClientRect()
    goal.toggle(g).then((r) => { if (r?.done && !g.done) celebrate(rect, goalXp(r) - goalXp(g)) })
  }
  const patch = (g, body, el) => {
    const rect = el?.getBoundingClientRect()
    return goal.patch(g.id, body).then((r) => { if (r?.done && !g.done && rect) celebrate(rect, goalXp(r) - goalXp(g)) })
  }
  const openQuest = (g) => { setCat(g.category); setOpen(g.id); setView('quests') }
  const showTip = (b, el) => {
    const r = el.getBoundingClientRect(), fx = (r.left + r.width / 2) / innerWidth, fy = r.top / innerHeight
    setTip({ ...b, x: r.left + r.width / 2, y: fy < 0.3 ? r.bottom : r.top, fx, fy })
  }

  if (!loaded) return <div className="skin-quest"><p className="loading">Loading the quest log…</p></div>

  const xp = totalXp(goals)
  const stats = statsOf(goals)
  const streak = streakOf(goals)
  const badges = badgesOf(m)
  const common = { m, goal, tick, patch, openQuest }

  return (
    <div className="skin-quest">
      <header className="top">
        <div className="sign">
          <Hero tier={info.level - 1} size={3} />
          <div><span className="sign-k">{MISSION.name}</span><span className="sign-y">{MISSION.year}</span></div>
        </div>
        <nav className="tabs" aria-label="Sections">
          {VIEWS.map(([k, label, icon]) => (
            <button key={k} className="tab" aria-current={view === k ? 'page' : undefined} onClick={() => setView(k)}>
              <Ic n={icon} size={18} /><span>{label}</span>
              {k === 'bounty' && m.overdue.length > 0 && <em className="dot-count" aria-label={`${m.overdue.length} overdue`}>{m.overdue.length}</em>}
            </button>
          ))}
        </nav>
        <div className="lvl-chip" title={info.tier.name}><span>LV</span><b>{info.level}</b><span className="lvl-name">{info.tier.name}</span></div>
      </header>

      {error && <div className="err" role="alert"><Ic n="hourglass" size={16} /> {error} <button className="btn sm" onClick={clearError}>Dismiss</button></div>}

      <main className="stage">
        {view === 'hero' && <HeroView {...common} info={info} xp={xp} stats={stats} streak={streak} badges={badges} snap={snap} showTip={showTip} tip={tip} clearTip={() => setTip(null)} />}
        {view === 'quests' && <QuestLog {...common} cat={cat} setCat={setCat} open={open} setOpen={setOpen} />}
        {view === 'bounty' && <Bounty {...common} />}
        {view === 'treasury' && <Treasury m={m} snap={snap} />}
        {view === 'books' && <Books m={m} labels={BOOK_LABELS} />}
      </main>

      {tip && (
        <div id="qst-tip" role="tooltip" className="tip" style={{ left: tip.x, top: tip.y, ...popXY(tip.fx, tip.fy) }}>
          <b>{tip.earned ? tip.name : '???'}</b><span>{tip.earned ? 'Earned. ' : 'Locked. '}{tip.hint}</span>
        </div>
      )}

      {lvl && (
        <div className="levelup" role="status">
          <div className="lu-rays" aria-hidden="true" />
          <Hero tier={lvl.level - 1} size={5} />
          <div className="lu-t"><span>Level up!</span><b>{lvl.name}</b><i>You reached level {lvl.level}, {short(lvl.min)} net worth.</i></div>
          <button className="btn sm" onClick={() => setLvl(null)} aria-label="Dismiss level up"><Ic n="close" size={14} /></button>
        </div>
      )}

      <div className="fx-layer" aria-hidden="true">
        {bursts.map((b) => (
          <div key={b.id} className="fx" style={{ left: b.x, top: b.y }}>
            {Array.from({ length: 16 }, (_, i) => <i key={i} style={{ '--a': `${(i / 16) * 360 + (i % 2) * 11}deg`, '--d': `${34 + (i % 3) * 14}px`, '--k': i % 5 }} />)}
            <b>+{b.xp} XP</b>
          </div>
        ))}
      </div>
    </div>
  )
}

/* ---------- Hero ---------- */
function HeroView({ m, info, xp, stats, streak, badges, snap, showTip, tip, clearTip, tick, openQuest }) {
  const { latest, countdown: cd, pace, requiredGrowth: growth, progress, milestones } = m
  const [start, setStart] = useState('')
  const submit = (e) => {
    e.preventDefault()
    const n = Number(start)
    if (start === '' || !(n > 0)) return
    snap.add({ date: today(), amount: n })
    setStart('')
  }
  const earned = badges.filter((b) => b.earned).length
  const paceLine = pace.status === 'none' ? 'Log a snapshot to start the pace clock.'
    : pace.status === 'baseline' ? 'Starting point set. The pace clock is ticking.'
    : pace.diff >= 0 ? `${short(pace.diff)} ahead of the required pace.` : `${short(-pace.diff)} behind the required pace.`

  return (
    <div className="hero-grid">
      <div className="col">
      <Panel className="sheet" title="Character sheet" icon="shield">
        <div className="sheet-top">
          <div className="portrait"><Hero tier={info.level - 1} size={10} /><span className="plate">LV {info.level}</span></div>
          <div className="who">
            <p className="kicker">You</p>
            <h3 className="rank">{info.tier.name}</h3>
            <p className="worth">{latest ? money(latest.amount, false) : 'No treasure yet'}</p>
            {latest && <p className="since">as of {fmtDate(latest.date)}</p>}
          </div>
        </div>
        <div className="xp">
          <div className="xp-l"><span>{latest ? 'Net worth XP' : 'Tier XP'}</span>
            <span>{info.next ? <>{short(info.next.min)} for <b>{info.next.name}</b></> : <b>Maximum level reached</b>}</span></div>
          <Bar className="gold" frac={info.frac} label="Progress to next tier" now={info.next ? `${Math.round(info.frac * 100)}% of the way to ${info.next.name}` : 'Max level'} />
          <p className="xp-n">Bar is log-scaled, so each tier takes the same multiplier.</p>
        </div>
        {!latest && (
          <form className="first" onSubmit={submit}>
            <label htmlFor="qst-first">Your adventure begins here. What is your net worth today?</label>
            <div className="row">
              <input id="qst-first" type="number" step="any" min="0" inputMode="decimal" placeholder="Net worth today" aria-label={`Net worth today in ${MISSION.currency}`} value={start} onChange={(e) => setStart(e.target.value)} />
              <button className="btn go" type="submit"><Ic n="coin" size={16} />Log first snapshot</button>
            </div>
          </form>
        )}
        <dl className="vitals">
          <div><dt><Ic n="star" size={14} />Quest XP</dt><dd>{xp.toLocaleString()}</dd></div>
          <div><dt><Ic n="flame" size={14} />Week streak</dt><dd>{streak.current}<small> best {streak.best}</small></dd></div>
          <div><dt><Ic n="tick" size={14} />Quests done</dt><dd>{m.totals.done}<small> of {m.totals.goals}</small></dd></div>
        </dl>
        {streak.current > 0 && !streak.thisWeek && <p className="warn"><Ic n="hourglass" size={14} /> Finish a quest this week to keep your {streak.current}-week streak alive.</p>}
      </Panel>

      <Panel className="badges" title="Badges" icon="star" aside={<span className="count">{earned} of {badges.length}</span>}>
        <ul className="badge-grid">
          {badges.map((b) => (
            <li key={b.id}>
              <button className={`badge ${b.earned ? 'on' : 'off'}`} aria-describedby={tip?.id === b.id ? 'qst-tip' : undefined} aria-label={`${b.name}: ${b.earned ? 'earned' : 'locked'}. ${b.hint}`}
                onMouseEnter={(e) => showTip(b, e.currentTarget)} onFocus={(e) => showTip(b, e.currentTarget)} onClick={(e) => showTip(b, e.currentTarget)}
                onMouseLeave={clearTip} onBlur={clearTip}>
                <span className="badge-i"><Ic n={b.earned ? BADGE_ICON[b.id] : 'lock'} size={26} /></span>
                <span className="badge-n">{b.earned ? b.name : 'Locked'}</span>
              </button>
            </li>
          ))}
        </ul>
      </Panel>
      </div>
      <div className="col">
      <Panel className="stats" title="Attributes" icon="prism">
        <ul className="statlist">
          {Object.entries(CATS).map(([k, c]) => {
            const s = stats[k], cat = m.categories[k]
            return (
              <li key={k} className={`stat c-${k}`}>
                <span className="stat-ic"><Ic n={c.icon} size={22} /></span>
                <div className="stat-b">
                  <div className="stat-h"><span className="stat-n"><b>{c.stat}</b> {c.trait}</span><span className="stat-lv">LV {s.level}</span></div>
                  <Bar className="cat" frac={s.frac} label={`${c.label} level progress`} now={`${s.xp} XP, ${s.toNext} XP to level ${s.level + 1}`} />
                  <p className="stat-m">{c.label} · {cat.done}/{cat.total} done · {s.xp} XP · {s.toNext} to LV {s.level + 1}</p>
                </div>
              </li>
            )
          })}
        </ul>
      </Panel>

      <Panel className="boss" title={`Final boss: ${MISSION.year}`} icon="skull">
        <div className="boss-row">
          <Ic n="skull" size={64} className="boss-skull" />
          <div>
            <p className="days"><b>{cd.days.toLocaleString()}</b> days left</p>
            <p className="since">{cd.years} years, {cd.restDays} days until {fmtDate(MISSION.deadline)}</p>
          </div>
        </div>
        <div className="hp-l"><span>Boss HP: {money(MISSION.target)}</span><span>{pct(Math.max(0, 1 - progress))} left</span></div>
        <Bar className="hp" frac={Math.max(0, 1 - progress)} label="Boss health remaining" now={`${pct(Math.max(0, 1 - progress))} remaining`} />
        <ul className="boss-n">
          <li className={`pace ${pace.status}`}><Ic n={pace.status === 'behind' ? 'hourglass' : 'chart'} size={16} /><span>{paceLine}</span></li>
          <li><Ic n="sword" size={16} /><span>{growth != null ? <>Needs <b>{pct(growth)}</b> growth a year to land the final blow.</> : 'Needs a first snapshot to calculate required growth.'}</span></li>
        </ul>
      </Panel>

      <Panel className="next" title="Next quests" icon="scroll">
        {m.upNext.length === 0 ? <p className="empty">No open quests. Add one in the Quest Log.</p> : (
          <ul className="mini">{m.upNext.map((g) => <Mini key={g.id} g={g} tick={tick} openQuest={openQuest} />)}</ul>
        )}
      </Panel>
      </div>
      <Panel className="ladder" title="Tiers" icon="crown">
        <ol className="tiers">
          {TIERS.map((t, i) => {
            const ms = milestones.find((x) => x.amount === t.min)
            const reached = t.level <= info.level
            const peak = !reached && !!ms?.reached // dipped below a tier reached earlier
            const state = reached ? 'Reached' : peak ? 'Previous peak' : 'Locked'
            return (
              <li key={t.name} className={`${reached ? 'got' : ''} ${peak ? 'peak' : ''} ${info.level === t.level ? 'cur' : ''}`} aria-current={info.level === t.level ? 'step' : undefined}>
                <span className="tier-n">{reached ? <Ic n="star" size={16} /> : peak ? <Ic n="flame" size={14} /> : <Ic n="lock" size={14} />}<span className="sr">{state}</span></span>
                <b>{t.name}</b>
                <span className="tier-a">LV {t.level} · {i ? short(t.min) : 'start'}</span>
                {ms?.date && <span className="tier-d">{peak ? 'Hit' : 'Reached'} · {fmtDate(ms.date)}</span>}
                {info.level === t.level && <span className="here">You are here</span>}
              </li>
            )
          })}
        </ol>
      </Panel>
    </div>
  )
}

function Mini({ g, tick, openQuest, note }) {
  const over = isOverdue(g)
  return (
    <li className={`mini-i c-${g.category} ${g.done ? 'done' : ''}`}>
      <button className="check" role="checkbox" aria-checked={!!g.done} aria-label={`Mark "${g.title}" ${g.done ? 'not done' : 'done'}`} onClick={(e) => tick(g, e.currentTarget)}>
        <Ic n="tick" size={18} />
      </button>
      <button className="mini-b" onClick={() => openQuest(g)} aria-label={`Open quest "${g.title}"`}>
        <span className="mini-t">{g.title}</span>
        <span className="mini-m"><CatChip cat={g.category} />
          {over ? <span className="late"><Ic n="hourglass" size={13} />Quest timer expired</span> : g.due ? <span>Due {fmtDate(g.due)}</span> : null}
          {note && <span>{note}</span>}
          {!g.done && <span>{g.progress}%</span>}
        </span>
      </button>
    </li>
  )
}

/* ---------- Quest log ---------- */
function QuestLog({ m, cat, setCat, open, setOpen, tick, patch, goal }) {
  const [filter, setFilter] = useState('active')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const input = useRef(null)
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
      <div className="cat-tabs" role="tablist" aria-label="Quest lines">
        {Object.entries(CATS).map(([k, c]) => (
          <button key={k} role="tab" aria-selected={cat === k} className={`cat-tab c-${k}`} onClick={() => setCat(k)}>
            <span className="cat-ic"><Ic n={c.icon} size={22} /></span>
            <span className="cat-t"><b>{c.label}</b><small>{c.line} · {c.stat}</small></span>
            <span className="count" aria-label={`${m.categories[k].open} open`}>{m.categories[k].open}</span>
          </button>
        ))}
      </div>
      <Panel className={`log c-${cat}`} title={`${CATS[cat].line} line: ${CATS[cat].label}`} icon={CATS[cat].icon}
        aside={
          <div className="seg" role="radiogroup" aria-label="Show">
            {[['active', 'Active'], ['done', 'Done']].map(([k, l]) => <button key={k} role="radio" aria-checked={filter === k} onClick={() => setFilter(k)}>{l}</button>)}
          </div>
        }>
        <p className="hint">{m.categories[cat].hint}</p>
        <form className="add" onSubmit={submit}>
          <input ref={input} aria-label="New quest title" placeholder="Name a new quest…" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} />
          <input type="date" aria-label="Quest due date" value={due} onChange={(e) => setDue(e.target.value)} />
          <button className="btn go" type="submit"><Ic n="plus" size={16} />Accept quest</button>
        </form>
        <ul className="quests">
          {shown.map((g) => <Card key={g.id} g={g} open={open === g.id} setOpen={setOpen} tick={tick} patch={patch} goal={goal} setCat={setCat} />)}
        </ul>
        {!shown.length && <p className="empty">{filter === 'done' ? 'No quests completed on this line yet. The first one is the sweetest.' : 'The board is clear. Name a new quest above.'}</p>}
      </Panel>
    </>
  )
}

function Card({ g, open, setOpen, tick, patch, goal, setCat }) {
  const over = isOverdue(g)
  return (
    <li className={`card c-${g.category} ${g.done ? 'done' : ''} ${over ? 'over' : ''} ${open ? 'open' : ''}`}>
      <div className="card-row">
        <button className="check" role="checkbox" aria-checked={!!g.done} aria-label={`Mark "${g.title}" ${g.done ? 'not done' : 'done'}`} onClick={(e) => tick(g, e.currentTarget)}>
          <Ic n="tick" size={20} />
        </button>
        <div className="card-b">
          <h3 className="card-t">{g.title}</h3>
          <div className="card-m">
            <CatChip cat={g.category} />
            {over && <span className="late"><Ic n="hourglass" size={14} />Quest timer expired</span>}
            {g.due && <span className={over ? 'late-d' : ''}>Due {fmtDate(g.due)}</span>}
            {g.notes && <span className="note-p">{g.notes}</span>}
          </div>
          <div className="card-p"><Pips value={g.progress} label={`Progress for "${g.title}"`} /><span className="pct">{g.progress}%</span></div>
        </div>
        <div className="card-r">
          <span className="reward">{g.done ? `${goalXp(g)} XP earned` : `+${100 - goalXp(g)} XP to claim`}</span>
          <button className="btn sm" aria-expanded={open} aria-label={`${open ? 'Close' : 'Edit'} quest "${g.title}"`} onClick={() => setOpen(open ? null : g.id)}><Ic n={open ? 'close' : 'pencil'} size={14} />{open ? 'Close' : 'Edit'}</button>
        </div>
      </div>
      {open && <Editor g={g} patch={patch} goal={goal} setCat={setCat} onClose={() => setOpen(null)} />}
    </li>
  )
}

function Editor({ g, patch, goal, setCat, onClose }) {
  const [title, setTitle] = useState(g.title)
  const [notes, setNotes] = useState(g.notes || '')
  const [progress, setProgress] = useState(g.progress)
  useEffect(() => { setTitle(g.title); setNotes(g.notes || ''); setProgress(g.progress) }, [g])
  const saveProgress = (e) => progress !== g.progress && patch(g, { progress, done: progress === 100 }, e.currentTarget)
  const saveTitle = () => (title.trim() && title !== g.title ? goal.patch(g.id, { title }) : setTitle(g.title))
  return (
    <div className="editor">
      <label className="f wide">Title
        <input aria-label="Quest title" value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </label>
      <div className="f">
        <span id={`cat-${g.id}`}>Quest line</span>
        <div className="seg" role="radiogroup" aria-labelledby={`cat-${g.id}`}>
          {Object.entries(CATS).map(([k, c]) => (
            <button key={k} role="radio" aria-checked={g.category === k} onClick={() => { if (k !== g.category) { goal.patch(g.id, { category: k }); setCat(k) } }}>{c.label}</button>
          ))}
        </div>
      </div>
      <label className="f">Due date
        <span className="row">
          <input type="date" aria-label="Due date" value={g.due || ''} onChange={(e) => goal.patch(g.id, { due: e.target.value || null })} />
          {g.due && <button className="btn sm" onClick={() => goal.patch(g.id, { due: null })}>Clear</button>}
        </span>
      </label>
      <label className="f wide">Progress: <b>{progress}%</b>
        <input type="range" min="0" max="100" step="5" value={progress} aria-label="Progress" onChange={(e) => setProgress(Number(e.target.value))}
          onPointerUp={saveProgress} onKeyUp={saveProgress} onBlur={saveProgress} />
      </label>
      <label className="f wide">Notes
        <textarea aria-label="Notes" rows={3} maxLength={2000} placeholder="Lore, links, what done looks like…" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (g.notes || '') && goal.patch(g.id, { notes })} />
      </label>
      <div className="editor-a">
        <button className="btn danger" onClick={() => confirm(`Abandon "${g.title}" for good?`) && goal.remove(g.id)}><Ic n="trash" size={16} />Delete quest</button>
        <button className="btn" onClick={onClose}>Done editing</button>
      </div>
    </div>
  )
}

/* ---------- Bounty board ---------- */
function Bounty({ m, tick, openQuest }) {
  const secs = [
    ['Quest timer expired', 'hourglass', 'Past their due date', m.overdue, 'No expired timers. The board is clean.', 'o'],
    ['Gone cold', 'wind', `Untouched for ${STALE_DAYS}+ days`, m.stalled, 'Nothing has gone cold. Everything is moving.', 's'],
    ['Almost there', 'sword', '75% or more. Land the finishing blow', m.almost, 'Nothing is near the finish yet.', 'a'],
    ['Recent victories', 'crown', 'Completed in the last 30 days', m.recent, 'No victories in the last 30 days. Yet.', 'r'],
  ]
  return (
    <div className="bounty">
      <div className="bounty-h"><h2>Bounty Board</h2><p>Campaign journal: what needs a push, and what you have already won.</p></div>
      <div className="notes">
        {secs.map(([t, icon, sub, list, none, k]) => (
          <section key={t} className={`note n-${k}`} aria-label={t}>
            <span className="pin" aria-hidden="true" />
            <h3><Ic n={icon} size={20} />{t}<span className="count">{list.length}</span></h3>
            <p className="sub">{sub}</p>
            {list.length ? <ul className="mini">{list.map((g) => <Mini key={g.id} g={g} tick={tick} openQuest={openQuest} note={k === 's' ? `Last touched ${fmtDate(g.updated_at.slice(0, 10))}` : k === 'r' && g.done_at ? `Won ${fmtDate(g.done_at.slice(0, 10))}` : null} />)}</ul> : <p className="empty">{none}</p>}
          </section>
        ))}
      </div>
    </div>
  )
}

/* ---------- Treasury ---------- */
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
      <Panel className="vault" title="Log treasure" icon="coin">
        <form className="snapform" onSubmit={submit}>
          <label className="f">Date<input type="date" aria-label="Snapshot date" value={date} onChange={(e) => setDate(e.target.value)} required /></label>
          <label className="f">Net worth<input type="number" step="any" min="0" inputMode="decimal" aria-label={`Net worth in ${MISSION.currency}`} placeholder="Amount" value={amount} onChange={(e) => setAmount(e.target.value)} required /></label>
          <label className="f">Note<input aria-label="Note" placeholder="Optional" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></label>
          <button className="btn go" type="submit"><Ic n="plus" size={16} />Log</button>
        </form>
      </Panel>
      <Panel className="chartp" title="Treasury" icon="chest"><div className="chart-skin"><WealthChart snaps={m.snaps} /></div></Panel>
      <Panel className="ledger" title="Ledger" icon="scroll" aside={<span className="count">{m.snaps.length}</span>}>
        {m.snaps.length === 0 ? <p className="empty">The vault is empty. Log your first snapshot above.</p> : (
          <div className="tw"><table>
            <thead><tr><th scope="col">Date</th><th scope="col" className="r">Net worth</th><th scope="col">Note</th><th scope="col"><span className="sr">Actions</span></th></tr></thead>
            <tbody>
              {[...m.snaps].reverse().map((s) => (
                <tr key={s.id}>
                  <td>{fmtDate(s.date)}</td><td className="r mono">{money(s.amount, false)}</td><td className="n">{s.note}</td>
                  <td className="r"><button className="icon-btn" aria-label={`Delete snapshot ${fmtDate(s.date)}`} onClick={() => confirm(`Delete snapshot from ${fmtDate(s.date)}?`) && snap.remove(s.id)}><Ic n="trash" size={16} /></button></td>
                </tr>
              ))}
            </tbody>
          </table></div>
        )}
      </Panel>
    </div>
  )
}
