// Theme name: The Long Note
import { useEffect, useMemo, useRef, useState } from 'react'
import { MISSION } from '../../mission.js'
import Books from '../../Books.jsx'
import { pipeStates } from './fable.js'
import { Fermata, Tacet, useWind } from './Wind.jsx'
import Organ from './Organ.jsx'
import { Book, Changes, Tuning } from './Rooms.jsx'
import './fable.css'

// The stop knobs. `sub` is the pipe length an organ builder would print under the name.
const STOPS = [
  ['organ', 'Organ', '32′'], ['learn', 'Learn', '8′'], ['apply', 'Apply', '8′'], ['side', 'Side Quests', '4′'],
  ['tuning', 'Review', '2′'], ['wealth', 'Wealth', '16′'], ['books', 'Books', '4′'],
]
const BOOK_LABELS = {
  eyebrow: 'Books', title: 'The music library', sub: 'What is on the stand now, and what you will read after it.', add: 'Add a book',
  queue: 'On the stand', next: 'Up next', finished: 'Read', empty: 'The stand is empty. Add the first book above.', noneFinished: 'No finished books yet.',
}
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Fable({ m }) {
  const [view, setView] = useState('organ'), [done, setDone] = useState(false), [openId, setOpenId] = useState(null)
  const [chads, setChads] = useState(null), [say, setSay] = useState(''), [tacet, setTacet] = useState(false)
  const blank = useRef(null), jump = useRef(null)
  const states = useMemo(() => pipeStates(m.milestones, m.latest?.amount), [m.milestones, m.latest])
  const wind = useWind(states.flatMap((s, i) => (s.state === 'sounding' ? [i] : [])))

  const go = (v, g) => {
    if (v === view && !g) { setOpenId(null); window.scrollTo(0, 0); return } // already here: no render to wait for
    setView(v)
    setOpenId(g?.id ?? null)
    setDone(!!g?.done)
    jump.current = g ? g.id : 'top'
  }
  // Coming from a list, land on that goal. Otherwise start the new view at its top.
  useEffect(() => {
    const to = jump.current
    if (to == null) return
    jump.current = null
    if (to === 'top') window.scrollTo(0, 0)
    else document.getElementById(`fb-g-${to}`)?.scrollIntoView({ block: 'center' })
  })
  useEffect(() => {
    if (!chads) return
    const t = setTimeout(() => setChads(null), 1500)
    return () => clearTimeout(t)
  }, [chads])

  const punch = async (g, r) => {
    setOpenId(null)
    const saved = await m.goal.toggle(g)
    if (!saved) return
    setSay(saved.done ? `${g.title} is complete.` : `${g.title} is open again.`)
    if (!saved.done) return
    wind.strike(2)
    if (!still()) setChads({ k: Date.now(), x: r.left + r.width / 2, y: r.top + r.height / 2 })
  }

  if (!m.loaded) {
    return (
      <div className="skin-fable fb-wait">
        {m.error ? <div className="fb-err" role="alert"><span>{m.error}</span><button type="button" className="fb-btn" onClick={m.clearError}>Dismiss</button></div>
          : <p role="status"><Fermata size={64} />Filling the bellows</p>}
      </div>
    )
  }
  return (
    <div className="skin-fable">
      <div className="fb-jamb">
        <p className="fb-brand"><Fermata size={30} /><b>The Long Note</b><span>{MISSION.name}</span></p>
        <nav aria-label="Sections">
          {STOPS.map(([k, label, sub]) => (
            <button key={k} type="button" className={`fb-stop s-${k}${view === k ? ' on' : ''}`} aria-current={view === k ? 'page' : undefined} onClick={() => go(k)}>
              <span>{label}</span><small aria-hidden="true">{sub}</small>
            </button>
          ))}
          <button type="button" ref={blank} className="fb-stop blank" aria-label="Blank stop" onClick={() => { wind.setOn(false); setTacet(true) }} />
        </nav>
      </div>
      <main className="fb-main">
        {m.error && <div className="fb-err" role="alert"><span>{m.error}</span><button type="button" className="fb-btn" onClick={m.clearError}>Dismiss</button></div>}
        <div className="fb-view" key={view}>
          {view === 'organ' && <Organ m={m} go={go} wind={wind} states={states} />}
          {(view === 'learn' || view === 'apply' || view === 'side') && <Book m={m} cat={view} go={go} done={done} setDone={setDone} openId={openId} setOpenId={setOpenId} onPunch={punch} />}
          {view === 'tuning' && <Tuning m={m} go={go} />}
          {view === 'wealth' && <Changes m={m} />}
          {view === 'books' && <div className="fb-page"><Books m={m} labels={BOOK_LABELS} /></div>}
        </div>
      </main>
      <div className="sr" role="status" aria-live="polite">{say}</div>
      {chads && (
        <div className="fb-chads" aria-hidden="true" key={chads.k} style={{ left: chads.x, top: chads.y }}>
          {Array.from({ length: 16 }, (_, i) => <i key={i} style={{ '--x': `${(i - 7.5) * 13}px`, '--y': `${90 + ((i * 53) % 110)}px`, '--up': `${-20 - ((i * 37) % 50)}px`, animationDelay: `${(i % 5) * 35}ms` }} />)}
        </div>
      )}
      {tacet && <Tacet onClose={() => { setTacet(false); blank.current?.focus() }} />}
    </div>
  )
}
