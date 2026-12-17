// Home: the eight-domino hero, the time slider, and the numbers behind it.
import { useEffect, useRef, useState } from 'react'
import { MISSION, money, pct, date as fmtDate } from '../../mission.js'
import { CATEGORIES, FLOOR, short, today } from '../../derive.js'
import { frontOf, restingFront, amountAt, pipsOf, daysLate, MILESTONE_PIPS } from './fable2.js'
import { ROOMS, PipFace, PipMeter } from './Scene.jsx'
import Stage from './Stage.jsx'
import { Mosaic, SnapForm } from './Bits.jsx'

const DAY = 86_400_000

function Hero({ m, sound, setSound, pick, heroRef }) {
  const { milestones, latest, first } = m
  const amount = latest?.amount ?? 0
  const front = restingFront(milestones, amount, FLOOR), next = Math.min(7, Math.floor(front)), allDown = front >= 8
  const [mode, setMode] = useState('rest'), [v, setV] = useState(null)
  const [run, setRun] = useState({ k: 1, from: 0, to: front, base: 0.15, wait: 0.35 })
  const flagRef = useRef(null), timer = useRef(0), pokes = useRef([])
  const [sel, setSel] = pick
  useEffect(() => () => clearTimeout(timer.current), [])

  /* time: from the first snapshot to the deadline, opening on today */
  const t0 = first ? +new Date(first.date) : Date.now()
  const t1 = Math.max(+new Date(MISSION.deadline), t0 + DAY, Date.now())
  const todayV = Math.round(((Date.now() - t0) / (t1 - t0)) * 1000)
  const when = new Date(t0 + ((t1 - t0) * (v ?? todayV)) / 1000)
  const then = amountAt(when, m.snaps)
  const shown = v == null ? front : frontOf(then.amount ?? 0, milestones.map((x) => x.amount), FLOOR)

  const rest = () => { clearTimeout(timer.current); setMode('rest'); setV(null) }
  useEffect(() => { if (sel != null) rest() }, [sel]) // choosing a milestone anywhere brings the line back to today
  const play = (kind, opts) => { clearTimeout(timer.current); setSel(null); setV(null); setMode(kind); setRun((r) => ({ k: r.k + 1, ...opts })) }
  const push = () => play('push', { from: 0, to: 8, base: 0.26, wait: 0.7 })
  const done = (kind) => { if (kind === 'push' || kind === 'beyond') { clearTimeout(timer.current); timer.current = setTimeout(rest, kind === 'push' ? 2200 : 7500) } }
  const poke = (i) => {
    if (mode !== 'rest') return rest()
    setSel(sel === i ? null : i)
    if (i !== 7) { pokes.current = []; return }
    // Easter egg: knock on the black domino three times and the chain carries on past your target.
    const t = Date.now()
    pokes.current = [...pokes.current.filter((x) => t - x < 2500), t]
    if (pokes.current.length >= 3) { pokes.current = []; play('beyond', { from: front, to: 28, base: 0.32, wait: 0.3 }) }
  }

  const j = sel ?? next, ms = milestones[j], gap = ms.amount - amount
  const note = ms.reached ? `Down since ${fmtDate(ms.date)}` : j === next ? `Next to fall: ${money(gap)} to go` : `Standing: ${money(gap)} to go`
  const busy = mode === 'push' || mode === 'beyond'
  const alt = `Eight dominoes, each one and a half times the last, one per milestone. ${milestones.filter((x) => x.reached).length} have fallen. ${allDown ? 'The last one is down.' : `The next, ${money(milestones[next].amount)}, is leaning.`}`

  return (
    <section className={`f2-hero${busy ? ' busy' : ''}${latest ? '' : ' empty'}`} ref={heroRef} aria-label="Net worth">
      <div className="f2-stage">
        <Stage pal={ROOMS.run} front={shown} mode={mode} run={run} sel={sel} labels={milestones.map((x) => short(x.amount))} label={alt} sound={sound} onPick={poke} onDone={done} flagRef={flagRef} />
        <div className="f2-flag" ref={flagRef}><b>{money(ms.amount)}</b><span>{note}</span></div>
      </div>

      <div className="f2-say">
        {latest ? (
          <>
            <p className="f2-lead">Net worth, {fmtDate(latest.date)}</p>
            <h1 className="f2-sum"><span className="sr">{money(latest.amount, false)}</span><Mosaic text={money(latest.amount, false)} className="xl" /></h1>
            <p className="f2-lead big">{pct(m.progress)} of the way to {money(MISSION.target)}</p>
          </>
        ) : (
          <>
            <h1 className="f2-h1">Every giant falls to something small.</h1>
            <p className="f2-lead">A domino can topple one 1.5 times its size. Eight of them reach {money(MISSION.target)}. Start with what you have today.</p>
            <SnapForm m={m} first />
          </>
        )}
      </div>
      {busy && <p className="f2-cry" role="status">{mode === 'push' ? 'Each one topples the next, half as big again.' : 'Start with a domino 5 mm tall. Number 29 stands 426 m, taller than the roof of the Empire State Building. You only need eight.'}</p>}

      <div className="f2-drive">
        <div className="f2-btns">
          <button type="button" className="f2-btn solid big" onClick={busy ? rest : push}>{busy ? 'Back to today' : 'Push the first one'}</button>
          <button type="button" className="f2-btn ghost" onClick={() => setSound(!sound)}>Sound {sound ? 'on' : 'off'}</button>
        </div>
        {first && (
          <div className="f2-time">
            <div className="f2-time-top">
              <label htmlFor="f2-year">Drag through the years</label>
              <output htmlFor="f2-year">{v == null ? 'Today' : <><b>{fmtDate(when, { day: undefined })}</b> {money(then.amount)} <span>{then.known ? 'recorded' : 'at the growth you need'}</span></>}</output>
            </div>
            <input id="f2-year" type="range" min="0" max="1000" step="1" value={v ?? todayV} aria-valuetext={`${fmtDate(when)}, ${money(then.amount, false)}`}
              onChange={(e) => { clearTimeout(timer.current); setSel(null); setMode('scrub'); setV(+e.target.value) }} />
            <div className="f2-time-ends"><span>{fmtDate(first.date, { day: undefined })}</span>{v != null && <button type="button" onClick={rest}>Back to today</button>}<span>{fmtDate(MISSION.deadline, { day: undefined })}</span></div>
          </div>
        )}
      </div>
    </section>
  )
}

function Facts({ m }) {
  const { countdown: c, pace, requiredGrowth: rg, latest } = m
  const gap = pace.diff == null ? '' : money(Math.abs(pace.diff))
  const [paceBig, paceSmall] = {
    ahead: [`${gap} ahead`, 'of a steady climb from your first snapshot to the target.'],
    behind: [`${gap} behind`, 'a steady climb from your first snapshot to the target.'],
    baseline: ['Baseline set', 'Add a second snapshot to see if you are ahead or behind.'],
    none: ['No pace yet', 'It starts with your first snapshot.'],
  }[pace.status]
  const met = latest && latest.amount >= MISSION.target
  return (
    <section className="f2-facts" aria-label="Where you stand">
      <div className="f2-count">
        <p className="sr">{c.days.toLocaleString(MISSION.locale)} days left</p>
        <Mosaic text={c.days.toLocaleString(MISSION.locale)} className="lg" />
        <p>days until {fmtDate(MISSION.deadline)}.<br />That is {c.years} {c.years === 1 ? 'year' : 'years'} and {c.restDays} {c.restDays === 1 ? 'day' : 'days'}.</p>
      </div>
      <div><h2>Pace</h2><strong>{paceBig}</strong><p>{paceSmall}</p></div>
      <div><h2>Growth you need</h2><strong>{met ? 'Target met' : rg == null ? 'Not known yet' : `${pct(rg)} a year`}</strong><p>{met ? `You are past ${money(MISSION.target)}.` : `every year, to reach ${money(MISSION.target)} by ${MISSION.year}.`}</p></div>
    </section>
  )
}

function Milestones({ m, choose }) {
  const next = m.milestones.findIndex((x) => !x.reached)
  return (
    <section className="f2-sec" aria-labelledby="f2-ms">
      <h2 id="f2-ms" className="f2-h2">Eight dominoes to {money(MISSION.target)}</h2>
      <ol className="f2-ms">
        {m.milestones.map((x, i) => (
          <li key={i}>
            <button type="button" className={`${x.reached ? 'down' : i === next ? 'next' : 'up'}${i === 7 ? ' last' : ''}`} onClick={() => choose(i)}>
              <span className="f2-bone"><PipFace n={MILESTONE_PIPS[i][0]} /><PipFace n={MILESTONE_PIPS[i][1]} /></span>
              <b>{money(x.amount)}</b>
              <small>{x.reached ? `Fell ${fmtDate(x.date)}` : i === next ? `Next, ${money(x.amount - (m.latest?.amount ?? 0))} to go` : 'Standing'}</small>
            </button>
          </li>
        ))}
      </ol>
    </section>
  )
}

export default function Home({ m, go, sound, setSound }) {
  const pick = useState(null), heroRef = useRef(null)
  const choose = (i) => { pick[1](i); heroRef.current?.scrollIntoView({ block: 'start' }) }
  return (
    <>
      <Hero m={m} sound={sound} setSound={setSound} pick={pick} heroRef={heroRef} />
      <Facts m={m} />
      <Milestones m={m} choose={choose} />
      <section className="f2-rooms" aria-label="Goals by category">
        {Object.entries(CATEGORIES).map(([k, c]) => {
          const x = m.categories[k]
          return (
            <button key={k} type="button" style={{ '--bg': ROOMS[k].bg, '--shade': ROOMS[k].shadow }} onClick={() => go(k)}>
              <PipMeter pips={x.total ? pipsOf(x.avgProgress, x.done === x.total) : 0} />
              <span><strong>{c.label}</strong><span>{c.hint}</span><em>{x.total ? `${x.avgProgress}% on average. ${x.open} standing, ${x.done} down.` : 'Nothing lined up yet.'}</em></span>
            </button>
          )
        })}
      </section>
      <section className="f2-sec" aria-labelledby="f2-next">
        <h2 id="f2-next" className="f2-h2">Up next</h2>
        {m.upNext.length === 0 ? <p className="f2-none">Nothing is lined up. Open Learn, Apply or Side and stand up a goal.</p> : (
          <ul className="f2-next">
            {m.upNext.map((g) => (
              <li key={g.id}>
                <button type="button" onClick={() => go(g.category, g)}>
                  <span className="f2-chip" style={{ background: ROOMS[g.category].bg }}><PipMeter pips={pipsOf(g.progress, g.done)} /></span>
                  <span className="f2-next-t"><b>{g.title}</b><small>{CATEGORIES[g.category].label}, {g.progress}% done</small></span>
                  <span className="f2-next-d">{!g.due ? 'No due date' : g.due < today() ? `${daysLate(g.due, today())} days late` : `Due ${fmtDate(g.due)}`}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  )
}
