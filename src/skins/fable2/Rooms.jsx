// The goal rooms (learn, apply, side) and the review.
import { useEffect, useState } from 'react'
import { date as fmtDate } from '../../mission.js'
import { CATEGORIES, STALE_DAYS, daysSince, today } from '../../derive.js'
import { pipsOf, halves, lineUp, daysLate, layout, settle } from './fable2.js'
import { ROOMS, Line, Axo, PipMeter } from './Scene.jsx'
import { Mosaic, Sure, useWide } from './Bits.jsx'

const dueText = (g) => (!g.due ? '' : !g.done && g.due < today() ? `${daysLate(g.due, today())} days late` : `Due ${fmtDate(g.due)}`)

function Editor({ g, m, close, go }) {
  const [f, setF] = useState({ title: g.title, notes: g.notes || '', category: g.category, progress: g.progress, due: g.due || '' })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = async (e) => {
    e.preventDefault()
    if (!f.title.trim()) return
    const r = await m.goal.patch(g.id, { title: f.title.trim(), notes: f.notes, category: f.category, progress: +f.progress, due: f.due || null })
    if (!r) return
    close()
    if (r.category !== g.category) go(r.category)
  }
  return (
    <form className="f2-edit" id={`f2-ed-${g.id}`} onSubmit={save} aria-label={`Edit ${g.title}`} onKeyDown={(e) => { if (e.key === 'Escape') close() }}>
      <label className="f2-f wide"><span>Title</span><input required maxLength={200} value={f.title} onChange={set('title')} autoFocus /></label>
      <label className="f2-f wide"><span>Progress: {f.progress}%</span><input type="range" min="0" max="100" value={f.progress} onChange={set('progress')} aria-valuetext={`${f.progress}%`} /></label>
      <label className="f2-f"><span>Category</span>
        <select value={f.category} onChange={set('category')}>{Object.entries(CATEGORIES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}</select>
      </label>
      <label className="f2-f"><span>Due date</span><input type="date" value={f.due} onChange={set('due')} /></label>
      <label className="f2-f wide"><span>Notes</span><textarea rows="3" maxLength={2000} value={f.notes} onChange={set('notes')} /></label>
      <div className="f2-btns">
        <button className="f2-btn solid" disabled={!f.title.trim()}>Save changes</button>
        <button type="button" className="f2-btn ghost" onClick={close}>Cancel</button>
        <span className="f2-push" />
        <Sure what={g.title} onYes={() => m.goal.remove(g.id)}>Delete goal</Sure>
      </div>
    </form>
  )
}

function Goal({ g, m, open, setOpen, topple, go }) {
  const late = !g.done && g.due && g.due < today()
  const close = () => { setOpen(null); setTimeout(() => document.getElementById(`f2-t-${g.id}`)?.focus(), 0) }
  return (
    <li id={`f2-g-${g.id}`} className={`f2-goal${g.done ? ' done' : ''}${open ? ' open' : ''}`}>
      <span className="f2-goal-pips"><PipMeter pips={pipsOf(g.progress, g.done)} /></span>
      <div className="f2-goal-main">
        <button type="button" id={`f2-t-${g.id}`} className="f2-goal-t" aria-expanded={open} onClick={() => setOpen(open ? null : g.id)}>{g.title}</button>
        <p>{g.done ? `Down${g.done_at ? ` since ${fmtDate(g.done_at.slice(0, 10))}` : ''}` : `${g.progress}% done`}{!g.done && g.due && <span className={late ? 'late' : ''}>{dueText(g)}</span>}</p>
        {!open && g.notes && <p className="f2-notes">{g.notes}</p>}
      </div>
      <button type="button" className={`f2-btn ${g.done ? 'ghost' : 'solid'}`} aria-label={`${g.done ? 'Stand back up' : 'Topple'}: ${g.title}`} onClick={() => topple(g)}>{g.done ? 'Stand back up' : 'Topple it'}</button>
      {open && <Editor key={g.id} g={g} m={m} close={close} go={go} />}
    </li>
  )
}

export function Room({ m, cat, open, setOpen, topple, go }) {
  const c = CATEGORIES[cat], pal = ROOMS[cat], wide = useWide(), cap = wide ? 9 : 5
  const list = m.goals.filter((g) => g.category === cat)
  const up = list.filter((g) => !g.done).sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999') || b.progress - a.progress)
  const down = list.filter((g) => g.done).sort((a, b) => (b.done_at || '').localeCompare(a.done_at || ''))
  const [title, setTitle] = useState(''), [due, setDue] = useState('')
  useEffect(() => { if (open) document.getElementById(`f2-g-${open}`)?.scrollIntoView({ block: 'center' }) }, [open])
  const items = list.length
    ? lineUp(list, cap).map((g) => ({ id: g.id, label: g.title, pips: halves(pipsOf(g.progress, g.done)), lean: g.done ? 1 : (g.progress / 100) * 0.9 }))
    : [{ id: 'blank', label: '', pips: [0, 0], lean: 0 }]
  const add = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    const r = await m.goal.add({ title: title.trim(), category: cat, ...(due ? { due } : {}) })
    if (r) { setTitle(''); setDue('') }
  }
  const cards = (gs) => <ul className="f2-goals">{gs.map((g) => <Goal key={g.id} g={g} m={m} open={open === g.id} setOpen={setOpen} topple={topple} go={go} />)}</ul>
  return (
    <>
      <header className="f2-head">
        <div className="f2-head-t">
          <h1 className="f2-h1">{c.label}</h1>
          <p className="f2-lead">{c.hint}. {list.length ? `${up.length} standing, ${down.length} down.` : ''}</p>
          {list.length > cap && <p className="f2-fine">The line shows {items.length} of {list.length}.</p>}
        </div>
        <Line items={items} pal={pal} label={list.length ? `${c.label}: ${down.length} goals fallen, ${up.length} standing and leaning by their progress.` : 'One blank domino, waiting.'} onPick={(id) => id !== 'blank' && setOpen(id)} />
      </header>
      <div className="f2-cols">
        <form className="f2-slab" onSubmit={add} aria-label="Add a goal">
          <h2 className="f2-h2">Add a goal</h2>
          <label className="f2-f"><span>Title</span><input value={title} maxLength={200} onChange={(e) => setTitle(e.target.value)} placeholder={{ learn: 'Read one annual report a month', apply: 'Ship a small side project', side: 'Walk the coast path' }[cat]} /></label>
          <label className="f2-f"><span>Due date (optional)</span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
          <button className="f2-btn bone" disabled={!title.trim()}>Stand it up</button>
        </form>
        <div>
          <h2 className="f2-h2">Standing <span>{up.length}</span></h2>
          {up.length ? cards(up) : <p className="f2-none">{down.length ? 'Every domino here is down.' : 'One blank domino, waiting. Give it a goal and it joins the line.'}</p>}
          {down.length > 0 && <><h2 className="f2-h2">Down <span>{down.length}</span></h2>{cards(down)}</>}
        </div>
      </div>
    </>
  )
}

/* ---------- review: four ways a line can stand ---------- */
const P = (tiles, pips) => tiles.map((t, i) => ({ ...t, pips: pips[i] }))
const two = layout([1, 1]), three = layout([1, 1, 1])
const POSES = {
  overdue: P([{ ...two[0], a: Math.PI / 2 }, { ...two[1], x: 1.6 }], [[3, 3], [4, 2]]),
  stalled: P(settle(three, [0, 0, 0]), [[2, 0], [3, 0], [1, 0]]),
  almost: P(settle(two, [0.92, 0]), [[6, 5], [2, 1]]),
  recent: P(settle(three, [1, 1, 1]), [[6, 6], [6, 6], [6, 6]]),
}

export function Review({ m, go, topple }) {
  const bands = [
    ['overdue', 'Overdue', 'The push stopped short of these. Move the date or move the goal.', m.overdue, (g) => `${daysLate(g.due, today())} days late`, 'Nothing is overdue.'],
    ['stalled', 'Stalled', `Upright and untouched for ${STALE_DAYS} days or more.`, m.stalled, (g) => `Last touched ${Math.floor(daysSince(g.updated_at))} days ago`, 'Everything has moved lately.'],
    ['almost', 'Almost over', 'At 75% or more. One nudge would do it.', m.almost, (g) => `${g.progress}% done`, 'Nothing is close to falling yet.'],
    ['recent', 'Just fell', 'Finished in the last 30 days.', m.recent, (g) => `Fell ${fmtDate(g.done_at.slice(0, 10))}`, 'Nothing has fallen this month.'],
  ]
  return (
    <>
      <header className="f2-head plain"><div className="f2-head-t"><h1 className="f2-h1">Review</h1><p className="f2-lead">Walk the line. See what is stuck, and what only needs a tap.</p></div></header>
      {bands.map(([k, name, hint, list, when, none]) => (
        <section key={k} className={`f2-band ${k}`} aria-labelledby={`f2-r-${k}`}>
          <div className="f2-band-n"><Axo tiles={POSES[k]} pal={ROOMS.review} className="f2-axo" /><Mosaic text={list.length} className="md" /></div>
          <div className="f2-band-b">
            <h2 id={`f2-r-${k}`}>{name}<span className="sr">, {list.length}</span></h2>
            <p>{hint}</p>
            {list.length === 0 ? <p className="f2-none">{none}</p> : (
              <ul className="f2-tasks">
                {list.map((g) => (
                  <li key={g.id}>
                    <button type="button" className="f2-goal-t" onClick={() => go(g.category, g)}>{g.title}</button>
                    <span className="f2-tag" style={{ background: ROOMS[g.category].bg }}>{CATEGORIES[g.category].label}</span>
                    <span className="f2-when">{when(g)}</span>
                    <button type="button" className={`f2-btn ${g.done ? 'ghost' : 'solid'}`} aria-label={`${g.done ? 'Stand back up' : 'Topple'}: ${g.title}`} onClick={() => topple(g)}>{g.done ? 'Stand back up' : 'Topple it'}</button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      ))}
    </>
  )
}
