// The dashboard: the nave with its eight pipes, the programme, the score and the three manuals.
import { useState } from 'react'
import { MISSION, money, pct, date as fmtDate } from '../../mission.js'
import { today, short } from '../../derive.js'
import { PIPES, MANUALS, count, logPos, octavesToGo, yearsPerOctave, tempoOf, played, scoreBars, daysLate } from './fable.js'
import { Fermata, Ic } from './Wind.jsx'

const STATE_WORD = { sounding: 'Sounding', filling: 'Filling with wind', silent: 'Silent' }
const oct = (n) => `${n.toFixed(1)} ${n.toFixed(1) === '1.0' ? 'octave' : 'octaves'}`

function FirstNote({ m }) {
  const [date, setDate] = useState(today()), [amount, setAmount] = useState('')
  const ok = amount !== '' && Number.isFinite(+amount) && !!date
  const submit = (e) => { e.preventDefault(); if (ok) m.snap.add({ date, amount: +amount, note: '' }) }
  return (
    <form className="fb-first" onSubmit={submit}>
      <label className="fb-f"><span>Net worth ({MISSION.symbol})</span><input className="fb-in" type="number" inputMode="decimal" step="any" required value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
      <label className="fb-f"><span>As of</span><input className="fb-in" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <button className="fb-btn lamp" disabled={!ok}>Play the first note</button>
    </form>
  )
}

function pipeLine(p, i, latest) {
  const gap = latest ? p.amount - latest.amount : null
  const togo = gap > 0 ? ` ${money(gap, false)} to go.` : ''
  if (p.state === 'sounding') return `Has been sounding since ${fmtDate(p.date)}.`
  if (p.state === 'filling') return `${latest ? `${Math.round(p.fill * 100)}% full of wind.` : 'The first to speak, once there is wind.'}${togo}`
  return `Silent until the pipes before it speak.${togo}`
}

function Nave({ m, states, wind }) {
  const { latest, progress } = m
  const nextI = states.findIndex((p) => p.state === 'filling')
  const [picked, setPicked] = useState(null)
  const sel = picked ?? (nextI < 0 ? 7 : nextI), p = states[sel]
  const left = latest ? octavesToGo(latest.amount) : null
  const tempo = tempoOf(m.pace)
  const big = latest ? money(latest.amount, false) : ''
  const pick = (i) => { setPicked(i); wind.strike(i) }
  return (
    <section className="fb-hero" aria-label="The organ">
      <div className="fb-nave" aria-hidden="true" style={{ '--light': latest ? 0.35 + 0.65 * logPos(latest.amount) : 0.35 }}>
        {Array.from({ length: 7 }, (_, i) => <i key={i} className={`a${i}`} />)}
      </div>

      <div className="fb-head">
        <p className="fb-over"><Fermata size={26} />{MISSION.name}, a piece for one organ</p>
        {latest ? (
          <>
            <h1 className="fb-big" style={{ '--len': Math.max(6, big.length) }}><span className="sr">Net worth </span>{big}</h1>
            <p className="fb-lead"><b>{pct(progress)}</b> of {money(MISSION.target)}. {left == null ? 'No note yet: an organ needs a little wind above zero.' : left === 0 ? 'The final chord is sounding.' : <>In doublings, <b>{oct(left)}</b> below the final chord.</>}</p>
            <p className="fb-tempo"><i>{tempo.word}</i><span>{tempo.plain}{m.pace.diff != null && ` by ${short(Math.abs(m.pace.diff))}`}</span></p>
          </>
        ) : (
          <>
            <h1 className="fb-big words">The organ is silent.</h1>
            <p className="fb-lead">One chord, built a pipe at a time and held until {fmtDate(MISSION.deadline)}. It starts with whatever you have today.</p>
            <FirstNote m={m} />
          </>
        )}
      </div>

      <div className="fb-stage" role="group" aria-label="Eight milestones, shown as organ pipes">
        {states.map((s, i) => (
          <button key={i} type="button" className={`fb-pipe is-${s.state} p${i + 1}${sel === i ? ' on' : ''}`} aria-pressed={sel === i}
            style={{ '--h': PIPES[i].h, flexGrow: PIPES[i].w, '--i': i }} onClick={() => pick(i)}
            aria-label={`Milestone ${i + 1} of 8, ${money(s.amount)}. ${STATE_WORD[s.state]}. ${pipeLine(s, i, latest)}`}>
            <span className="tube" aria-hidden="true">
              {s.state === 'sounding' && <span className="air"><i /><i /><i /></span>}
              <span className="body">{s.state === 'filling' && <span className="fill" style={{ height: `${Math.max(4, s.fill * 100)}%` }} />}</span>
              <span className="mouth" />
              <span className="foot" />
            </span>
            <span className="lab" aria-hidden="true"><b>{short(s.amount)}</b><span className="dot" /></span>
          </button>
        ))}
      </div>

      <div className="fb-plaque">
        <div className="fb-plaque-t" aria-live="polite">
          <span className="fb-note" aria-hidden="true">{PIPES[sel].note[0]}<sub>{PIPES[sel].note[1]}</sub></span>
          <p><b>{money(p.amount, false)}</b> <span className={`fb-st is-${p.state}`}>{STATE_WORD[p.state]}</span><br />{pipeLine(p, sel, latest)}
            {sel === 7 && ' The other seven make a minor chord. This root turns it major.'}</p>
        </div>
        <button type="button" className="fb-btn lamp" aria-pressed={wind.on} onClick={() => wind.setOn(!wind.on)}><Ic n="wind" />{wind.on ? 'Stop the wind' : 'Hear your chord'}</button>
      </div>
    </section>
  )
}

/* The bellows hold the time that is left. They breathe very slowly. */
function Bellows({ left }) {
  return (
    <svg className="fb-bellows" viewBox="0 0 150 120" aria-hidden="true" focusable="false">
      <rect x="4" y="110" width="142" height="9" rx="2" className="wood" />
      <g className="breath"><g style={{ transform: `scaleY(${0.35 + 0.65 * left})`, transformOrigin: '0 110px' }}>
        {Array.from({ length: 5 }, (_, i) => {
          const y = 110 - i * 19
          return <g key={i}><path className="f1" d={`M16 ${y}L4 ${y - 9.5}H146L134 ${y}Z`} /><path className="f2" d={`M4 ${y - 9.5}L16 ${y - 19}H134L146 ${y - 9.5}Z`} /></g>
        })}
        <rect x="8" y="7" width="134" height="9" rx="2" className="wood" />
      </g></g>
    </svg>
  )
}

function Programme({ m }) {
  const { countdown, requiredGrowth, pace, totals, first } = m
  const done = played(first?.date), years = yearsPerOctave(requiredGrowth), tempo = tempoOf(pace)
  return (
    <section className="fb-prog" aria-label="Programme">
      <div className="fb-wind">
        <Bellows left={1 - done} />
        <div>
          <h2>Wind left in the bellows</h2>
          <p className="fb-days">{countdown.days.toLocaleString(MISSION.locale)} <span>days</span></p>
          <p>{count(countdown.years, 'year')} and {count(countdown.restDays, 'day')}, until {fmtDate(MISSION.deadline)}</p>
        </div>
      </div>
      <dl>
        <div><dt>Growth needed</dt><dd>{requiredGrowth == null ? 'Unknown' : requiredGrowth <= 0 ? 'None' : `${pct(requiredGrowth)} a year`}</dd>
          <dd className="s">{years ? `That is one doubling every ${years.toFixed(1)} years.` : requiredGrowth == null ? (m.latest?.amount > 0 ? 'The deadline has passed.' : 'Needs a snapshot above zero.') : 'You are at the target already.'}</dd></div>
        <div><dt>Pace</dt><dd>{tempo.plain}</dd>
          <dd className="s">{pace.diff != null ? `${short(Math.abs(pace.diff))} ${pace.diff >= 0 ? 'above' : 'below'} the ${short(pace.expected)} expected by the last snapshot.` : pace.status === 'baseline' ? 'A second snapshot will show which way you lean.' : 'Two snapshots are enough to know.'}</dd></div>
        <div><dt>Goals played</dt><dd>{totals.done} of {totals.goals}</dd><dd className="s">{totals.open ? `${totals.open} still in the book.` : 'Nothing waiting in the book.'}</dd></div>
      </dl>
    </section>
  )
}

/* One bar a year. Hollow heads: where steady compounding would be. Solid heads: where you were. */
function Score({ m }) {
  const bars = scoreBars(m.timeline)
  if (!bars.length) return null
  const W = Math.max(12, bars.length) * 80, H = 250, bw = W / bars.length
  const Y = (v) => 196 - v * 150, X = (b) => b.x * W
  const paced = bars.filter((b) => b.paceY != null), real = bars.filter((b) => b.actualY != null)
  const nowI = bars.findIndex((b) => b.isNow)
  const last = real.at(-1)
  const summary = `One bar for each year from ${bars[0].year} to ${bars.at(-1).year}. ${real.length ? real.map((b) => `${b.year}: ${money(b.actual)}`).join(', ') : 'No notes written yet'}.`
  return (
    <section className="fb-score" aria-labelledby="fb-score-h">
      <div className="fb-h"><h2 id="fb-score-h">The whole piece</h2><p>One bar a year. <span className="k solid" />your net worth <span className="k hollow" />steady pace</p></div>
      <div className="fb-scroll" tabIndex={0} role="group" aria-label="Score, scrolls sideways on small screens">
        <svg viewBox={`0 0 ${W} ${H}`} style={{ minWidth: W * 0.85 }} role="img" aria-label={summary}>
          {nowI >= 0 && <rect className="now" x={nowI * bw} y="14" width={bw} height="206" />}
          {[0, 1, 2, 3, 4].map((i) => <line key={i} className="staff" x1="0" x2={W} y1={61 + i * 30} y2={61 + i * 30} />)}
          {bars.map((b, i) => <line key={b.year} className="staff" x1={i * bw} x2={i * bw} y1="61" y2="181" />)}
          <line className="staff" x1={W - 12} x2={W - 12} y1="61" y2="181" /><rect className="end" x={W - 6} y="61" width="6" height="120" />
          {paced.length > 1 && <polyline className="slur" points={paced.map((b) => `${X(b)},${Y(b.paceY)}`).join(' ')} />}
          {paced.map((b) => <ellipse key={b.year} className="hollow" cx={X(b)} cy={Y(b.paceY)} rx="9" ry="6.500" transform={`rotate(-20 ${X(b)} ${Y(b.paceY)})`} />)}
          {real.map((b) => (
            <g key={b.year} className="solid"><ellipse cx={X(b)} cy={Y(b.actualY)} rx="11" ry="8" transform={`rotate(-20 ${X(b)} ${Y(b.actualY)})`} />
              <path d={b.actualY > 0.5 ? `M${X(b) - 10} ${Y(b.actualY) + 3}v46` : `M${X(b) + 10} ${Y(b.actualY) - 3}v-46`} /></g>
          ))}
          {last && <text className="amt" x={Math.min(W - 40, Math.max(34, X(last)))} y={last.actualY > 0.5 ? Y(last.actualY) - 16 : Y(last.actualY) - 58} textAnchor="middle">{short(last.actual)}</text>}
          <g transform={`translate(${W - bw / 2 - 17} 10)`} className="hold"><path d="M1 20C1 8 8 1 17 1s16 7 16 19h-2C30 11 25 6 17 6S4 11 3 20Z" /><circle cx="17" cy="17" r="3.200" /></g>
          {bars.map((b) => <text key={b.year} className={`yr${b.isNow ? ' is-now' : ''}`} x={X(b)} y="240" textAnchor="middle">{b.year}</text>)}
        </svg>
      </div>
    </section>
  )
}

function Manuals({ m, go }) {
  return (
    <section className="fb-manuals" aria-labelledby="fb-man-h">
      <div className="fb-h"><h2 id="fb-man-h">Three manuals</h2><p>Keys light up as goals progress.</p></div>
      {Object.entries(MANUALS).map(([k, man]) => {
        const c = m.categories[k]
        return (
          <button key={k} type="button" className={`fb-manual c-${k}`} onClick={() => go(k)} aria-label={`${man.plain}, ${man.name}: ${c.open} open, ${c.done} done, ${c.avgProgress}% average progress`}>
            <span className="cheek"><b>{man.plain}</b><small>{c.open} open, {c.done} done</small></span>
            <span className="keys" aria-hidden="true">
              {Array.from({ length: 14 }, (_, i) => <i key={i} className={`${(i + 1) / 14 <= c.avgProgress / 100 + 0.001 ? 'lit' : ''}${[0, 1, 3, 4, 5].includes(i % 7) ? ' sharp' : ''}`} />)}
            </span>
            <span className="avg" aria-hidden="true">{c.avgProgress}%</span>
          </button>
        )
      })}
    </section>
  )
}

function UpNext({ m, go }) {
  return (
    <section className="fb-next" aria-labelledby="fb-next-h">
      <div className="fb-h"><h2 id="fb-next-h">Up next</h2></div>
      {m.upNext.length === 0 ? <p className="fb-quiet">Rests all the way down. Pick a manual and add a goal.</p> : (
        <ol>
          {m.upNext.map((g) => {
            const late = g.due && g.due < today()
            return (
              <li key={g.id}><button type="button" className={`c-${g.category}`} onClick={() => go(g.category, g)}>
                <b>{g.title}</b>
                <span>{MANUALS[g.category].plain}, {g.progress}%{g.due && (late ? <em><Ic n="late" size={13} />{count(daysLate(g.due, today()), 'day')} late</em> : `, due ${fmtDate(g.due)}`)}</span>
                <i className="slot" aria-hidden="true"><i style={{ width: `${g.progress}%` }} /></i>
              </button></li>
            )
          })}
        </ol>
      )}
    </section>
  )
}

export default function Organ({ m, go, wind, states }) {
  return (
    <>
      <Nave m={m} states={states} wind={wind} />
      <div className="fb-page">
        <Programme m={m} />
        <Score m={m} />
        <div className="fb-two"><Manuals m={m} go={go} /><UpNext m={m} go={go} /></div>
      </div>
    </>
  )
}
