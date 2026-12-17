// Theme name: The Unfinished Cathedral
import { useEffect, useState } from 'react'
import { MISSION } from '../../mission.js'
import Books from '../../Books.jsx'
import Nave from './Nave.jsx'
import Quarry from './Quarry.jsx'
import Survey from './Survey.jsx'
import Ledger from './Ledger.jsx'
import { MasonMark } from './Art.jsx'
import { EGG_TAPS, EGG_LINE } from './haiku.js'
import './haiku.css'

const VIEWS = [['nave', 'Nave'], ['quarry', 'Quarry'], ['survey', 'Survey'], ['ledger', 'Ledger'], ['books', 'Scriptorium']]
const BOOK_LABELS = {
  eyebrow: 'Scriptorium',
  title: 'The scriptorium',
  sub: 'Manuscripts to copy, in the order the scribes should take them up.',
  add: 'Add a manuscript',
  queue: 'Copying queue',
  next: 'Next to copy',
  finished: 'Bound volumes',
  empty: 'No manuscripts waiting. Add the first one above.',
  emptyFilter: 'No manuscripts in this area.',
  noneFinished: 'No bound volumes yet.',
}

// A skin takes the whole useMission() result as `m`. Views are chosen with a small state machine; nothing is routed.
export default function Haiku({ m }) {
  const [view, setView] = useState('nave')
  const [focus, setFocus] = useState(null) // a goal to open in the quarry
  const [taps, setTaps] = useState(0)
  const [egg, setEgg] = useState(false)

  const go = (v, g) => { setView(v); setFocus(g ? { id: g.id } : null) }
  useEffect(() => { if (!taps) return; const t = setTimeout(() => setTaps(0), 2000); return () => clearTimeout(t) }, [taps])
  const tap = () => {
    const n = taps + 1
    if (n >= EGG_TAPS) { setTaps(0); setEgg(true) } else setTaps(n)
  }

  const error = m.error && (
    <div className="hk-err" role="alert">
      <span>{m.error}</span>
      <button type="button" className="hk-btn" onClick={m.clearError}>Dismiss</button>
    </div>
  )

  if (!m.loaded) {
    return (
      <div className="skin-haiku">
        {error}
        <p className="hk-quiet hk-loading">Laying the first course…</p>
      </div>
    )
  }

  return (
    <div className="skin-haiku">
      <a className="hk-skip" href="#hk-main">Skip to the content</a>
      <div className="hk-wrap">
        <header className="hk-top">
          <div className="hk-brand">
            <span className="hk-brand-cap">{MISSION.name}</span>
            <span className="hk-brand-t">The Unfinished <i>Cathedral</i></span>
          </div>
          <nav aria-label="Cathedral sections">
            {VIEWS.map(([k, l]) => (
              <button key={k} type="button" className={view === k ? 'on' : ''} aria-current={view === k ? 'page' : undefined} onClick={() => go(k)}>{l}</button>
            ))}
          </nav>
        </header>

        {error}

        <main id="hk-main" className="hk-main" key={view} tabIndex={-1}>
          {view === 'nave' && <Nave m={m} go={go} />}
          {view === 'quarry' && <Quarry m={m} focus={focus} />}
          {view === 'survey' && <Survey m={m} go={go} />}
          {view === 'ledger' && <Ledger m={m} />}
          {view === 'books' && <Books m={m} labels={BOOK_LABELS} />}
        </main>

        <footer className="hk-foot">
          <p>Built in stone for a day the masons will not see.</p>
          <MasonMark onTap={tap} />
        </footer>
      </div>

      {egg && (
        <div className="hk-egg" role="note">
          <p className="hk-egg-k">Scratched into the foundations</p>
          <p className="hk-egg-q">“{EGG_LINE}”</p>
          <p className="hk-quiet">Attributed to Antoni Gaudí, architect of a cathedral he knew he would not see finished.</p>
          <button type="button" className="hk-btn" onClick={() => setEgg(false)}>Close</button>
        </div>
      )}
    </div>
  )
}
