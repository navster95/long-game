import { useEffect, useMemo, useRef, useState } from 'react'
import { MISSION, money, pct, date as fmtDate } from '../../mission.js'
import { today, short, STALE_DAYS, daysSince } from '../../derive.js'
import { popXY } from '../../popover.js'
import WealthChart from '../../WealthChart.jsx'
import Books from '../../Books.jsx'
import { Specimen, Ring, pe, HEADS } from './Flowers.jsx'
import { BEDS, FLOWERS, stageOf, STAGE_WORD, seasonOf, flowerStates, colPos, vinePoints, vineY, daysLate, growthSince } from './garden.js'
import './garden.css'

const isOverdue = (g) => !g.done && g.due && g.due < today()
const reducedNow = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
function useMq(q) {
  const [v, setV] = useState(() => typeof matchMedia === 'function' && matchMedia(q).matches)
  useEffect(() => { const mq = matchMedia(q), on = () => setV(mq.matches); mq.addEventListener('change', on); return () => mq.removeEventListener('change', on) }, [q])
  return v
}

const S = (d) => <path d={d} />
const ICONS = {
  drop: S('M12 3.500C9 8 6.500 10.800 6.500 14.200a5.500 5.500 0 0 0 11 0C17.500 10.800 15 8 12 3.500z'),
  leaf: S('M5 19C5 10 10 5 19 5c0 9-5 14-14 14zM5 19l8-8'),
  check: S('M5 12.500l4.500 4.500L19 7.500'),
  plus: S('M12 5v14M5 12h14'),
  trash: S('M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5'),
  close: S('M6 6l12 12M18 6L6 18'),
  undo: S('M9 7L4 12l5 5M4 12h9a5 5 0 0 1 0 10h-2'),
  flower: <><circle cx="12.00" cy="7.00" r="3" /><circle cx="16.76" cy="10.45" r="3" /><circle cx="14.94" cy="16.05" r="3" /><circle cx="9.06" cy="16.05" r="3" /><circle cx="7.24" cy="10.45" r="3" /><circle cx="12" cy="12" r="1.600" /></>,
  sprout: S('M12 21v-9M12 12C12 8 9 6 5 6c0 4 3 6 7 6zM12 14c0-3 2.500-5 7-5 0 3.500-3 5-7 5z'),
  moon: S('M20 14.500A8.500 8.500 0 0 1 9.500 4 8.500 8.500 0 1 0 20 14.500z'),
  seed: S('M12 4C8 8 8 15 12 20c4-5 4-12 0-16zM12 9v7'),
  wilt: S('M10 21V11c0-5 7-6 8-1M18 10l-2.500 3.500M10 17c-1-3-4-4-6-3'),
}
const Ic = ({ n, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{ICONS[n]}</svg>
)
const SEASON_ICON = { flourishing: 'flower', growing: 'sprout', dormant: 'moon' }
const STAGE_ICON = { bloom: 'flower', bud: 'leaf', sprout: 'sprout', seed: 'seed' }
const STAGE_NAME = { bloom: 'In bloom', bud: 'Bud', sprout: 'Sprout', seed: 'Seed' }

const LeafTag = ({ cat }) => (
  <span className={`grd-tag c-${cat}`}>
    <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16z" fill="var(--cat)" /></svg>
    {BEDS[cat].plain}
  </span>
)

/* A plant's growth meter: a stem that rises from seed to sprout to bud to bloom. */
function GrowthStem({ goal }) {
  const stage = stageOf(goal), p = goal.done ? 100 : goal.progress
  const top = 50 - (stage === 'seed' ? 0 : 6 + (30 * p) / 100)
  return (
    <span className="grd-gs" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-label={`Growth ${p}%, ${STAGE_WORD[stage].toLowerCase()}`}>
      <svg width="30" height="56" viewBox="0 0 30 56" aria-hidden="true" focusable="false">
        <path className="soil" d="M4 53C10 47 20 47 26 53Z" />
        {stage === 'seed' && <ellipse className="gd" cx="15" cy="46" rx="3" ry="2" />}
        {stage !== 'seed' && <path className="ln stem" d={`M15 51V${top}`} />}
        {stage === 'sprout' && <><path className="lf" d={pe(10, 4)} transform={`translate(15 ${top + 2}) rotate(-45)`} /><path className="lf" d={pe(10, 4)} transform={`translate(15 ${top + 2}) rotate(45)`} /></>}
        {(stage === 'bud' || stage === 'bloom') && <path className="lf" d={pe(11, 4)} transform={`translate(15 ${top + 16}) rotate(-58)`} />}
        {stage === 'bud' && <g transform={`translate(15 ${top})`}><path className="pa" d="M0 0C7 -2 7 -14 0 -16C-7 -14 -7 -2 0 0Z" /><path className="lf" d={pe(8, 3)} transform="rotate(-24)" /><path className="lf" d={pe(8, 3)} transform="rotate(24)" /></g>}
        {stage === 'bloom' && <><path className="lf" d={pe(11, 4)} transform={`translate(15 ${top + 22}) rotate(58)`} /><g transform={`translate(15 ${top})`}><Ring n={6} l={10} w={5} round /><circle className="gd" r="2" /></g></>}
      </svg>
    </span>
  )
}

/* ---------- the botanical plate ---------- */
function Plate({ m, onCan }) {
  const { milestones, latest } = m
  const states = flowerStates(milestones)
  const [hov, setHov] = useState(null), [foc, setFoc] = useState(null), [pin, setPin] = useState(null)
  const tip = pin ?? hov ?? foc
  useEffect(() => {
    if (tip == null) return
    const off = () => { setPin(null); setHov(null); setFoc(null) }
    const key = (e) => e.key === 'Escape' && off()
    const away = (e) => !e.target.closest?.('.grd-fbtn') && off()
    addEventListener('scroll', off, true); addEventListener('keydown', key); addEventListener('pointerdown', away)
    return () => { removeEventListener('scroll', off, true); removeEventListener('keydown', key); removeEventListener('pointerdown', away) }
  }, [tip])

  const tipX = latest ? (colPos(latest.amount) / 8) * 1000 : null
  const pts = tipX != null ? vinePoints(tipX) : []
  const vine = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  const wire = Array.from({ length: 126 }, (_, i) => `${i ? 'L' : 'M'}${i * 8} ${vineY(i * 8).toFixed(1)}`).join('')
  const leaves = pts.filter((_, i) => i % 5 === 2 && i < pts.length - 1).map(([x, y], i) => {
    const th = (Math.atan2(vineY(x + 4) - y, 4) * 180) / Math.PI
    return <path key={x} className="lf" d={pe(15, 5)} transform={`translate(${x} ${y}) rotate(${th + 90 + (i % 2 ? 62 : -62)})`} />
  })
  const label = (f, i) => {
    const st = states[i], ms = milestones[i]
    const word = st === 'bloom' ? `In bloom, reached ${fmtDate(ms.date)}` : st === 'bud' ? 'Next to bloom (a bud)' : st === 'sprout' ? 'A sprout, not yet in bud' : 'A seed, waiting'
    return `${f.name}, ${short(f.amount)}: ${word}`
  }
  const summary = `Botanical plate of eight flowers, one per milestone. ${FLOWERS.map(label).join('. ')}. ${latest ? `The vine on the trellis has climbed to ${money(latest.amount, false)} on a log scale.` : 'No snapshot yet, so no vine has started to climb.'}`
  const tipMs = tip != null && { f: FLOWERS[tip], st: states[tip], ms: milestones[tip] }
  const gap = tipMs && !tipMs.ms.reached && latest ? tipMs.f.amount - latest.amount : null

  return (
    <figure className="grd-plate" aria-label="Botanical plate: milestone flowers on a trellis">
      <figcaption className="sr">{summary}</figcaption>
      <header className="grd-plate-h">
        <span className="grd-cap" aria-hidden="true">Plate I</span><span className="grd-plate-t" aria-hidden="true">The Heirloom Border</span>
        <button type="button" className="grd-can" aria-label="Watering can" onClick={onCan}>
          <svg width="30" height="26" viewBox="0 0 30 26" fill="none" stroke="currentColor" strokeWidth="1.300" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 9h13v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM5 12H2v-2M18 12.500l8-6.500M24.500 4.500l3 2.500M5 9c0-4 12-4 13 0M18 12h3" /></svg>
        </button>
      </header>
      <div className="grd-plate-box">
        <svg viewBox="0 6 1000 294" aria-hidden="true" focusable="false">
          <defs>
            <pattern id="grd-lat" width="54" height="54" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0H54M0 0V54" /></pattern>
            <filter id="grd-wc" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="2" seed="4" result="n" /><feDisplacementMap in="SourceGraphic" in2="n" scale="2.600" /></filter>
            <filter id="grd-halo" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9" /></filter>
          </defs>
          <rect className="lat" x="0" y="6" width="1000" height="264" fill="url(#grd-lat)" />
          <path className="wire" d={wire} />
          {vine && <path className="vine" d={vine} />}
          {leaves}
          {tipX != null && <g transform={`translate(${tipX} ${vineY(tipX)})`}><circle className="tip-halo" r="9" /><circle className="gd" r="4.200" /></g>}
          <path className="ground" d="M0 270C120 264 240 274 360 268S600 262 720 270 900 266 1000 270V300H0Z" />
          <path className="ln" d="M0 270C120 264 240 274 360 268S600 262 720 270 900 266 1000 270" />
          {FLOWERS.map((f, i) => (
            <g key={f.name} className={`sp sp-${i} st-${states[i]}`} transform={`translate(${i * 125 + 62.500} 270) scale(1.2) translate(-60 -230)`}>
              {states[i] === 'bloom' && <circle className="halo" cx={HEADS[i][0]} cy={HEADS[i][1]} r={i === 7 ? 62 : 46} />}
              <g filter="url(#grd-wc)"><Specimen i={i} stage={states[i]} /></g>
            </g>
          ))}
        </svg>
        <div className="grd-cols">
          {FLOWERS.map((f, i) => (
            <button key={f.name} type="button" className={`grd-fbtn${tip === i ? ' on' : ''}${pin === i ? ' pinned' : ''}`} aria-label={label(f, i)} aria-pressed={pin === i}
              onMouseEnter={() => setHov(i)} onMouseLeave={() => setHov(null)} onFocus={() => setFoc(i)} onBlur={() => setFoc(null)}
              onClick={() => setPin((p) => (p === i ? null : i))} />
          ))}
        </div>
        {latest && tipX != null && (
          <span className="grd-here" aria-hidden="true" style={{ left: `${tipX / 10}%`, top: `${((vineY(tipX) - 6) / 294) * 100}%`, transform: `translate(-${Math.min(1, Math.max(0, tipX / 1000)) * 100}%, -170%)` }}>
            You are here <b>{short(latest.amount)}</b>
          </span>
        )}
        {tipMs && (
          <div className="grd-tip" aria-hidden="true" style={{ left: `${((tip + 0.5) / 8) * 100}%`, top: '30%', ...popXY((tip + 0.5) / 8, 0.5) }}>
            <b>{tipMs.f.name}</b>
            <span>{money(tipMs.f.amount, false)} · {tipMs.st === 'bloom' ? `In bloom since ${fmtDate(tipMs.ms.date)}` : tipMs.st === 'bud' ? 'A bud, next to open' : tipMs.st === 'sprout' ? 'A sprout' : 'A seed, waiting'}</span>
            {gap > 0 && <em>{money(gap, false)} to go</em>}
          </div>
        )}
      </div>
      <div className="grd-labels" aria-hidden="true">
        {FLOWERS.map((f, i) => (
          <div key={f.name} className={`grd-lab st-${states[i]}`}>
            <span className="nm">{f.name}</span><span className="am">{short(f.amount)}</span>
            <span className="stw"><Ic n={STAGE_ICON[states[i]]} size={12} />{STAGE_NAME[states[i]]}</span>
          </div>
        ))}
      </div>
      <ol className="grd-index" aria-hidden="true">
        {FLOWERS.map((f, i) => (
          <li key={f.name} className={`st-${states[i]}`}><b>{f.name}</b> {short(f.amount)}<span><Ic n={STAGE_ICON[states[i]]} size={12} />{STAGE_NAME[states[i]]}</span></li>
        ))}
      </ol>
    </figure>
  )
}

/* ---------- dashboard ---------- */
function Seed({ m }) {
  const [date, setDate] = useState(today()), [amount, setAmount] = useState('')
  const ok = amount !== '' && Number.isFinite(+amount) && +amount >= 0 && date
  const submit = (e) => { e.preventDefault(); if (ok) m.snap.add({ date, amount: +amount, note: 'First seed' }).then(() => setAmount('')) }
  return (
    <form className="grd-seedform" onSubmit={submit}>
      <label><span>Net worth today</span><input type="number" inputMode="decimal" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 75000" /></label>
      <label><span>As of</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <button className="grd-btn primary" disabled={!ok}><Ic n="seed" />Plant the seed</button>
    </form>
  )
}

function Meta({ g }) {
  const stage = stageOf(g), late = isOverdue(g)
  return (
    <div className="grd-meta">
      <LeafTag cat={g.category} />
      <span className="grd-stage">{STAGE_WORD[stage]} · {g.done ? 100 : g.progress}%</span>
      {g.done ? <span className="grd-badge bloom"><Ic n="flower" size={13} />IN BLOOM</span> : null}
      {late && <span className="grd-badge water"><Ic n="drop" size={13} />NEEDS WATER<small>{daysLate(g.due, today())}d overdue</small></span>}
      {g.due && !late && <span className="grd-due">Due {fmtDate(g.due)}</span>}
    </div>
  )
}

function Dashboard({ m, go, onCan }) {
  const { latest, progress, pace, requiredGrowth, countdown, categories, upNext } = m
  const season = seasonOf(pace)
  const note = { ahead: `${short(Math.abs(pace.diff || 0))} ahead of the pace curve`, behind: `${short(Math.abs(pace.diff || 0))} behind the pace curve`, baseline: 'First seed planted; the pace curve starts here', none: 'Waiting for a first seed' }[pace.status]
  return (
    <>
      <section className="grd-hero">
        <div className="grd-hero-l">
          {latest ? (
            <>
              <p className="grd-eyebrow">The garden today · {fmtDate(latest.date)}</p>
              <h1 className="grd-big"><span className="sr">Net worth </span>{money(latest.amount, false)}</h1>
              <p className="grd-sub">of {money(MISSION.target)}, <i>{pct(progress)}</i> of the way to the Heirloom Garden.</p>
            </>
          ) : (
            <>
              <p className="grd-eyebrow">{MISSION.name} · day one</p>
              <h1 className="grd-big small">Every garden starts with a seed: <i>plant your starting net worth</i></h1>
              <Seed m={m} />
            </>
          )}
        </div>
        <aside className="grd-packet" aria-label="Seed packet: the deadline">
          <span className="grd-cap">Seed packet · No. {MISSION.year}</span>
          <p className="grd-packet-l">Full bloom · <time dateTime={MISSION.deadline}>{fmtDate(MISSION.deadline)}</time><span className="grd-dot"> · </span><b>{countdown.days.toLocaleString()} days</b></p>
          <p className="grd-packet-s">{countdown.years} years and {countdown.restDays} days in the sun</p>
        </aside>
      </section>

      <dl className="grd-facts">
        <div className={`grd-season s-${season.key}`}><dt>Season</dt><dd><Ic n={SEASON_ICON[season.key]} size={18} /><b>{season.word}</b><small>{note}</small></dd></div>
        <div><dt>Required growth</dt><dd><b>{requiredGrowth == null ? 'Not yet known' : `${(requiredGrowth * 100).toFixed(1)}% a year`}</b><small>to reach {money(MISSION.target)} by {MISSION.deadline.slice(0, 4)}</small></dd></div>
        <div><dt>Garden beds</dt><dd><b>{m.totals.done} of {m.totals.goals} in bloom</b><small>{m.totals.open} still growing</small></dd></div>
      </dl>

      <Plate m={m} onCan={onCan} />

      <h2 className="grd-h2"><span>The beds</span><i>three gardens, one border</i></h2>
      <div className="grd-beds">
        {Object.entries(BEDS).map(([k, b]) => {
          const c = categories[k]
          return (
            <button key={k} type="button" className={`grd-bed c-${k}`} onClick={() => go(k)}>
              <span className="grd-cap">{b.plain} · {b.word}</span>
              <strong>{b.name}</strong>
              <span className="grd-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.avgProgress} aria-label={`${b.name} average growth ${c.avgProgress}%`}><i style={{ width: `${c.avgProgress}%` }} /></span>
              <span className="grd-bed-n">{c.avgProgress}% grown · {c.open} growing · {c.done} in bloom</span>
            </button>
          )
        })}
      </div>

      <h2 className="grd-h2"><span>Next to tend</span><i>due soonest, then furthest along</i></h2>
      {upNext.length === 0 ? <p className="grd-quiet">Nothing is waiting. Plant something in a bed above.</p> : (
        <ul className="grd-list">
          {upNext.map((g) => (
            <li key={g.id} className="grd-plant"><div className="grd-row">
              <GrowthStem goal={g} />
              <div className="grd-main">
                <button type="button" className="grd-title" onClick={() => go(g.category, g)}>{g.title}</button>
                <Meta g={g} />
              </div>
            </div></li>
          ))}
        </ul>
      )}
    </>
  )
}

/* ---------- goals ---------- */
function Editor({ g, m, onClose, moved }) {
  const [title, setTitle] = useState(g.title), [notes, setNotes] = useState(g.notes || ''), [prog, setProg] = useState(g.progress)
  const commitProg = () => { if (+prog !== g.progress) m.goal.patch(g.id, { progress: +prog }) }
  const commitTitle = () => { const t = title.trim(); if (t && t !== g.title) m.goal.patch(g.id, { title: t }); else if (!t) setTitle(g.title) }
  const remove = async () => { if (confirm(`Remove "${g.title}" from the garden?`)) { await m.goal.remove(g.id); onClose(false) } }
  return (
    <div className="grd-ed" id={`grd-ed-${g.id}`} role="group" aria-label={`Edit ${g.title}`}>
      <label className="grd-f wide"><span>Title</span><input value={title} aria-label="Plant title" onChange={(e) => setTitle(e.target.value)} onBlur={commitTitle} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
      <fieldset className="grd-f wide"><legend>Bed</legend>
        <div className="grd-radios">
          {Object.entries(BEDS).map(([k, b]) => (
            <label key={k} className={`grd-radio c-${k}`}>
              <input type="radio" name={`cat-${g.id}`} checked={g.category === k} onChange={() => { moved(k); m.goal.patch(g.id, { category: k }) }} />
              <span><svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20C4 10 10 4 20 4c0 10-6 16-16 16z" fill="var(--cat)" /></svg>{b.plain}<small>{b.name}</small></span>
            </label>
          ))}
        </div>
      </fieldset>
      <label className="grd-f"><span>Growth <b>{prog}%</b></span>
        <input type="range" min="0" max="100" step="1" value={prog} aria-label="Progress" aria-valuetext={`${prog}%, ${STAGE_WORD[stageOf({ done: g.done, progress: +prog })].toLowerCase()}`}
          onChange={(e) => setProg(+e.target.value)} onPointerUp={commitProg} onKeyUp={commitProg} onBlur={commitProg} />
      </label>
      <label className="grd-f"><span>Due date</span><input type="date" value={g.due || ''} aria-label="Due date" onChange={(e) => m.goal.patch(g.id, { due: e.target.value || null })} /></label>
      <label className="grd-f wide"><span>Notes</span><textarea rows="3" value={notes} aria-label="Notes" onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (g.notes || '') && m.goal.patch(g.id, { notes })} /></label>
      <div className="grd-ed-actions">
        <button type="button" className="grd-btn danger" onClick={remove}><Ic n="trash" />Delete plant</button>
        <button type="button" className="grd-btn" onClick={() => onClose(true)}><Ic n="close" />Close</button>
      </div>
    </div>
  )
}

function Bed({ m, cat, filter, setFilter, openId, setOpenId, setView, onBloom }) {
  const b = BEDS[cat], list = m.goals.filter((g) => g.category === cat)
  const open = list.filter((g) => !g.done), done = list.filter((g) => g.done)
  const shown = (filter === 'done' ? done : open).slice().sort((a, c) => (a.due || '9999').localeCompare(c.due || '9999'))
  const [title, setTitle] = useState(''), [due, setDue] = useState('')
  const add = (e) => { e.preventDefault(); const t = title.trim(); if (!t) return; m.goal.add({ title: t, category: cat, ...(due ? { due } : {}) }).then(() => { setTitle(''); setDue('') }) }
  return (
    <>
      <header className="grd-bedhead">
        <p className="grd-eyebrow">{b.plain} · {b.word}</p>
        <h1>{b.name}</h1>
        <p className="grd-sub"><i>{b.blurb}</i></p>
      </header>
      <form className="grd-add" onSubmit={add}>
        <label className="grd-f grow"><span>Plant something new</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`What will you grow in the ${b.name}?`} aria-label={`New plant for the ${b.name}`} /></label>
        <label className="grd-f"><span>Due (optional)</span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date for new plant" /></label>
        <button className="grd-btn primary" disabled={!title.trim()}><Ic n="plus" />Plant</button>
      </form>
      <div className="grd-seg" role="radiogroup" aria-label="Show">
        {[['active', 'Active', open.length], ['done', 'Done', done.length]].map(([k, l, n]) => (
          <label key={k} className={filter === k ? 'on' : ''}><input type="radio" name="grd-filter" checked={filter === k} onChange={() => setFilter(k)} /><span>{l}<small>{n}</small></span></label>
        ))}
      </div>
      {shown.length === 0 ? <p className="grd-quiet">{filter === 'done' ? 'Nothing in bloom here yet. Tend a plant and it will open.' : list.length ? 'Every plant here is in bloom.' : `The ${b.name} is bare soil. Plant the first seed above.`}</p> : (
        <ul className="grd-list">
          {shown.map((g) => (
            <li key={g.id} id={`grd-g-${g.id}`} className={`grd-plant st-${stageOf(g)}${openId === g.id ? ' open' : ''}`}>
              <div className="grd-row">
                <GrowthStem goal={g} />
                <div className="grd-main">
                  <button type="button" id={`grd-t-${g.id}`} className="grd-title" aria-expanded={openId === g.id} aria-controls={`grd-ed-${g.id}`} onClick={() => setOpenId(openId === g.id ? null : g.id)}>{g.title}</button>
                  <Meta g={g} />
                </div>
                <button type="button" className={`grd-tick${g.done ? ' undo' : ''}`} aria-label={`${g.done ? 'Reopen' : 'Mark in bloom'}: ${g.title}`} onClick={(e) => { const r = e.currentTarget.getBoundingClientRect(); setOpenId(null); onBloom(g, r) }}>
                  <Ic n={g.done ? 'undo' : 'check'} />{g.done ? 'Reopen' : 'Mark in bloom'}
                </button>
              </div>
              {openId === g.id && <Editor key={g.id} g={g} m={m} onClose={(back) => { setOpenId(null); if (back) setTimeout(() => document.getElementById(`grd-t-${g.id}`)?.focus(), 0) }} moved={setView} />}
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

/* ---------- journal ---------- */
function Journal({ m, go }) {
  const secs = [
    ['drop', 'Needs water', 'Past their due date.', m.overdue, (g) => `${daysLate(g.due, today())} days overdue`],
    ['wilt', 'Wilting', `Untouched for ${STALE_DAYS}+ days.`, m.stalled, (g) => `Last tended ${Math.floor(daysSince(g.updated_at))} days ago`],
    ['leaf', 'Almost blooming', 'Three quarters grown or more.', m.almost, (g) => `${g.progress}% grown`],
    ['flower', 'In bloom', 'Opened in the last 30 days.', m.recent, (g) => `Bloomed ${fmtDate(String(g.done_at).slice(0, 10))}`],
  ]
  const none = { drop: 'Everything is watered.', wilt: 'Nothing is wilting.', leaf: 'No buds near opening yet.', flower: 'No blooms in the last month.' }
  return (
    <>
      <header className="grd-bedhead"><p className="grd-eyebrow">Review · a walk round the beds</p><h1>Garden Journal</h1><p className="grd-sub"><i>What needs a little attention, and what is nearly there.</i></p></header>
      <div className="grd-journal">
        {secs.map(([ic, name, hint, list, when]) => (
          <section key={name} className="grd-jsec" aria-labelledby={`grd-j-${ic}`}>
            <h2 id={`grd-j-${ic}`}><Ic n={ic} size={18} />{name}<span className="n">{list.length}</span></h2>
            <p className="grd-hint">{hint}</p>
            {list.length === 0 ? <p className="grd-quiet">{none[ic]}</p> : (
              <ul className="grd-jl">
                {list.map((g) => (
                  <li key={g.id}><button type="button" className="grd-title" onClick={() => go(g.category, g)}>{g.title}</button><div className="grd-meta"><LeafTag cat={g.category} /><span className="grd-due">{when(g)}</span></div></li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </>
  )
}

/* ---------- harvest ---------- */
function Harvest({ m }) {
  const [date, setDate] = useState(today()), [amount, setAmount] = useState(''), [note, setNote] = useState('')
  const ok = amount !== '' && Number.isFinite(+amount) && +amount >= 0 && date
  const submit = (e) => { e.preventDefault(); if (ok) m.snap.add({ date, amount: +amount, ...(note.trim() ? { note: note.trim() } : {}) }).then(() => { setAmount(''); setNote('') }) }
  const rows = m.snaps.map((s, i) => ({ ...s, no: i + 1, growth: i ? growthSince(m.snaps[i - 1].amount, s.amount) : null })).reverse()
  const del = (s) => { if (confirm(`Remove the ${fmtDate(s.date)} entry from the ledger?`)) m.snap.remove(s.id) }
  return (
    <>
      <header className="grd-bedhead"><p className="grd-eyebrow">Wealth · the seed catalogue</p><h1>The Harvest</h1><p className="grd-sub"><i>Each snapshot is a basket carried in from the garden.</i></p></header>
      <form className="grd-add" onSubmit={submit}>
        <label className="grd-f"><span>Snapshot date</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Snapshot date" /></label>
        <label className="grd-f"><span>Net worth</span><input type="number" inputMode="decimal" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Net worth amount" placeholder="e.g. 340000" /></label>
        <label className="grd-f grow"><span>Note (optional)</span><input value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" placeholder="A bonus, a good quarter" /></label>
        <button className="grd-btn primary" disabled={!ok}><Ic n="plus" />Add to ledger</button>
      </form>
      <section className="grd-chartbox" aria-label="Harvest chart"><WealthChart snaps={m.snaps} /></section>
      <h2 className="grd-h2"><span>The ledger</span><i>newest first</i></h2>
      {rows.length === 0 ? <p className="grd-quiet">The ledger is empty. Log a first snapshot above.</p> : (
        <table className="grd-ledger">
          <thead><tr><th scope="col">Lot</th><th scope="col">Date</th><th scope="col" className="r">Net worth</th><th scope="col" className="r">Since last</th><th scope="col">Note</th><th scope="col"><span className="sr">Remove</span></th></tr></thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td data-l="Lot" className="lot">No. {String(s.no).padStart(3, '0')}</td>
                <td data-l="Date">{fmtDate(s.date)}</td>
                <td data-l="Net worth" className="r amt">{money(s.amount, false)}</td>
                <td data-l="Since last" className="r">{s.growth == null ? '·' : `${s.growth >= 0 ? '+' : '−'}${Math.abs(s.growth * 100).toFixed(1)}%`}</td>
                <td data-l="Note" className="note">{s.note || ''}</td>
                <td className="x"><button type="button" className="grd-ibtn" aria-label={`Delete snapshot ${fmtDate(s.date)}`} onClick={() => del(s)}><Ic n="trash" /></button></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  )
}

/* ---------- ambient and effects ---------- */
const FLIES = Array.from({ length: 14 }, (_, i) => ({ x: (i * 37 + 11) % 97, y: (i * 53 + 17) % 89, d: 5 + ((i * 7) % 6), dl: -((i * 3) % 7), s: 3 + (i % 3) }))
const Butterfly = () => (
  <svg width="34" height="26" viewBox="0 0 34 26" aria-hidden="true"><g className="wings"><path d="M17 13C10 2 2 3 3 10c1 5 9 5 14 3zM17 13C24 2 32 3 31 10c-1 5-9 5-14 3z" fill="var(--bf)" stroke="var(--ln)" strokeWidth=".8" /><path d="M17 13C11 20 6 24 9 21c4-1 7-4 8-8zM17 13c6 7 11 11 8 8-4-1-7-4-8-8z" fill="var(--bf2)" stroke="var(--ln)" strokeWidth=".8" /></g><path d="M17 8v12" stroke="var(--ln)" strokeWidth="1.200" /></svg>
)

const NAV = [['garden', 'The Garden'], ['learn', 'Herb Garden'], ['apply', 'Kitchen Garden'], ['side', 'Wildflower Meadow'], ['journal', 'Garden Journal'], ['harvest', 'The Harvest'], ['books', 'Reading Nook']]
const BOOK_LABELS = { eyebrow: 'Reading nook · books to grow into', title: 'The Reading Nook', sub: 'What to read next, in planting order, and which bed each book will feed.', add: 'Plant a book', queue: 'Planting order', next: 'Sow next', finished: 'Harvested', empty: 'The tray is empty. Plant the first book above.', noneFinished: 'Nothing harvested yet.' }

export default function Garden({ m }) {
  const [view, setView] = useState('garden'), [filter, setFilter] = useState('active'), [openId, setOpenId] = useState(null)
  const [fx, setFx] = useState(null), [say, setSay] = useState(''), [taps, setTaps] = useState(0), [flutter, setFlutter] = useState(0)
  const dark = useMq('(prefers-color-scheme: dark)'), reduce = useMq('(prefers-reduced-motion: reduce)')

  const movedRef = useRef(false)
  useEffect(() => { if (movedRef.current) { movedRef.current = false; document.querySelector('.grd-ed input[type=radio]:checked')?.focus() } }, [view])
  const moveTo = (v) => { movedRef.current = true; setView(v) } // editor follows the plant to its new bed
  const go = (v, g) => {
    setView(v)
    if (g) { setFilter(g.done ? 'done' : 'active'); setOpenId(g.id) } else setOpenId(null)
  }
  useEffect(() => { if (openId && view !== 'garden' && view !== 'journal') document.getElementById(`grd-g-${openId}`)?.scrollIntoView({ block: 'nearest' }) }, [openId, view])
  useEffect(() => {
    if (!openId) return
    const key = (e) => { if (e.key === 'Escape') { setOpenId(null); setTimeout(() => document.getElementById(`grd-t-${openId}`)?.focus(), 0) } }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  }, [openId])
  useEffect(() => { if (!fx) return; const t = setTimeout(() => setFx(null), 950); return () => clearTimeout(t) }, [fx])
  useEffect(() => { if (!flutter) return; const t = setTimeout(() => setFlutter(0), 1100); return () => clearTimeout(t) }, [flutter])
  useEffect(() => { if (!taps) return; const t = setTimeout(() => setTaps(0), 1600); return () => clearTimeout(t) }, [taps])

  const bloom = async (g, rect) => {
    const r = await m.goal.toggle(g)
    if (!r) return
    setSay(r.done ? `${g.title} is in bloom.` : `${g.title} reopened and growing again.`)
    if (r.done && !reducedNow()) setFx({ k: Date.now(), x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 })
  }
  const can = () => {
    const n = taps + 1
    if (n >= 3) { setTaps(0); setSay('Butterflies flutter through the garden.'); if (!reducedNow()) setFlutter(Date.now()) } else setTaps(n)
  }
  const fireflies = useMemo(() => FLIES.map((f, i) => <i key={i} style={{ left: `${f.x}%`, top: `${f.y}%`, width: f.s, height: f.s, animationDuration: `${f.d}s`, animationDelay: `${f.dl}s` }} />), [])

  if (!m.loaded) return <div className="skin-garden"><p className="grd-quiet" style={{ padding: 40 }}>Loading the garden…</p></div>
  return (
    <div className="skin-garden">
      {dark && !reduce && <div className="grd-flies" aria-hidden="true">{fireflies}</div>}
      <div className="grd-wrap">
        <header className="grd-top">
          <div className="grd-brand">
            <svg width="26" height="30" viewBox="0 0 26 30" fill="none" stroke="currentColor" strokeWidth="1.200" strokeLinecap="round" aria-hidden="true"><path d="M13 29C13 20 13 12 13 4M13 22C8 22 5 19 5 14c5 0 8 3 8 8zM13 16c0-4 3-7 8-7 0 5-3 8-8 7zM13 6c-2-2-2-4 0-5 2 1 2 3 0 5z" /></svg>
            <div><span className="grd-cap">{MISSION.name}</span><span className="grd-brand-t">Botanical <i>Garden</i></span></div>
          </div>
          <nav aria-label="Garden sections">
            {NAV.map(([k, l]) => <button key={k} type="button" className={view === k ? 'on' : ''} aria-current={view === k ? 'page' : undefined} onClick={() => go(k)}>{l}</button>)}
          </nav>
        </header>
        {m.error && <div className="grd-err" role="alert">{m.error}<button type="button" className="grd-btn" onClick={m.clearError}>Dismiss</button></div>}
        <main className="grd-page" key={view}>
          {view === 'garden' && <Dashboard m={m} go={go} onCan={can} />}
          {BEDS[view] && <Bed m={m} cat={view} filter={filter} setFilter={setFilter} openId={openId} setOpenId={setOpenId} setView={moveTo} onBloom={bloom} />}
          {view === 'journal' && <Journal m={m} go={go} />}
          {view === 'harvest' && <Harvest m={m} />}
          {view === 'books' && <Books m={m} labels={BOOK_LABELS} />}
        </main>
      </div>
      <div className="sr" role="status" aria-live="polite">{say}</div>
      {fx && !reduce && (
        <div className="grd-fx" aria-hidden="true" style={{ left: fx.x, top: fx.y }} key={fx.k}>
          {Array.from({ length: 9 }, (_, i) => <i key={i} style={{ '--dx': `${(i - 4) * 14 + (i % 2 ? 6 : -6)}px`, '--r': `${((i * 67) % 140) - 70}deg`, animationDelay: `${i * 30}ms` }} />)}
          <b>IN BLOOM</b>
        </div>
      )}
      {flutter > 0 && !reduce && <div className="grd-bfs" aria-hidden="true" key={flutter}>{[0, 1, 2].map((i) => <span key={i} style={{ '--y': `${18 + i * 22}vh`, animationDelay: `${i * 90}ms` }}><Butterfly /></span>)}</div>}
    </div>
  )
}
