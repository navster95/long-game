import { useEffect, useState } from 'react'
import { date } from '../../mission.js'
import { orderStones, stoneStage, STAGE_WORD } from './haiku.js'
import { Stone } from './Art.jsx'
import { StoneFields, BLANK, fromGoal, stoneBody } from './Fields.jsx'

// Goals are stones: the quarry (learn), the workshop (apply) and the grotesques (side quests).
const BAYS = {
  learn: { name: 'The quarry', sub: 'Skills still being cut from the rock.', none: 'Nothing cut from the quarry yet.' },
  apply: { name: 'The workshop', sub: 'What you learned, dressed and set into the walls.', none: 'Nothing in the workshop yet.' },
  side: { name: 'The grotesques', sub: 'Side quests that keep watch from the cornices.', none: 'No grotesques yet.' },
}

export default function Quarry({ m, focus }) {
  const [draft, setDraft] = useState(BLANK)
  const [err, setErr] = useState('')
  const [editing, setEditing] = useState(null) // id of the stone open for editing
  const [askDel, setAskDel] = useState(null) // id of the stone waiting for a second click to remove

  // Survey hands over a stone: open its editor and bring it into view.
  useEffect(() => {
    if (!focus) return
    setEditing(focus.id)
    document.getElementById(`hk-g-${focus.id}`)?.scrollIntoView({ block: 'center' })
  }, [focus])

  const add = async (e) => {
    e.preventDefault()
    if (!draft.title.trim()) { setErr('Give the stone a name first.'); return }
    setErr('')
    const r = await m.goal.add(stoneBody(draft))
    if (r) setDraft(BLANK)
  }

  return (
    <section className="hk-quarry" aria-labelledby="hk-quarry-h">
      <header className="hk-head">
        <p className="hk-eyebrow">Stonework</p>
        <h1 id="hk-quarry-h">The quarry and the walls</h1>
        <p className="hk-lede">{m.totals.open} stones still being cut, {m.totals.done} set as keystones.</p>
      </header>

      <form className="hk-card hk-add" onSubmit={add} noValidate>
        <h2 className="hk-h2">Cut a new stone</h2>
        <StoneFields v={draft} set={setDraft} id="hk-a" />
        {err && <p className="hk-warn" role="alert">{err}</p>}
        <button className="hk-btn primary" type="submit">Set it in the quarry</button>
      </form>

      {Object.entries(BAYS).map(([cat, bay]) => {
        const list = orderStones(m.goals.filter((g) => g.category === cat))
        return (
          <section key={cat} className="hk-bay" aria-labelledby={`hk-bay-${cat}`}>
            <header className="hk-bay-h">
              <h2 id={`hk-bay-${cat}`}>{bay.name}</h2>
              <p>{bay.sub}</p>
              <span className="hk-count">{m.categories[cat].open} open, {m.categories[cat].done} done</span>
            </header>
            {list.length ? (
              <ul className="hk-stones">
                {list.map((g) => (
                  <StoneRow key={g.id} g={g} m={m} editing={editing === g.id} setEditing={setEditing} askDel={askDel} setAskDel={setAskDel} />
                ))}
              </ul>
            ) : <p className="hk-quiet">{bay.none}</p>}
          </section>
        )
      })}
    </section>
  )
}

function StoneRow({ g, m, editing, setEditing, askDel, setAskDel }) {
  const [v, setV] = useState(() => fromGoal(g))
  useEffect(() => { if (editing) setV(fromGoal(g)) }, [editing]) // eslint-disable-line react-hooks/exhaustive-deps

  const save = async (e) => {
    e.preventDefault()
    if (!v.title.trim()) return
    const r = await m.goal.patch(g.id, stoneBody(v))
    if (r) setEditing(null)
  }
  const remove = async () => {
    const r = await m.goal.remove(g.id)
    if (r === null) setAskDel(null)
  }

  return (
    <li id={`hk-g-${g.id}`} className={`hk-stone-row${g.done ? ' done' : ''}`}>
      <Stone g={g} />
      <div className="hk-stone-main">
        <p className="hk-stone-t">{g.title}</p>
        <p className="hk-stone-meta">
          {STAGE_WORD[stoneStage(g)]}, {g.done ? `set ${date(g.done_at.slice(0, 10))}` : `${g.progress}% dressed`}
          {g.due ? `, due ${date(g.due)}` : ''}
        </p>
        {g.notes && <p className="hk-stone-notes">{g.notes}</p>}
      </div>
      <div className="hk-stone-acts">
        <button type="button" className="hk-btn" aria-expanded={editing} aria-controls={editing ? `hk-e${g.id}-form` : undefined} onClick={() => setEditing(editing ? null : g.id)}>
          {editing ? 'Close' : 'Edit'}
        </button>
        <button type="button" className="hk-btn" onClick={() => m.goal.toggle(g)}>{g.done ? 'Undo' : 'Complete'}</button>
        {askDel === g.id ? (
          <>
            <button type="button" className="hk-btn danger" onClick={remove}>Yes, remove {g.title}</button>
            <button type="button" className="hk-btn" onClick={() => setAskDel(null)}>Keep it</button>
          </>
        ) : (
          <button type="button" className="hk-btn ghost" onClick={() => setAskDel(g.id)}>Remove</button>
        )}
      </div>
      {editing && (
        <form id={`hk-e${g.id}-form`} className="hk-stone-edit" onSubmit={save} noValidate>
          <StoneFields v={v} set={setV} id={`hk-e${g.id}`} />
          <button type="submit" className="hk-btn primary">Save stone</button>
        </form>
      )}
    </li>
  )
}
