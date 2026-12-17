import { useId, useState } from 'react'
import { date as fmtDate } from '../../mission.js'
import { CATEGORIES, today, daysSince } from '../../derive.js'
import { Btn, DangerBtn, Core, MineralTag } from './parts.jsx'
import { mineralOf, dueNote } from './sonnet.js'

const CATS = Object.keys(CATEGORIES)

function EditForm({ g, m, onClose }) {
  const id = useId()
  const [title, setTitle] = useState(g.title)
  const [notes, setNotes] = useState(g.notes || '')
  const [cat, setCat] = useState(g.category)
  const [prog, setProg] = useState(g.progress)
  const [due, setDue] = useState(g.due || '')
  const save = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    const r = await m.goal.patch(g.id, { title: title.trim(), notes, category: cat, progress: Math.min(100, Math.max(0, +prog || 0)), due: due || null })
    if (r) onClose()
  }
  return (
    <form className="sn-edit" onSubmit={save}>
      <label htmlFor={`${id}t`}>Title<input id={`${id}t`} value={title} onChange={(e) => setTitle(e.target.value)} required /></label>
      <label htmlFor={`${id}c`}>Category
        <select id={`${id}c`} value={cat} onChange={(e) => setCat(e.target.value)}>{CATS.map((k) => <option key={k} value={k}>{CATEGORIES[k].label} · {mineralOf(k).name}</option>)}</select>
      </label>
      <label htmlFor={`${id}p`}>Progress: {prog}%<input id={`${id}p`} type="range" min="0" max="100" step="5" value={prog} onChange={(e) => setProg(e.target.value)} /></label>
      <label htmlFor={`${id}d`}>Due<input id={`${id}d`} type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
      <label htmlFor={`${id}n`} className="wide">Notes<textarea id={`${id}n`} rows="3" value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      <div className="row wide"><Btn kind="primary" type="submit" icon="check">Save</Btn><Btn onClick={onClose} icon="close">Cancel</Btn></div>
    </form>
  )
}

export function Specimen({ g, m }) {
  const [editing, setEditing] = useState(false)
  const late = !g.done && g.due && g.due < today()
  const age = Math.floor(daysSince(g.updated_at))
  return (
    <li className={`sn-spec c-${g.category}${g.done ? ' done' : ''}${late ? ' late' : ''}`}>
      <Core goal={g} />
      <div className="body">
        <div className="top"><MineralTag cat={g.category} /><span className={`due${late ? ' late' : ''}`}>{dueNote(g, today())}{g.due && !g.done ? ` · ${fmtDate(g.due)}` : ''}</span></div>
        <h3>{g.title}</h3>
        {g.notes && !editing && <p className="notes">{g.notes}</p>}
        <p className="meta">{g.done ? `Catalogued${g.done_at ? ` ${fmtDate(g.done_at.slice(0, 10))}` : ''}` : `${g.progress}% cored · touched ${age < 1 ? 'today' : `${age}d ago`}`}</p>
        {editing ? <EditForm g={g} m={m} onClose={() => setEditing(false)} /> : (
          <div className="acts">
            {g.done ? <Btn icon="undo" onClick={() => m.goal.toggle(g)} aria-label={`Undo ${g.title}`}>Undo</Btn> : <Btn kind="primary" icon="check" onClick={() => m.goal.toggle(g)} aria-label={`Complete ${g.title}`}>Complete</Btn>}
            <Btn icon="edit" onClick={() => setEditing(true)} aria-label={`Edit ${g.title}`}>Edit</Btn>
            <DangerBtn what={g.title} onConfirm={() => m.goal.remove(g.id)} />
          </div>
        )}
      </div>
    </li>
  )
}

function AddGoal({ m }) {
  const id = useId()
  const [title, setTitle] = useState('')
  const [cat, setCat] = useState('learn')
  const [due, setDue] = useState('')
  const [notes, setNotes] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    const t = title.trim()
    if (!t) return
    const r = await m.goal.add({ title: t, category: cat, ...(due ? { due } : {}), ...(notes.trim() ? { notes: notes.trim() } : {}) })
    if (r) { setTitle(''); setDue(''); setNotes('') }
  }
  return (
    <form className="sn-card sn-add" onSubmit={submit} aria-label="Drill a new core">
      <h2>Drill a new core</h2>
      <label htmlFor={`${id}t`}>Goal<input id={`${id}t`} value={title} onChange={(e) => setTitle(e.target.value)} placeholder="What will you spend years on?" required /></label>
      <label htmlFor={`${id}c`}>Category
        <select id={`${id}c`} value={cat} onChange={(e) => setCat(e.target.value)}>{CATS.map((k) => <option key={k} value={k}>{CATEGORIES[k].label}</option>)}</select>
      </label>
      <label htmlFor={`${id}d`}>Due (optional)<input id={`${id}d`} type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
      <label htmlFor={`${id}n`} className="wide">Notes (optional)<input id={`${id}n`} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
      <Btn kind="primary" type="submit" icon="plus">Add core</Btn>
    </form>
  )
}

export function Specimens({ m }) {
  return (
    <section className="sn-view" aria-labelledby="sn-h-spec">
      <header className="sn-head"><p className="eyebrow">Core samples</p><h1 id="sn-h-spec">Specimen drawers</h1><p className="lede">Every goal is a core drilled into the rock. Ten slices to the bottom.</p></header>
      <AddGoal m={m} />
      {!m.goals.length && <p className="sn-empty">No cores yet. The ground is untouched, which is its own kind of promise.</p>}
      <div className="sn-drawers">
        {CATS.map((k) => {
          const c = m.categories[k]
          const list = m.goals.filter((g) => g.category === k)
          const sorted = [...list.filter((g) => !g.done), ...list.filter((g) => g.done)]
          return (
            <section key={k} className={`sn-drawer c-${k}`} aria-labelledby={`sn-d-${k}`}>
              <h2 id={`sn-d-${k}`}>{c.label}<small>{mineralOf(k).name}</small></h2>
              <p className="hint">{mineralOf(k).note} <b>{c.done}/{c.total}</b> catalogued · avg {c.avgProgress}%</p>
              {sorted.length ? <ul className="sn-speclist">{sorted.map((g) => <Specimen key={g.id} g={g} m={m} />)}</ul> : <p className="sn-empty small">Drawer empty.</p>}
            </section>
          )
        })}
      </div>
    </section>
  )
}

export function Review({ m }) {
  const groups = [
    ['Eroding', 'Overdue: the deadline has passed', m.overdue],
    ['Dormant', 'Stalled: untouched for two weeks or more', m.stalled],
    ['Nearly bedded', 'Almost: 75% cored or more', m.almost],
    ['Freshly catalogued', 'Finished in the last 30 days', m.recent],
  ]
  return (
    <section className="sn-view" aria-labelledby="sn-h-rev">
      <header className="sn-head"><p className="eyebrow">Field review</p><h1 id="sn-h-rev">Survey of the cores</h1><p className="lede">Walk the site. What is eroding, what has gone quiet, what is nearly done.</p></header>
      <div className="sn-review">
        {groups.map(([name, sub, list]) => (
          <section key={name} className="sn-card" aria-label={name}>
            <h2>{name}<span className="count">{list.length}</span></h2>
            <p className="hint">{sub}</p>
            {list.length ? <ul className="sn-speclist">{list.map((g) => <Specimen key={g.id} g={g} m={m} />)}</ul> : <p className="sn-empty small">Nothing here. The ground is calm.</p>}
          </section>
        ))}
      </div>
    </section>
  )
}
