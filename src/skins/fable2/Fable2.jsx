// Theme name: One Small Push
import { useEffect, useState } from 'react'
import { MISSION, money, pct, date as fmtDate } from '../../mission.js'
import { FLOOR, short } from '../../derive.js'
import WealthChart from '../../WealthChart.jsx'
import Books from '../../Books.jsx'
import { frontOf, halves, lineUp, heightsOf, changeSince, MILESTONE_PIPS } from './fable2.js'
import { ROOMS, Line, PipFace, clack } from './Scene.jsx'
import { Mosaic, SnapForm, Sure, useWide } from './Bits.jsx'
import Home from './Home.jsx'
import { Room, Review } from './Rooms.jsx'
import './fable2.css'

// Seven rooms, numbered 0 to 6 in pips like the suits of a domino set.
const NAV = [['run', 'Home'], ['learn', 'Learn'], ['apply', 'Apply'], ['side', 'Side'], ['review', 'Review'], ['wealth', 'Wealth'], ['books', 'Books']]
const BOOK_LABELS = { title: 'The boneyard', sub: 'In dominoes, the boneyard is where you draw your next tile. These are the books you draw from, in order.', add: 'Add book', queue: 'Draw pile', next: 'Draw next', finished: 'Played', empty: 'The boneyard is empty. Add the first book above.', noneFinished: 'No books played yet.' }

function Wealth({ m }) {
  const wide = useWide(), cap = wide ? 10 : 5
  const recent = m.snaps.slice(-cap), hs = heightsOf(recent.map((s) => s.amount)), marks = m.milestones.map((x) => x.amount)
  const items = recent.length
    ? recent.map((s, i) => ({ id: s.id, label: short(s.amount), h: hs[i], lean: 0, ink: i === recent.length - 1, pips: MILESTONE_PIPS[Math.floor(frontOf(s.amount, marks, FLOOR)) - 1] ?? [0, 0] }))
    : [{ id: 'blank', label: '', pips: [0, 0], lean: 0 }]
  const rows = m.snaps.map((s, i) => ({ ...s, change: i ? changeSince(m.snaps[i - 1].amount, s.amount) : null })).reverse()
  return (
    <>
      <header className="f2-head">
        <div className="f2-head-t">
          <h1 className="f2-h1">Wealth</h1>
          {m.latest ? <><p className="sr">Latest: {money(m.latest.amount, false)}</p><Mosaic text={money(m.latest.amount, false)} className="md" /><p className="f2-lead">on {fmtDate(m.latest.date)}, {pct(m.progress)} of {money(MISSION.target)}</p></> : <p className="f2-lead">Each snapshot stands up one domino.</p>}
        </div>
        <Line items={items} pal={ROOMS.wealth} thick={0.3} gap={0.36} label={recent.length ? `Your last ${recent.length} snapshots as dominoes, taller for larger amounts on a log scale. The latest is black.` : 'One blank domino, waiting for a first snapshot.'} />
      </header>
      <div className="f2-cols">
        <div className="f2-slab"><h2 className="f2-h2">Add a snapshot</h2><SnapForm m={m} /></div>
        <section className="f2-chart" aria-label="Net worth chart" tabIndex={0}><WealthChart snaps={m.snaps} /></section>
      </div>
      <section className="f2-sec" aria-labelledby="f2-log">
        <h2 id="f2-log" className="f2-h2">Every snapshot <span>{rows.length}</span></h2>
        {rows.length === 0 ? <p className="f2-none">No snapshots yet. Add your net worth above, whatever it is.</p> : (
          <table className="f2-table">
            <thead><tr><th scope="col">Date</th><th scope="col" className="r">Net worth</th><th scope="col" className="r">Change</th><th scope="col">Note</th><th scope="col"><span className="sr">Delete</span></th></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td>{fmtDate(s.date)}</td>
                  <td className="r amt">{money(s.amount, false)}</td>
                  <td className="r chg">{s.change == null ? 'n/a' : `${s.change >= 0 ? '+' : ''}${pct(s.change)}`}</td>
                  <td className="note">{s.note}</td>
                  <td className="x"><Sure what={`the ${fmtDate(s.date)} snapshot`} onYes={() => m.snap.remove(s.id)} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </>
  )
}

function Boneyard({ m }) {
  const wide = useWide(), open = m.books.filter((b) => !b.done).map((b) => b.id)
  const line = lineUp(m.books, wide ? 9 : 5)
  const items = line.length
    ? line.map((b) => ({ id: b.id, label: b.title, lean: b.done ? 1 : open[0] === b.id ? 0.55 : 0, pips: halves(b.done ? 12 : Math.min(12, open.indexOf(b.id) + 1)) }))
    : [{ id: 'blank', label: '', pips: [0, 0], lean: 0 }]
  return (
    <>
      <div className="f2-shelf"><Line items={items} pal={ROOMS.books} thick={0.27} gap={0.42} label={line.length ? 'Your books as dominoes: finished ones have fallen, the next one is leaning.' : 'One blank domino, waiting for a first book.'} /></div>
      <div className="f2-books"><Books m={m} labels={BOOK_LABELS} /></div>
    </>
  )
}

export default function Fable2({ m }) {
  const [view, setView] = useState('run'), [open, setOpen] = useState(null)
  const [wipe, setWipe] = useState(null), [toast, setToast] = useState(null), [sound, setSound] = useState(true)
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 7000); return () => clearTimeout(t) }, [toast])

  // The old room is a domino too: it topples off the screen and leaves the new one standing there.
  const go = (v, g) => {
    if (v !== view) { setWipe({ k: Date.now(), from: view }); window.scrollTo(0, 0) }
    setView(v)
    setOpen(g?.id ?? null)
  }
  const topple = async (g) => {
    const r = await m.goal.toggle(g)
    if (!r) return
    setOpen(null)
    setToast({ was: g, text: r.done ? `${r.title} is down.` : `${r.title} is standing again.` })
    if (r.done && sound) setTimeout(() => clack(3), 260)
  }
  // Undo puts the goal back exactly as it was, progress included.
  const undo = async ({ was }) => { if (await m.goal.patch(was.id, { done: !!was.done, progress: was.progress })) setToast(null) }

  const pal = ROOMS[view], suit = (v) => NAV.findIndex(([k]) => k === v)
  const vars = { '--bg': pal.bg, '--shade': pal.shadow, '--edge': pal.edge }
  if (!m.loaded) return (
    <div className="skin-fable2" style={vars}>
      {m.error ? <div className="f2-err" role="alert"><span>{m.error}</span><button type="button" className="f2-btn bone" onClick={m.clearError}>Dismiss</button></div> : <p className="f2-load" role="status">Standing up the dominoes…</p>}
    </div>
  )
  return (
    <div className="skin-fable2" style={vars}>
      <header className="f2-top">
        <p className="f2-brand">{MISSION.name}</p>
        <nav aria-label="Main">
          {NAV.map(([k, l], i) => <button key={k} type="button" aria-current={view === k ? 'page' : undefined} onClick={() => go(k)}><PipFace n={i} /><span>{l}</span></button>)}
        </nav>
      </header>
      {m.error && <div className="f2-err" role="alert"><span>{m.error}</span><button type="button" className="f2-btn bone" onClick={m.clearError}>Dismiss</button></div>}
      <main key={view}>
        {view === 'run' && <Home m={m} go={go} sound={sound} setSound={setSound} />}
        {['learn', 'apply', 'side'].includes(view) && <Room m={m} cat={view} open={open} setOpen={setOpen} topple={topple} go={go} />}
        {view === 'review' && <Review m={m} go={go} topple={topple} />}
        {view === 'wealth' && <Wealth m={m} />}
        {view === 'books' && <Boneyard m={m} />}
      </main>
      <div className="f2-toast-box" role="status">
        {toast && <div className="f2-toast"><span>{toast.text}</span><button type="button" onClick={() => undo(toast)}>Undo</button></div>}
      </div>
      {wipe && (
        <div className="f2-wipe" key={wipe.k} aria-hidden="true">
          <div style={{ background: ROOMS[wipe.from].bg }} onAnimationEnd={() => setWipe(null)}><PipFace n={suit(wipe.from)} /><i /><PipFace n={suit(view)} /></div>
        </div>
      )}
    </div>
  )
}
