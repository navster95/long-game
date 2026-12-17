// Theme name: Deep Strata
import { useEffect, useState } from 'react'
import { MISSION } from '../../mission.js'
import { Btn, ErrorBar } from './parts.jsx'
import { Specimens, Review } from './Goals.jsx'
import { Dashboard, Ledger, LibraryView } from './Views.jsx'
import { eggLine } from './sonnet.js'
import './sonnet.css'

const TABS = [
  ['core', 'Core', 'The core sample'],
  ['specimens', 'Specimens', 'Goals'],
  ['survey', 'Survey', 'Review'],
  ['ledger', 'Ledger', 'Wealth'],
  ['library', 'Library', 'Books'],
]

export default function Sonnet({ m }) {
  const [view, setView] = useState('core')
  const [egg, setEgg] = useState(false)

  useEffect(() => {
    if (!egg) return undefined
    const t = setTimeout(() => setEgg(false), 9000)
    return () => clearTimeout(t)
  }, [egg])

  const go = (k) => { setView(k); if (typeof window !== 'undefined') window.scrollTo?.({ top: 0 }) }

  return (
    <div className="skin-sonnet">
      <a className="sn-skip" href="#sn-main">Skip to content</a>
      <header className="sn-top">
        <div className="sn-brand"><svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true"><path d="M3 9q7-4 14 0t14 0V14q-7 4-14 0T3 14Z" className="a" /><path d="M3 17q7-4 14 0t14 0V22q-7 4-14 0T3 22Z" className="b" /><path d="M3 25q7-4 14 0t14 0V28q-7 4-14 0T3 28Z" className="c" /></svg><div><b>{MISSION.name}</b><small>Deep Strata · a field survey of patience</small></div></div>
        <nav className="sn-nav" aria-label="Views">
          {TABS.map(([k, label, hint]) => (
            <button key={k} type="button" aria-current={view === k ? 'page' : undefined} onClick={() => go(k)}><span>{label}</span><small>{hint}</small></button>
          ))}
        </nav>
      </header>
      <main id="sn-main" className="sn-main">
        <ErrorBar m={m} />
        {!m.loaded && !m.error && <div className="sn-loading" role="status"><i /><i /><i /><span>Reading the core…</span></div>}
        {!m.loaded && m.error && <p className="sn-empty">The core could not be read. Dismiss the message and reload to try again.</p>}
        {m.loaded && view === 'core' && <Dashboard m={m} onEgg={() => setEgg(true)} />}
        {m.loaded && view === 'specimens' && <Specimens m={m} />}
        {m.loaded && view === 'survey' && <Review m={m} />}
        {m.loaded && view === 'ledger' && <Ledger m={m} />}
        {m.loaded && view === 'library' && <LibraryView m={m} />}
        <footer className="sn-foot">Sediment settles about a hair's width a year. Cathedrals of stone are made that way.</footer>
      </main>
      {egg && (
        <div className="sn-egg" role="status">
          <svg className="tri" viewBox="0 0 80 40" aria-hidden="true"><ellipse cx="40" cy="22" rx="30" ry="13" /><path d="M10 22h60M20 14v16M30 11v22M40 10v24M50 11v22M60 14v16" /><path d="M10 22q-8-12 6-14" /><circle cx="68" cy="16" r="2.5" /></svg>
          <p>{eggLine(Math.max(1, Math.round(MISSION.year - new Date().getFullYear())))}</p>
          <Btn icon="close" onClick={() => setEgg(false)} aria-label="Dismiss fossil note">Close</Btn>
        </div>
      )}
    </div>
  )
}
