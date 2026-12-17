// Deep Time pieces: the core column, fossil glyphs, goal beds and the field survey.
import { useState } from 'react'
import { money, date as fmtDate } from '../../mission.js'
import { today } from '../../derive.js'
import { STRATA, columnState, bandFill } from './qwen.js'

const S = (d) => <path d={d} />
const ICONS = {
  plus: S('M12 5v14M5 12h14'), check: S('M5 12.500l4.500 4.500L19 7.500'), undo: S('M9 7L4 12l5 5M4 12h9a5 5 0 0 1 0 10h-2'),
  trash: S('M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13'), close: S('M6 6l12 12M18 6L6 18'),
  drift: S('M4 17c3-6 6 2 9-4s5-2 7-5'), core: S('M12 3v18M7 6h10M6.500 11h11M7.500 16h9'),
}
export const Ic = ({ n, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{ICONS[n]}</svg>
)

// Fossil glyphs, drawn as fine line engravings on the rock.
export const FOSSIL = {
  stromatolite: 'M3 17a9 7 0 0 1 18 0M7 17a5 4.500 0 0 1 10 0M10.500 17a1.500 1.500 0 0 1 3 0',
  ripple: 'M3 9c3-3 6 3 9 0s6-3 9 0M3 15c3-3 6 3 9 0s6-3 9 0',
  trilobite: 'M12 4c4.500 0 6.500 4 6.500 8S16.500 20 12 20s-6.500-4-6.500-8S7.500 4 12 4zM7.500 9.500h9M7 12.500h10M7.500 15.500h9M12 4v16',
  ammonite: 'M13 12a1 1 0 1 1-2 0 2.500 2.500 0 1 1 5 0 4.500 4.500 0 1 1-9 0 6.500 6.500 0 1 1 13 0 8 8 0 0 1-3 6.200',
  urchin: 'M12 8.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7zM12 3v4M12 17v4M3 12h4M17 12h4M5.600 5.600l2.800 2.800M15.600 15.600l2.800 2.800M18.400 5.600l-2.800 2.800M8.400 15.600l-2.800 2.800',
  fern: 'M12 21V4M12 8L7.500 5M12 8l4.500-3M12 12.500l-5.500-3.500M12 12.500l5.500-3.500M12 17l-4.500-3M12 17l4.500-3',
  footprint: 'M12 21c-3.200 0-5-2-5-4.500 0-2 1.800-3 1.800-6.500a3.200 3.200 0 0 1 6.400 0c0 3.500 1.800 4.500 1.800 6.500C17 19 15.200 21 12 21zM9.500 7.500L9 5M14.500 7.500L15 5M12 7V3.500',
}
export const Fossil = ({ k, size = 18 }) => FOSSIL[k] ? (
  <svg className="qw-fossil" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.300" strokeLinecap="round" aria-hidden="true" focusable="false"><path d={FOSSIL[k]} /></svg>
) : null

// The three beds: the goal categories, as geological processes.
export const BASIN = {
  learn: { word: 'The Basin', line: 'Sediment settles: skills and knowledge, layer on patient layer.' },
  apply: { word: 'The Orogeny', line: 'Pressure makes mountains: put what you learned to work.' },
  side: { word: 'The Drift', line: 'Continents wander: the detours that redraw the map.' },
}

/* The showpiece: a core column of eight strata, oldest at the base. */
export function StrataColumn({ m }) {
  const rows = columnState(m)
  const latest = m.latest
  const summary = `Core column of eight strata. ${STRATA.map((s, i) => `${s.period}, ${money(rows[i].amount, false)}: ${rows[i].reached ? `deposited ${fmtDate(rows[i].date)}` : 'not yet deposited'}`).join('. ')}.${latest ? ` The latest stratum in place is the one holding ${money(latest.amount, false)}.` : ' No core sample has been logged yet.'}`
  return (
    <figure className="qw-fig-col" aria-label="The core column: eight strata, one per milestone">
      <figcaption className="sr">{summary}</figcaption>
      <div className="qw-col" aria-hidden="true">
        {rows.slice().reverse().map((r) => (
          <div key={r.key} className={`qw-band rock-${r.key}${r.reached ? ' got' : ''}${r.current ? ' cur' : ''}`}>
            {r.current && !r.reached && <span className="qw-fill" style={{ width: `${bandFill(latest.amount) * 100}%` }} />}
            <span className="qw-era">{r.period}</span>
            <span className="qw-rock">{r.rock}</span>
            <span className="qw-amt">{money(r.amount)}</span>
            <span className="qw-state">
              {r.reached ? <span className="qw-dep">Deposited{r.date ? ` · ${fmtDate(r.date)}` : ''}</span>
                : latest && !r.reached ? <span className="qw-gap">{money(Math.max(0, r.amount - latest.amount))} to go</span>
                : <span className="qw-wait">Undeposited</span>}
            </span>
            <span className="qw-glyph">{r.reached ? <Fossil k={r.fossil} /> : r.fossil ? <Fossil k={r.fossil} size={16} /> : null}</span>
            {r.current && <span className="qw-here">You are here</span>}
          </div>
        ))}
      </div>
      <p className="qw-fig-cap"><span>Fig. 1</span> The core column: oldest rock at the base, the {STRATA[7].period} waiting at the top. Each band is a milestone {`— ${STRATA[7].fact.toLowerCase()}.`}</p>
    </figure>
  )
}

/* One goal in its bed: title opens the editor, seal or reopen, badges for state. */
export function GoalRow({ g, open, onOpen, onSeal }) {
  const late = !g.done && g.due && g.due < today()
  const over = g.due && late ? Math.max(1, Math.floor((Date.now() - new Date(`${g.due}T00:00:00Z`)) / 86_400_000)) : 0
  return (
    <li className={`qw-goal${open ? ' open' : ''}${g.done ? ' sealed' : ''}`}>
      <div className="qw-grow">
        <button type="button" id={`qw-t-${g.id}`} className="qw-gtitle" aria-expanded={open} onClick={onOpen}>{g.title}</button>
        <div className="qw-gmeta">
          <span className="qw-prog" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={g.done ? 100 : g.progress} aria-label={`${g.title} progress`}><i style={{ width: `${g.done ? 100 : g.progress}%` }} /></span>
          <b>{g.done ? 100 : g.progress}%</b>
          {late && <span className="qw-badge out">Washed out · {over}d overdue</span>}
          {g.due && !late && <span className="qw-due">Due {fmtDate(g.due)}</span>}
        </div>
      </div>
      <button type="button" className={`qw-seal${g.done ? ' undo' : ''}`} aria-label={`${g.done ? 'Reopen' : 'Seal in stone'}: ${g.title}`} onClick={onSeal}>
        {g.done ? 'Reopen' : 'Seal it'}
      </button>
    </li>
  )
}

/* Inline editor: title, category, progress, due, notes; delete with a confirm. */
export function GoalEditor({ g, m, onClose }) {
  const [title, setTitle] = useState(g.title), [notes, setNotes] = useState(g.notes || ''), [prog, setProg] = useState(g.progress)
  const patch = (body) => m.goal.patch(g.id, body)
  const commitTitle = () => { const t = title.trim(); if (t && t !== g.title) patch({ title: t }); else if (!t) setTitle(g.title) }
  const remove = async () => { if (confirm(`Excavate "${g.title}" entirely? This cannot be undone.`)) { await m.goal.remove(g.id); onClose(false) } }
  return (
    <div className="qw-ed" id={`qw-ed-${g.id}`} role="group" aria-label={`Edit ${g.title}`}>
      <label className="qw-f wide"><span>Title</span><input value={title} aria-label="Goal title" onChange={(e) => setTitle(e.target.value)} onBlur={commitTitle} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} /></label>
      <fieldset className="qw-f wide"><legend>Bed</legend>
        <div className="qw-radios">
          {Object.entries(BASIN).map(([k, b]) => (
            <label key={k}><input type="radio" name={`qw-cat-${g.id}`} checked={g.category === k} onChange={() => patch({ category: k })} /><span>{b.word}</span></label>
          ))}
        </div>
      </fieldset>
      <label className="qw-f"><span>Progress <b>{prog}%</b></span>
        <input type="range" min="0" max="100" value={prog} aria-label="Progress" onChange={(e) => setProg(+e.target.value)} onPointerUp={() => prog !== g.progress && patch({ progress: prog })} onKeyUp={() => prog !== g.progress && patch({ progress: prog })} onBlur={() => prog !== g.progress && patch({ progress: prog })} />
      </label>
      <label className="qw-f"><span>Due date</span><input type="date" value={g.due || ''} aria-label="Due date" onChange={(e) => patch({ due: e.target.value || null })} /></label>
      <label className="qw-f wide"><span>Notes</span><textarea rows="3" value={notes} aria-label="Notes" onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (g.notes || '') && patch({ notes })} /></label>
      <div className="qw-eda">
        <button type="button" className="qw-btn danger" onClick={remove}><Ic n="trash" />Excavate</button>
        <button type="button" className="qw-btn" onClick={() => onClose(true)}><Ic n="close" />Close</button>
      </div>
    </div>
  )
}

/* One bed's view: header, add form, filter, the goals. */
export function BedView({ m, cat, filter, setFilter, openId, setOpenId, onSeal }) {
  const b = BASIN[cat], list = m.goals.filter((g) => g.category === cat)
  const active = list.filter((g) => !g.done), sealed = list.filter((g) => g.done)
  const shown = (filter === 'sealed' ? sealed : active).slice().sort((a, c) => (a.due || '9999').localeCompare(c.due || '9999'))
  const [title, setTitle] = useState(''), [due, setDue] = useState('')
  const add = (e) => { e.preventDefault(); const t = title.trim(); if (!t) return; m.goal.add({ title: t, category: cat, ...(due ? { due } : {}) }).then(() => { setTitle(''); setDue('') }) }
  return (
    <>
      <header className="qw-bhead"><p className="qw-eyebrow">{cat === 'learn' ? 'Learn' : cat === 'apply' ? 'Apply' : 'Side quests'}</p><h1>{b.word}</h1><p className="qw-sub"><i>{b.line}</i></p></header>
      <form className="qw-add" onSubmit={add}>
        <label className="qw-f grow"><span>Lay down a new layer</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What will you deposit here?" aria-label={`New goal for ${b.word}`} /></label>
        <label className="qw-f"><span>Due (optional)</span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} aria-label="Due date for new goal" /></label>
        <button className="qw-btn primary" disabled={!title.trim()}><Ic n="plus" />Deposit</button>
      </form>
      <div className="qw-seg" role="radiogroup" aria-label="Show">
        {[['active', 'Working', active.length], ['sealed', 'Sealed', sealed.length]].map(([k, l, n]) => (
          <label key={k} className={filter === k ? 'on' : ''}><input type="radio" name="qw-filter" checked={filter === k} onChange={() => setFilter(k)} /><span>{l}<small>{n}</small></span></label>
        ))}
      </div>
      {shown.length === 0 ? <p className="qw-quiet">{filter === 'sealed' ? 'Nothing sealed here yet. Finish a goal and it hardens into stone.' : list.length ? 'Every layer here is already sealed.' : 'Bare rock. Deposit the first layer above.'}</p> : (
        <ul className={`qw-goals bed-${cat}`}>
          {shown.map((g) => (
            <GoalRow key={g.id} g={g} open={openId === g.id}
              onOpen={() => setOpenId(openId === g.id ? null : g.id)} onSeal={(e) => onSeal(g, e)} />
          ))}
        </ul>
      )}
      {openId && shown.some((g) => g.id === openId) && (
        <GoalEditor key={openId} g={m.goals.find((g) => g.id === openId)} m={m} onClose={(back) => { setOpenId(null); if (back) setTimeout(() => document.getElementById(`qw-t-${openId}`)?.focus(), 0) }} />
      )}
    </>
  )
}

/* The review: four readings of the field. */
export function SurveyView({ m, go }) {
  const secs = [
    ['Washed out', 'Past their due date, exposed to the weather.', m.overdue, (g) => `due ${fmtDate(g.due)}`],
    ['Fossilising', `Untouched for the stillness threshold; sediment is settling over them.`, m.stalled, (g) => `last tended ${Math.floor((Date.now() - new Date(g.updated_at)) / 86_400_000)} days ago`],
    ['Near the surface', 'Three quarters or more of the way up.', m.almost, (g) => `${g.progress}% laid down`],
    ['Fresh deposits', 'Sealed in the last 30 days.', m.recent, (g) => `sealed ${fmtDate(String(g.done_at).slice(0, 10))}`],
  ]
  const none = ['Nothing is exposed.', 'Nothing is fossilising.', 'No layers near the surface yet.', 'No fresh deposits this month.']
  return (
    <>
      <header className="qw-bhead"><p className="qw-eyebrow">Review · a walk across the outcrop</p><h1>Field Survey</h1><p className="qw-sub"><i>What the strata say, if you look closely.</i></p></header>
      <div className="qw-survey">
        {secs.map(([name, hint, list, when], i) => (
          <section key={name} className="qw-ssec" aria-labelledby={`qw-ss-${i}`}>
            <h2 id={`qw-ss-${i}`}>{name}<span className="n">{list.length}</span></h2>
            <p className="qw-hint">{hint}</p>
            {list.length === 0 ? <p className="qw-quiet">{none[i]}</p> : (
              <ul className="qw-ssl">
                {list.map((g) => (
                  <li key={g.id}><button type="button" className="qw-gtitle" onClick={() => go(g.category, g)}>{g.title}</button><span className="qw-when">{when(g)}</span></li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </>
  )
}
