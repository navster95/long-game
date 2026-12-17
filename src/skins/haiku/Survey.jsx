import { STALE_DAYS } from '../../derive.js'
import { surveyNote } from './haiku.js'
import { Stone } from './Art.jsx'

// The masons' inspection: overdue, gone quiet, nearly set, recently set. Each stone opens in the quarry.
export default function Survey({ m, go }) {
  const panels = [
    { k: 'overdue', title: 'Overdue', hint: 'Past their due date and still open.', list: m.overdue },
    { k: 'stalled', title: 'Gone quiet', hint: `Untouched for ${STALE_DAYS}+ days.`, list: m.stalled },
    { k: 'almost', title: 'Almost set', hint: '75% or more dressed.', list: m.almost },
    { k: 'recent', title: 'Recently set', hint: 'Keystones set in the last 30 days.', list: m.recent },
  ]
  return (
    <section className="hk-survey" aria-labelledby="hk-survey-h">
      <header className="hk-head">
        <p className="hk-eyebrow">Inspection</p>
        <h1 id="hk-survey-h">The masons' survey</h1>
        <p className="hk-lede">A walk round the site: what is late, what has gone quiet, what is nearly set.</p>
      </header>
      <div className="hk-panels">
        {panels.map((p) => (
          <section key={p.k} className={`hk-card hk-panel k-${p.k}`} aria-labelledby={`hk-p-${p.k}`}>
            <h2 id={`hk-p-${p.k}`}>{p.title} <span className="hk-count">{p.list.length}</span></h2>
            <p className="hk-quiet">{p.hint}</p>
            {p.list.length ? (
              <ul className="hk-plain">
                {p.list.map((g) => (
                  <li key={g.id}>
                    <Stone g={g} />
                    <div className="hk-plain-main">
                      <p className="hk-stone-t">{g.title}</p>
                      <p className="hk-stone-meta">{surveyNote(p.k, g)}</p>
                    </div>
                    <button type="button" className="hk-btn" aria-label={`Open ${g.title} in the quarry`} onClick={() => go('quarry', g)}>Open</button>
                  </li>
                ))}
              </ul>
            ) : <p className="hk-quiet">Nothing here. The walls are sound.</p>}
          </section>
        ))}
      </div>
    </section>
  )
}
