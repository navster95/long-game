import { MISSION, money, pct, date } from '../../mission.js'
import { naveModel } from './haiku.js'
import { Cathedral, Candles, Stone } from './Art.jsx'

// The dashboard: the building as it stands, the facts of the build, the eight windows and the next stones.
export default function Nave({ m, go }) {
  const n = naveModel(m)
  const hasStone = n.amount != null
  return (
    <section className="hk-nave" aria-labelledby="hk-nave-h">
      <header className="hk-head">
        <p className="hk-eyebrow">{MISSION.name}</p>
        <h1 id="hk-nave-h">The unfinished cathedral</h1>
        <p className="hk-lede">Each course is laid for a day the masons will not see. Keep laying them.</p>
      </header>

      <div className="hk-hero">
        <figure className="hk-figure">
          <Cathedral ratio={n.ratio} windows={n.windows} behind={n.behind} grotesques={n.grotesques} complete={m.progress >= 1} />
          <figcaption>
            {hasStone
              ? <>Raised to <strong>{money(n.amount, false)}</strong> of {money(MISSION.target, false)}, {pct(m.progress)} built.</>
              : <>No stone laid yet. Record a net worth to lay the first course.</>}
          </figcaption>
        </figure>

        <div className="hk-facts">
          <div className="hk-fact">
            <span className="hk-fact-k">Consecration</span>
            <strong className="hk-fact-v">{date(MISSION.deadline)}</strong>
            <p>{n.deadline}</p>
          </div>
          <div className="hk-fact">
            <span className="hk-fact-k">The masons' pace</span>
            <p className={`hk-tone-${n.pace.tone}`}>{n.pace.text}</p>
          </div>
          <div className="hk-fact">
            <span className="hk-fact-k">Growth needed</span>
            <p>{n.growth ?? 'Shown once a net worth is recorded.'}</p>
          </div>
          <div className="hk-fact">
            <span className="hk-fact-k">Candles for the years left</span>
            <Candles lit={n.candles.lit} more={n.candles.more} years={m.countdown.years} />
            <span className="sr">{m.countdown.years} whole years left</span>
          </div>
        </div>
      </div>

      <div className="hk-two">
        <section className="hk-card" aria-labelledby="hk-win-h">
          <h2 id="hk-win-h" className="hk-h2">The eight windows <span className="hk-count">{n.litCount} of 8 lit</span></h2>
          <p className="hk-quiet">Each window sits at the height of its milestone on the tower. A lit window has been reached.</p>
          <ol className="hk-windows">
            {n.windows.map((w) => (
              <li key={w.key} className={w.reached ? 'lit' : undefined} style={{ '--glass': w.glass }}>
                <span className="hk-pane" aria-hidden="true" />
                <strong>{w.label}</strong>
                <span>{w.reached ? `lit ${date(w.date)}` : 'unlit'}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="hk-card" aria-labelledby="hk-next-h">
          <h2 id="hk-next-h" className="hk-h2">Up next to set</h2>
          {m.upNext.length ? (
            <ul className="hk-plain">
              {m.upNext.map((g) => (
                <li key={g.id}>
                  <Stone g={g} />
                  <div className="hk-plain-main">
                    <p className="hk-stone-t">{g.title}</p>
                    <p className="hk-stone-meta">{g.progress}% dressed{g.due ? `, due ${date(g.due)}` : ', undated'}</p>
                  </div>
                  <button type="button" className="hk-btn" aria-label={`Open ${g.title} in the quarry`} onClick={() => go('quarry', g)}>Open</button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="hk-quiet">No open stones. Cut the next one in the quarry.</p>
          )}
          {n.behind && <p className="hk-warn">Scaffolding is up: the masons are behind the plan.</p>}
        </section>
      </div>
    </section>
  )
}
