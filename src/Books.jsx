import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { date } from './mission.js'
import { areaColors, areaCounts, areaKey, dropIndex, mergeAreas, reorder, step } from './books.js'
import './books.css'

// Shared, themeable reading queue. Skins render <Books m={m} labels={...} /> and theme it with --books-* variables (see BOOKS_INTEGRATION.md).
const LABELS = {
  eyebrow: '', title: 'Books', sub: 'Everything you plan to read, in the order you should read it.',
  add: 'Add a book', queue: 'Reading queue', next: 'Up next', finished: 'Finished',
  empty: 'Nothing in the queue yet. Add the first book above.', emptyFilter: 'No books in this area.', noneFinished: 'No finished books yet.',
}

const P = (d) => <path d={d} />
const ICON = {
  grip: <><circle cx="9" cy="6" r="1.5" /><circle cx="15" cy="6" r="1.5" /><circle cx="9" cy="12" r="1.5" /><circle cx="15" cy="12" r="1.5" /><circle cx="9" cy="18" r="1.5" /><circle cx="15" cy="18" r="1.5" /></>,
  up: P('M6 14l6-6 6 6'), down: P('M6 10l6 6 6-6'), right: P('M9 6l6 6-6 6'),
  edit: P('M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4'),
  trash: P('M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13'),
}
const Ic = ({ n, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill={n === 'grip' ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{ICON[n]}</svg>
)
const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

// `slot` is a color index from areaColors(); a color never carries meaning on its own, the label is always shown.
function Chip({ name, slot, onRemove, children }) {
  return (
    <span className="bk-chip"><i style={{ '--dot': `var(--_c${slot})` }} /><span>{name}</span>{children}
      {onRemove && <button type="button" aria-label={`Remove ${name}`} onClick={onRemove}>×</button>}
    </span>
  )
}

// Chips + text input. Comma or Enter turns the text into a chip; Backspace on empty text removes the last chip.
function AreaInput({ label, areas, setAreas, draft, setDraft, known, colors, id }) {
  const slotOf = (name) => {
    const k = areaKey(name)
    if (k in colors) return colors[k]
    return Math.min(Object.keys(colors).length + areas.filter((a) => !(areaKey(a) in colors)).findIndex((a) => areaKey(a) === k), 6) // provisional: where it will land
  }
  const commit = (text) => { setAreas(mergeAreas(areas, text)); setDraft('') }
  const q = draft.trim().toLowerCase()
  const sugg = known.filter((a) => !areas.some((x) => areaKey(x) === areaKey(a)) && (!q || areaKey(a).includes(q))).slice(0, 8)
  const full = areas.length >= 6
  return (
    <div className="bk-field">
      <label htmlFor={id}>{label}</label>
      <div className="bk-chipbox" onClick={(e) => e.target === e.currentTarget && document.getElementById(id)?.focus()}>
        {areas.map((a) => <Chip key={areaKey(a)} name={a} slot={slotOf(a)} onRemove={() => setAreas(areas.filter((x) => x !== a))} />)}
        <input
          id={id} className="bk-in" value={draft} maxLength={60} disabled={full} autoComplete="off"
          placeholder={full ? 'Up to 6 areas' : areas.length ? '' : 'Investing, Leadership…'}
          onChange={(e) => (e.target.value.includes(',') ? commit(e.target.value) : setDraft(e.target.value))}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && draft.trim()) { e.preventDefault(); commit(draft) }
            else if (e.key === 'Backspace' && !draft && areas.length) setAreas(areas.slice(0, -1))
          }}
          onBlur={() => draft.trim() && commit(draft)}
        />
      </div>
      {!full && sugg.length > 0 && (
        <div className="bk-sugg" role="group" aria-label="Existing areas">
          {sugg.map((a) => <button key={a} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => commit(a)}>+ {a}</button>)}
        </div>
      )}
    </div>
  )
}

function Editor({ b, known, colors, onSave, onCancel }) {
  const [f, setF] = useState({ title: b.title, author: b.author, notes: b.notes })
  const [areas, setAreas] = useState(b.areas)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  return (
    <form
      className="bk-edit" aria-label={`Edit ${b.title}`}
      onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), onCancel())}
      onSubmit={async (e) => {
        e.preventDefault()
        if (!f.title.trim()) return
        setBusy(true)
        const ok = await onSave({ ...f, areas: mergeAreas(areas, draft) })
        if (!ok) setBusy(false)
      }}
    >
      <div className="bk-row2">
        <div className="bk-field"><label htmlFor={`bk-et-${b.id}`}>Title</label><input id={`bk-et-${b.id}`} className="bk-in" required maxLength={200} value={f.title} onChange={set('title')} autoFocus /></div>
        <div className="bk-field"><label htmlFor={`bk-ea-${b.id}`}>Author</label><input id={`bk-ea-${b.id}`} className="bk-in" maxLength={120} value={f.author} onChange={set('author')} /></div>
      </div>
      <AreaInput id={`bk-er-${b.id}`} label="Areas" areas={areas} setAreas={setAreas} draft={draft} setDraft={setDraft} known={known} colors={colors} />
      <div className="bk-field"><label htmlFor={`bk-en-${b.id}`}>Notes</label><textarea id={`bk-en-${b.id}`} className="bk-in" maxLength={2000} value={f.notes} onChange={set('notes')} /></div>
      <div className="bk-btns">
        <button type="button" className="bk-btn" onClick={onCancel}>Cancel</button>
        <button type="submit" className="bk-btn primary" disabled={busy || !f.title.trim()}>Save</button>
      </div>
    </form>
  )
}

export default function Books({ m, labels }) {
  const L = { ...LABELS, ...labels }
  const { books, book } = m
  const open = books.filter((b) => !b.done)
  const finished = books.filter((b) => b.done).sort((a, b) => (b.done_at || '').localeCompare(a.done_at || ''))
  const colors = areaColors(books)
  const counts = areaCounts(open)
  const [filter, setFilter] = useState(null)
  const active = counts.some((c) => areaKey(c.name) === filter) ? filter : null
  const ids = open.map((b) => b.id)
  const visible = active ? open.filter((b) => b.areas.some((a) => areaKey(a) === active)) : open
  const visIds = visible.map((b) => b.id)
  const known = areaCounts(books).map((c) => c.name)

  const [adding, setAdding] = useState({ title: '', author: '', areas: [], draft: '' })
  const [editing, setEditing] = useState(null)
  const [confirm, setConfirm] = useState(null)
  const [notesOpen, setNotesOpen] = useState({})
  const [showDone, setShowDone] = useState(false)
  const [say, setSay] = useState('')
  const [drag, setDrag] = useState(null) // { id, dy, to } once the pointer has moved; null otherwise
  const listRef = useRef(null)
  const dragRef = useRef(null)
  const refocus = useRef(null)

  // Keep keyboard focus on the control that was used after the list re-renders in its new order.
  useLayoutEffect(() => {
    const r = refocus.current
    if (!r) return
    refocus.current = null
    const row = listRef.current?.querySelector(`[data-id="${r.id}"]`)
    const el = row?.querySelector(`[data-k="${r.kind}"]:not(:disabled)`) ?? row?.querySelector('[data-k="handle"]')
    el?.focus()
  })

  const commit = (id, order, kind) => {
    if (order.join() === ids.join()) return
    const b = books.find((x) => x.id === id)
    refocus.current = { id, kind }
    setSay(`${b.title} moved to position ${order.indexOf(id) + 1} of ${order.length}`)
    book.reorder(order)
  }
  const move = (id, dir, kind) => {
    const order = step(ids, visIds, id, dir)
    if (order) commit(id, order, kind)
    else setSay(`${books.find((x) => x.id === id).title} is already ${dir < 0 ? 'first' : 'last'}${active ? ' in this view' : ''}`)
  }

  // ---- pointer drag (mouse and touch). Layout is measured once at drag start; rows are shifted with transforms. ----
  const startDrag = (e, id) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return
    e.preventDefault()
    const rows = [...listRef.current.querySelectorAll(':scope > li[data-id]')]
    const sy = scrollY, rects = rows.map((r) => r.getBoundingClientRect())
    const tops = rects.map((r) => r.top + sy), bots = rects.map((r) => r.bottom + sy)
    const i = visIds.indexOf(id), h = bots[i] - tops[i]
    const mids = rects.map((r, j) => (tops[j] + bots[j]) / 2).filter((_, j) => j !== i)
    const gap = rows.length < 2 ? 0 : i < rows.length - 1 ? tops[i + 1] - bots[i] : tops[i] - bots[i - 1]
    e.currentTarget.setPointerCapture(e.pointerId)
    dragRef.current = { id, i, to: i, h, gap, tops, bots, mids, sy, startY: e.clientY, y: e.clientY, olTop: listRef.current.getBoundingClientRect().top + sy, moved: false, raf: 0 }
    const tick = () => {
      const d = dragRef.current
      if (!d) return
      const edge = 64, vh = innerHeight
      const v = d.y < edge ? -((edge - d.y) / edge) * 18 : d.y > vh - edge ? ((d.y - (vh - edge)) / edge) * 18 : 0
      if (v) scrollBy(0, v)
      const dy = d.y - d.startY + (scrollY - d.sy)
      if (!d.moved && Math.abs(dy) < 4) { d.raf = requestAnimationFrame(tick); return }
      d.moved = true
      d.to = dropIndex(d.mids, d.tops[d.i] + d.h / 2 + dy)
      setDrag((s) => (s && s.dy === dy && s.to === d.to ? s : { id: d.id, dy, to: d.to }))
      d.raf = requestAnimationFrame(tick)
    }
    dragRef.current.raf = requestAnimationFrame(tick)
  }
  const moveDrag = (e) => { if (dragRef.current) dragRef.current.y = e.clientY }
  const endDrag = (e, cancel) => {
    const d = dragRef.current
    if (!d) return
    cancelAnimationFrame(d.raf)
    dragRef.current = null
    setDrag(null)
    if (!cancel && d.moved && d.to !== d.i) commit(d.id, reorder(ids, visIds, d.id, d.to), 'handle')
  }
  useEffect(() => {
    if (!drag) return
    const esc = (e) => e.key === 'Escape' && endDrag(e, true)
    addEventListener('keydown', esc)
    return () => removeEventListener('keydown', esc)
  }, [!!drag]) // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => cancelAnimationFrame(dragRef.current?.raf), [])

  const submit = async (e) => {
    e.preventDefault()
    if (!adding.title.trim()) return
    const r = await book.add({ title: adding.title, author: adding.author, areas: mergeAreas(adding.areas, adding.draft) })
    if (r) { setAdding({ title: '', author: '', areas: [], draft: '' }); setSay(`${r.title} added to the end of the queue`); document.getElementById('bk-new-title')?.focus() }
  }

  const slot = (name) => colors[areaKey(name)] ?? 6
  const chips = (b) => b.areas.length > 0 && <div className="bk-chips">{b.areas.map((a) => <Chip key={areaKey(a)} name={a} slot={slot(a)} />)}</div>
  const notes = (b) => b.notes && (
    <button type="button" className="bk-note" aria-expanded={!!notesOpen[b.id]} onClick={() => setNotesOpen({ ...notesOpen, [b.id]: !notesOpen[b.id] })}>{b.notes}</button>
  )
  const check = (b) => (
    <label className="bk-check" title={b.done ? 'Mark as not finished' : 'Mark as finished'}>
      <input type="checkbox" checked={b.done} aria-label={`${b.done ? 'Mark as not finished' : 'Mark as finished'}: ${b.title}`} onChange={async () => {
        const r = await book.toggle(b)
        if (r) setSay(r.done ? `${b.title} finished` : `${b.title} moved back to the end of the queue`)
      }} />
    </label>
  )
  const del = (b) => confirm === b.id ? (
    <div className="bk-confirm" role="group" aria-label={`Delete ${b.title}?`}>
      <span>Delete this book?</span>
      <button type="button" className="bk-btn danger" onClick={() => { book.remove(b.id); setConfirm(null); setSay(`${b.title} deleted`) }}>Delete</button>
      <button type="button" className="bk-btn" autoFocus onClick={() => setConfirm(null)}>Keep</button>
    </div>
  ) : (
    <button type="button" className="bk-ibtn danger" data-k="del" aria-label={`Delete ${b.title}`} title="Delete" onClick={() => setConfirm(b.id)}><Ic n="trash" /></button>
  )

  const shiftOf = (j, d) => {
    if (!d) return null
    const dd = dragRef.current
    if (!dd) return null
    if (j === dd.i) return d.dy
    const s = dd.h + dd.gap
    if (d.to > dd.i && j > dd.i && j <= d.to) return -s
    if (d.to < dd.i && j >= d.to && j < dd.i) return s
    return null
  }
  const dd = dragRef.current
  const slotTop = drag && dd && (dd.to <= dd.i ? dd.tops[dd.to] : dd.bots[dd.to] - dd.h) - dd.olTop

  return (
    <div className="books">
      <header className="bk-head">
        {L.eyebrow && <div className="bk-eyebrow">{L.eyebrow}</div>}
        <h1 className="bk-h1">{L.title}</h1>
        <p className="bk-sub">{L.sub}</p>
      </header>
      <div className="bk-sr" role="status" aria-live="polite">{say}</div>

      <form className="bk-card bk-form" onSubmit={submit} aria-label={L.add}>
        <div className="bk-field"><label htmlFor="bk-new-title">Title</label><input id="bk-new-title" className="bk-in" required maxLength={200} value={adding.title} onChange={(e) => setAdding({ ...adding, title: e.target.value })} placeholder="Atomic Habits" /></div>
        <div className="bk-field"><label htmlFor="bk-new-author">Author</label><input id="bk-new-author" className="bk-in" maxLength={120} value={adding.author} onChange={(e) => setAdding({ ...adding, author: e.target.value })} placeholder="James Clear" /></div>
        <AreaInput id="bk-new-areas" label="Reading it for" areas={adding.areas} setAreas={(a) => setAdding((s) => ({ ...s, areas: a }))} draft={adding.draft} setDraft={(d) => setAdding((s) => ({ ...s, draft: d }))} known={known} colors={colors} />
        <button type="submit" className="bk-btn primary" disabled={!adding.title.trim()}>{L.add}</button>
      </form>

      <h2 className="bk-h2"><b>{L.queue}</b> <span>{open.length}</span></h2>
      {counts.length > 0 && (
        <div className="bk-filter" role="group" aria-label="Filter by area">
          <button type="button" className="bk-chip" aria-pressed={!active} onClick={() => setFilter(null)}>All <em>{open.length}</em></button>
          {counts.map((c) => (
            <button key={c.name} type="button" className="bk-chip" aria-pressed={active === areaKey(c.name)} onClick={() => setFilter(active === areaKey(c.name) ? null : areaKey(c.name))}>
              <i style={{ '--dot': `var(--_c${slot(c.name)})` }} /><span>{c.name}</span> <em>{c.count}</em>
            </button>
          ))}
        </div>
      )}
      {visible.length === 0 ? <p className="bk-empty">{active ? L.emptyFilter : L.empty}</p> : (
        <ol className="bk-list" ref={listRef} aria-label={L.queue}>
          {visible.map((b, j) => {
            const n = ids.indexOf(b.id) + 1
            if (editing === b.id) return (
              <li key={b.id} data-id={b.id} className="bk-row">
                <Editor b={b} known={known} colors={colors} onCancel={() => { refocus.current = { id: b.id, kind: 'edit' }; setEditing(null) }}
                  onSave={async (f) => { const r = await book.update(b.id, f); if (r) { refocus.current = { id: b.id, kind: 'edit' }; setEditing(null); setSay(`${r.title} saved`) } return !!r }} />
              </li>
            )
            const lifted = drag?.id === b.id
            const sh = shiftOf(j, drag)
            return (
              <li key={b.id} data-id={b.id} className={`bk-row${lifted ? ' lifted' : ''}${drag && !lifted && !reduced() ? ' shift' : ''}`} style={sh != null ? { transform: `translateY(${sh}px)` } : undefined}>
                <button type="button" className="bk-handle" data-k="handle" aria-label={`Reorder ${b.title}, position ${n} of ${ids.length}. Alt plus up or down arrow moves it.`}
                  onPointerDown={(e) => startDrag(e, b.id)} onPointerMove={moveDrag} onPointerUp={(e) => endDrag(e)} onPointerCancel={(e) => endDrag(e, true)}
                  onKeyDown={(e) => { if (e.altKey && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) { e.preventDefault(); move(b.id, e.key === 'ArrowUp' ? -1 : 1, 'handle') } }}>
                  <Ic n="grip" size={18} />
                </button>
                <span className="bk-num" aria-hidden="true">{n}</span>
                <div className="bk-main">
                  <div className="bk-t" data-n={n}>{b.title}{n === 1 && <span className="bk-next">{L.next}</span>}</div>
                  {b.author && <div className="bk-by">{b.author}</div>}
                  {chips(b)}
                  {notes(b)}
                </div>
                <div className="bk-acts">
                  {confirm === b.id ? del(b) : (
                    <>
                      <span className="bk-mv">
                        <button type="button" className="bk-ibtn" data-k="up" aria-label={`Move ${b.title} up`} title="Move up" disabled={visIds[0] === b.id} onClick={() => move(b.id, -1, 'up')}><Ic n="up" /></button>
                        <button type="button" className="bk-ibtn" data-k="down" aria-label={`Move ${b.title} down`} title="Move down" disabled={visIds.at(-1) === b.id} onClick={() => move(b.id, 1, 'down')}><Ic n="down" /></button>
                      </span>
                      {check(b)}
                      <button type="button" className="bk-ibtn" data-k="edit" aria-label={`Edit ${b.title}`} title="Edit" onClick={() => setEditing(b.id)}><Ic n="edit" /></button>
                      {del(b)}
                    </>
                  )}
                </div>
              </li>
            )
          })}
          {drag && dd?.moved && <li className="bk-slot" aria-hidden="true" style={{ top: slotTop, height: dd.h }} />}
        </ol>
      )}

      <button type="button" className="bk-fin" aria-expanded={showDone} aria-controls="bk-finished" onClick={() => setShowDone(!showDone)}>
        <Ic n="right" size={14} /> {L.finished} <span>{finished.length}</span>
      </button>
      {showDone && (
        <ul id="bk-finished" className="bk-list" style={{ marginTop: 8 }}>
          {finished.length === 0 && <li className="bk-empty">{L.noneFinished}</li>}
          {finished.map((b) => (
            <li key={b.id} data-id={b.id} className="bk-row bk-done-row">
              <div className="bk-main">
                <div className="bk-t">{b.title}</div>
                {b.author && <div className="bk-by">{b.author}</div>}
                {chips(b)}
                <div className="bk-by">Finished {date(b.done_at)}</div>
                {notes(b)}
              </div>
              <div className="bk-acts">{confirm === b.id ? del(b) : <>{check(b)}{del(b)}</>}</div>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
