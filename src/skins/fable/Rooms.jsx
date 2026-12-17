// The music book (goals), the tuning bench (review) and the chord changes (wealth).
import { useState } from 'react'
import { MISSION, money, pct, date as fmtDate } from '../../mission.js'
import { today, daysSince, STALE_DAYS } from '../../derive.js'
import WealthChart from '../../WealthChart.jsx'
import { MANUALS, cardsOf, count, chordChanges, daysLate } from './fable.js'
import { Ic } from './Wind.jsx'

/* Two-step delete, so nothing leaves the book by accident. */
function Remove({ label, ask, onYes, compact }) {
  const [sure, setSure] = useState(false)
  if (!sure) return <button type="button" className={`fb-btn quiet${compact ? ' sq' : ''}`} aria-label={label} onClick={() => setSure(true)}><Ic n="trash" />{!compact && 'Delete'}</button>
  return (
    <span className="fb-sure" role="group" aria-label={ask}><span>{ask}</span>
      <button type="button" className="fb-btn danger" onClick={onYes}>Delete</button>
      <button type="button" className="fb-btn quiet" autoFocus onClick={() => setSure(false)}>Keep</button>
    </span>
  )
}

function Editor({ g, m, onClose, onMoved }) {
  const [f, setF] = useState({ title: g.title, notes: g.notes || '', category: g.category, progress: g.progress, due: g.due || '' })
  const [busy, setBusy] = useState(false)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const save = async (e) => {
    e.preventDefault()
    if (!f.title.trim()) return
    setBusy(true)
    const body = { title: f.title.trim(), notes: f.notes, category: f.category, due: f.due || null }
    if (!g.done) body.progress = +f.progress
    const r = await m.goal.patch(g.id, body)
    setBusy(false)
    if (!r) return
    if (r.category !== g.category) onMoved(r)
    else onClose()
  }
  return (
    <form className="fb-edit" id={`fb-ed-${g.id}`} aria-label={`Edit ${g.title}`} onSubmit={save} onKeyDown={(e) => { if (e.key === 'Escape') onClose() }}>
      <label className="fb-f wide"><span>Title</span><input className="fb-in" required maxLength={200} value={f.title} onChange={set('title')} autoFocus /></label>
      <label className="fb-f wide"><span>Notes</span><textarea className="fb-in" rows="3" maxLength={2000} value={f.notes} onChange={set('notes')} /></label>
      <fieldset className="fb-f"><legend>Category</legend>
        <div className="fb-radios">{Object.entries(MANUALS).map(([k, man]) => (
          <label key={k} className={`c-${k}`}><input type="radio" name={`fb-cat-${g.id}`} value={k} checked={f.category === k} onChange={set('category')} /><span>{man.plain}</span></label>
        ))}</div>
      </fieldset>
      <label className="fb-f"><span>Due date</span><input className="fb-in" type="date" value={f.due} onChange={set('due')} /></label>
      {!g.done && <label className="fb-f wide"><span>Progress: {f.progress}%</span><input type="range" min="0" max="100" step="1" value={f.progress} onChange={set('progress')} /></label>}
      <div className="fb-acts wide">
        <Remove label={`Delete ${g.title}`} ask="Delete this goal?" onYes={() => m.goal.remove(g.id)} />
        <span className="sp" />
        <button type="button" className="fb-btn quiet" onClick={onClose}>Cancel</button>
        <button className="fb-btn" disabled={busy || !f.title.trim()}>Save</button>
      </div>
    </form>
  )
}

function Card({ g, m, open, setOpen, onPunch, go }) {
  const late = !g.done && g.due && g.due < today(), p = g.done ? 100 : g.progress
  const close = () => { setOpen(null); setTimeout(() => document.getElementById(`fb-t-${g.id}`)?.focus(), 0) }
  return (
    <li className={`fb-card${g.done ? ' done' : ''}`} id={`fb-g-${g.id}`}>
      <div className="fb-card-r">
        <div className="fb-card-m">
          <button type="button" id={`fb-t-${g.id}`} className="fb-card-t" aria-expanded={open} aria-controls={`fb-ed-${g.id}`} onClick={() => setOpen(open ? null : g.id)}>{g.title}</button>
          <p className="fb-card-s">
            {g.done ? `Played${g.done_at ? ` ${fmtDate(g.done_at.slice(0, 10))}` : ''}` : `${p}% punched`}
            {late ? <em><Ic n="late" size={14} />{count(daysLate(g.due, today()), 'day')} late</em> : g.due && !g.done ? <span>Due {fmtDate(g.due)}</span> : null}
          </p>
        </div>
        <button type="button" className={`fb-btn${g.done ? ' quiet' : ''}`} aria-label={`${g.done ? 'Undo' : 'Complete'}: ${g.title}`} onClick={(e) => onPunch(g, e.currentTarget.getBoundingClientRect())}><Ic n={g.done ? 'undo' : 'check'} />{g.done ? 'Undo' : 'Complete'}</button>
      </div>
      <div className="fb-slot" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-label={`Progress on ${g.title}`}><i style={{ width: `${p}%` }} /></div>
      {g.notes && !open ? <p className="fb-card-n">{g.notes}</p> : null}
      {open && <Editor g={g} m={m} onClose={close} onMoved={(r) => go(r.category, r)} />}
    </li>
  )
}

export function Book({ m, cat, go, done, setDone, openId, setOpenId, onPunch }) {
  const man = MANUALS[cat], c = m.categories[cat], list = cardsOf(m.goals, cat, done)
  const [title, setTitle] = useState(''), [due, setDue] = useState('')
  const add = async (e) => {
    e.preventDefault()
    if (!title.trim()) return
    const r = await m.goal.add({ title: title.trim(), category: cat, due: due || null })
    if (r) { setTitle(''); setDue(''); setDone(false) }
  }
  return (
    <div className={`fb-page c-${cat}`}>
      <header className="fb-title"><p>{man.name}</p><h1>{man.plain}</h1><p className="fb-blurb">{man.blurb}</p></header>
      <form className="fb-add" onSubmit={add} aria-label={`Add a goal to ${man.plain}`}>
        <label className="fb-f grow"><span>{man.ask}</span><input className="fb-in" required maxLength={200} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="fb-f"><span>Due (optional)</span><input className="fb-in" type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
        <button className="fb-btn" disabled={!title.trim()}><Ic n="plus" />Add goal</button>
      </form>
      <div className="fb-tabs" role="group" aria-label="Show goals">
        <button type="button" aria-pressed={!done} onClick={() => { setDone(false); setOpenId(null) }}>Open {c.open}</button>
        <button type="button" aria-pressed={done} onClick={() => { setDone(true); setOpenId(null) }}>Done {c.done}</button>
      </div>
      {list.length === 0 ? (
        <div className="fb-blank"><div className="fb-slot" aria-hidden="true" /><p>{done ? 'Nothing played yet. Complete a goal and its card lands here.' : c.total ? 'Every card in this book has been played.' : 'An uncut card. Add a goal above and punch it a little at a time.'}</p></div>
      ) : (
        <ul className="fb-book">{list.map((g) => <Card key={g.id} g={g} m={m} go={go} open={openId === g.id} setOpen={setOpenId} onPunch={onPunch} />)}</ul>
      )}
    </div>
  )
}

export function Tuning({ m, go }) {
  const groups = [
    ['Overdue', 'Missed their entry.', m.overdue, (g) => `${count(daysLate(g.due, today()), 'day')} late`, 'Every entry was on time.'],
    ['Stalled', `No change in ${STALE_DAYS} days or more.`, m.stalled, (g) => `Quiet for ${Math.floor(daysSince(g.updated_at))} days`, 'Nothing has gone quiet.'],
    ['Almost', '75% or further. One push each.', m.almost, (g) => `${g.progress}% punched`, 'Nothing is close to finished yet.'],
    ['Recent', 'Completed in the last 30 days.', m.recent, (g) => `Played ${fmtDate(g.done_at.slice(0, 10))}`, 'No goals completed this month.'],
  ]
  return (
    <div className="fb-page">
      <header className="fb-title"><p>Review</p><h1>Tuning</h1><p className="fb-blurb">Organs drift. Once a week, walk along the pipes and listen for the ones that need a hand.</p></header>
      <div className="fb-tuning">
        {groups.map(([name, hint, list, when, none], i) => (
          <section key={name} aria-labelledby={`fb-r-${i}`}>
            <div className="fb-fork" aria-hidden="true"><svg viewBox="0 0 40 120"><path d="M10 4v48c0 14 20 14 20 0V4M20 63v48" /></svg><b>{list.length}</b></div>
            <div>
              <h2 id={`fb-r-${i}`}>{name}<span className="sr">, {list.length}</span></h2><p className="hint">{hint}</p>
              {list.length === 0 ? <p className="fb-quiet">{none}</p> : (
                <ul>{list.map((g) => (
                  <li key={g.id}><button type="button" className={`c-${g.category}`} onClick={() => go(g.category, g)}><b>{g.title}</b><span>{MANUALS[g.category].plain}. {when(g)}</span></button></li>
                ))}</ul>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

export function Changes({ m }) {
  const [date, setDate] = useState(today()), [amount, setAmount] = useState(''), [note, setNote] = useState('')
  const ok = amount !== '' && Number.isFinite(+amount) && !!date
  const submit = async (e) => {
    e.preventDefault()
    if (!ok) return
    const r = await m.snap.add({ date, amount: +amount, note: note.trim() })
    if (r) { setAmount(''); setNote('') }
  }
  const rows = chordChanges(m.snaps)
  return (
    <div className="fb-page">
      <header className="fb-title"><p>Wealth</p><h1>Chord changes</h1><p className="fb-blurb">In a very slow piece, people travel for years to hear one note change. Each snapshot is one of those days.</p></header>
      <form className="fb-add" onSubmit={submit} aria-label="Add a snapshot">
        <label className="fb-f"><span>Date</span><input className="fb-in" type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <label className="fb-f"><span>Net worth ({MISSION.symbol})</span><input className="fb-in" type="number" inputMode="decimal" step="any" required value={amount} onChange={(e) => setAmount(e.target.value)} /></label>
        <label className="fb-f grow"><span>Note (optional)</span><input className="fb-in" maxLength={200} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <button className="fb-btn" disabled={!ok}><Ic n="plus" />Add snapshot</button>
      </form>
      <section className="fb-chart" aria-label="Net worth chart"><WealthChart snaps={m.snaps} /></section>
      <div className="fb-h"><h2>Every change so far</h2>{rows.length > 1 && <p>Growth is also given as an interval: half as much again is a fifth, double is an octave.</p>}</div>
      {rows.length === 0 ? <p className="fb-quiet">No snapshots yet.</p> : (
        <table className="fb-table">
          <thead><tr><th scope="col">Date</th><th scope="col" className="r">Net worth</th><th scope="col" className="r">Change</th><th scope="col">Interval</th><th scope="col">Note</th><th scope="col"><span className="sr">Delete</span></th></tr></thead>
          <tbody>
            {rows.map((s) => (
              <tr key={s.id}>
                <td data-l="Date">{fmtDate(s.date)}</td>
                <td data-l="Net worth" className="r amt">{money(s.amount, false)}</td>
                <td data-l="Change" className="r">{s.change == null ? (s.no === 1 ? 'First' : 'n/a') : `${s.change > 0 ? '+' : ''}${pct(s.change)}`}</td>
                <td data-l="Interval" className="iv">{s.interval?.text ?? (s.no === 1 ? 'opening note' : 'n/a')}</td>
                <td data-l="Note" className={`nt${s.note ? '' : ' none'}`}>{s.note}</td>
                <td className="x"><Remove compact label={`Delete snapshot from ${fmtDate(s.date)}`} ask="Delete?" onYes={() => m.snap.remove(s.id)} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
