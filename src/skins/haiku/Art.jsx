import { stoneStage } from './haiku.js'

// Inline SVG only. The cathedral is drawn in a fixed box: ground at G, the tower planned from TOP down to the ground.
// Built stone is solid; the planned but unbuilt tower is a dashed outline, so the gap to the target is visible.
const G = 380, TOP = 40, FULL = G - TOP
const TX = 130, TW = 60, CX = TX + TW / 2
const y = (ratio) => G - ratio * FULL

// A lancet window centred on height `cy`, pointed arch at the top.
const lancet = (cy) => `M${CX - 6} ${cy + 9}V${cy - 3}A6 6 0 0 1 ${CX + 6} ${cy - 3}V${cy + 9}Z`

const Gargoyle = ({ x, s = 1 }) => (
  <g className="hk-gargoyle" transform={`translate(${x} 246) scale(${s})`}>
    <path d="M-9 -2Q0 -7 9 -2L10 3L6 2L5 9Q0 12 -5 9L-6 2L-10 3Z" />
    <circle className="hk-eye" cx="-3" cy="0" r="0.9" />
    <circle className="hk-eye" cx="3" cy="0" r="0.9" />
  </g>
)

// The whole building. `windows` comes from windowsOf(); `grotesques` is the number of side quests.
export function Cathedral({ ratio, windows, behind, grotesques, complete }) {
  const built = y(ratio)
  const courses = []
  for (let k = 1; G - k * 17 > built; k++) courses.push(`M${TX} ${G - k * 17}H${TX + TW}`)
  const gx = Array.from({ length: grotesques }, (_, i) => 74 + ((i + 1) * 172) / (grotesques + 1))
  return (
    <svg className="hk-svg" viewBox="0 0 320 400" aria-hidden="true" focusable="false">
      <rect className="hk-sky" x="0" y="0" width="320" height="400" />
      <circle className="hk-sun" cx="262" cy="70" r="20" />
      <g className="hk-swallows">
        <path className="hk-bird b1" d="M-7 0Q-3.5 -4 0 0Q3.5 -4 7 0" />
        <path className="hk-bird b2" d="M-5 0Q-2.5 -3 0 0Q2.5 -3 5 0" />
        <path className="hk-bird b3" d="M-6 0Q-3 -3.5 0 0Q3 -3.5 6 0" />
      </g>
      <path className="hk-ground" d={`M0 ${G}H320V400H0Z`} />
      <path className="hk-nave" d="M58 252L160 204L262 252V380H58Z" />
      <path className="hk-buttress" d="M104 300Q92 268 112 236M216 300Q228 268 208 236" />
      <path className="hk-side" d="M60 380V176L76 150L92 176V380ZM228 380V176L244 150L260 176V380Z" />
      {gx.map((x, i) => <Gargoyle key={i} x={x} s={0.9} />)}
      <rect className="hk-plan" x={TX} y={TOP} width={TW} height={FULL} />
      <rect className="hk-built" x={TX} y={built} width={TW} height={G - built} />
      <path className="hk-course" d={courses.join('')} />
      {windows.map((w) => (
        <path
          key={w.key}
          className={w.reached ? 'hk-glass lit' : 'hk-glass'}
          style={w.reached ? { '--glass': w.glass } : undefined}
          d={lancet(y(w.height))}
        />
      ))}
      <path className={complete ? 'hk-spire done' : 'hk-spire'} d={`M${TX} ${TOP}L${CX} 6L${TX + TW} ${TOP}Z`} />
      {behind && (
        <g className="hk-scaffold">
          <path d={`M${TX - 6} ${TOP}V${G}M${TX + TW + 6} ${TOP}V${G}`} />
          {Array.from({ length: 10 }, (_, k) => <path key={k} d={`M${TX - 6} ${G - k * 34}H${TX + TW + 6}`} />)}
        </g>
      )}
    </svg>
  )
}

// A stone in a list: its fill rises with progress; a done goal is a gold keystone.
export function Stone({ g }) {
  const stage = stoneStage(g)
  const p = g.done ? 100 : g.progress
  const h = (18 * p) / 100
  return (
    <svg className={`hk-stone st-${stage}`} width="30" height="26" viewBox="0 0 30 26" aria-hidden="true" focusable="false">
      <path className="hk-stone-shape" d={stage === 'keystone' ? 'M2 7H28L22 24H8Z' : 'M3 5Q15 2 27 5L28 22Q15 25 2 22Z'} />
      <rect className="hk-stone-fill" x="5" y={23 - h} width="20" height={h} />
    </svg>
  )
}

// Years left as votive candles. Each candle is one whole year still to go.
export function Candles({ lit, more, years }) {
  return (
    <div className="hk-candles" aria-hidden="true">
      {Array.from({ length: lit }, (_, i) => <span key={i} className="hk-candle"><b /></span>)}
      {more > 0 && <span className="hk-candle-more">+{more}</span>}
      {lit === 0 && <span className="hk-candle-more">{years === 0 ? 'last year' : ''}</span>}
    </div>
  )
}

// A mason's mark in the footer. Decorative; a hidden easter egg is wired to its clicks by the caller.
export function MasonMark({ onTap }) {
  return (
    <span className="hk-mark" onClick={onTap} aria-hidden="true">
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M5 20V8l7-5 7 5v12M9 20v-6h6v6M3 20h18" /></svg>
    </span>
  )
}
