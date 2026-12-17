import { useState } from 'react'
import { short, money, date as fmtDate } from '../../mission.js'
import { LAYER_H, BASE_Y, X0, X1, LAYER_NAMES, layerFills, layerBox, layerPath, edgePoints, surfaceY, coreSlices, mineralOf, varveState } from './sonnet.js'

const P = {
  plus: 'M12 5v14M5 12h14',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  undo: 'M9 7L4 12l5 5M4 12h9a5 5 0 0 1 0 5h-2',
  trash: 'M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13',
  edit: 'M4 20l4-1 11-11-3-3L5 16zM14 7l3 3',
  close: 'M6 6l12 12M18 6L6 18',
}
export const Ic = ({ n, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false"><path d={P[n]} /></svg>
)

export const Btn = ({ icon, children, kind = '', ...rest }) => (
  <button type="button" className={`sn-btn ${kind}`} {...rest}>{icon && <Ic n={icon} size={15} />}{children}</button>
)

// Two-step delete so a stray tap never destroys data.
export function DangerBtn({ onConfirm, label = 'Delete', what }) {
  const [armed, setArmed] = useState(false)
  return armed ? (
    <span className="sn-confirm">
      <Btn kind="danger" icon="trash" onClick={() => { setArmed(false); onConfirm() }} aria-label={`Confirm delete ${what}`}>Sure?</Btn>
      <Btn onClick={() => setArmed(false)} aria-label="Cancel delete">No</Btn>
    </span>
  ) : <Btn icon="trash" onClick={() => setArmed(true)} aria-label={`${label} ${what}`}>{label}</Btn>
}

export const ErrorBar = ({ m }) => m.error ? (
  <div className="sn-error" role="alert"><span>Tremor on the survey line: {m.error}</span><Btn icon="close" onClick={m.clearError} aria-label="Dismiss error">Dismiss</Btn></div>
) : null

// A vertical core sample: ten slices, filled from the bottom, in the colour of the goal's mineral.
export function Core({ goal, mini }) {
  const n = coreSlices(goal), p = goal.done ? 100 : goal.progress || 0
  return (
    <span className={`sn-core c-${goal.category}${mini ? ' mini' : ''}`} role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-label={`${p}% cored`}>
      {Array.from({ length: 10 }, (_, i) => <i key={i} className={i < n ? 'on' : ''} style={{ '--i': i }} />)}
    </span>
  )
}

export const MineralTag = ({ cat }) => <span className={`sn-tag c-${cat}`}><i aria-hidden="true" />{mineralOf(cat).name}</span>

/* The hero: a cross-section of the earth. Each milestone is a stratum that fills as net worth deposits. */
export function Section({ m, amounts }) {
  const amount = m.latest?.amount > 0 ? m.latest.amount : 0
  const fills = layerFills(amount, amounts)
  const sy = surfaceY(amount, amounts)
  const sx = 470
  const desc = m.latest
    ? `Cross-section with eight strata, one per milestone. ${fills.filter((f) => f >= 1).length} are fully laid. Current net worth ${money(amount, false)}.`
    : 'Cross-section with eight empty strata, waiting for the first deposit.'
  return (
    <svg className="sn-section" viewBox="0 0 600 332" role="img" aria-label={desc}>
      <defs>
        <pattern id="sonnet-p0" width="10" height="10" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r="1" /><circle cx="7" cy="8" r="1" /></pattern>
        <pattern id="sonnet-p1" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><path d="M0 0V12" /></pattern>
        <pattern id="sonnet-p2" width="20" height="10" patternUnits="userSpaceOnUse"><path d="M0 5H20M10 0V5M0 5V10" /></pattern>
        <pattern id="sonnet-p3" width="16" height="8" patternUnits="userSpaceOnUse"><path d="M0 4q4-4 8 0t8 0" /></pattern>
        <clipPath id="sonnet-clip"><rect x={X0} y={BASE_Y - 8 * LAYER_H - 10} width={X1 - X0} height={8 * LAYER_H + 10} /></clipPath>
      </defs>
      <rect className="sn-sky" x="0" y="0" width="600" height="332" />
      <g className="sn-sun" aria-hidden="true"><circle cx="90" cy="46" r="20" /></g>
      {fills.map((f, i) => {
        const { top, bottom } = layerBox(i)
        return (
          <g key={i} className={`sn-layer l${i}${f >= 1 ? ' full' : ''}`} style={{ '--i': i }}>
            <path className="ghost" d={`M${X0} ${top}H${X1}V${bottom}H${X0}Z`} />
            {f > 0 && <g className="body" clipPath="url(#sonnet-clip)"><path className="fill" d={layerPath(i, f)} /><path className="tex" d={layerPath(i, f)} fill={`url(#sonnet-p${i % 4})`} /></g>}
            <text className="num" x={X0 + 8} y={bottom - 8}>{i + 1}</text>
          </g>
        )
      })}
      {amount > 0 && <path className="sn-surface" d={edgePoints(9, sy - 0.5).map(([x, y], k) => `${k ? 'L' : 'M'}${x} ${y}`).join('')} />}
      <g className="sn-flag" transform={`translate(${sx} ${sy - 2})`}>
        <path d="M0 0V-34" /><path className="cloth" d="M0 -34H22L16 -28L22 -22H0Z" />
        <circle cx="-10" cy="-6" r="3" /><path d="M-10 -3V6M-10 6l-3 6M-10 6l3 6" className="man" />
      </g>
      <text className="sn-here" x={sx - 6} y={Math.max(16, sy - 44)} textAnchor="end">{m.latest ? short(amount) : 'start here'}</text>
      <path className="sn-bore" d={`M${X0 - 14} ${BASE_Y - 8 * LAYER_H}V${BASE_Y}`} />
      {[0, 2, 4, 6, 8].map((k) => <path key={k} className="sn-tickmark" d={`M${X0 - 20} ${BASE_Y - k * LAYER_H}H${X0 - 8}`} />)}
    </svg>
  )
}

export function Strata({ m, amounts }) {
  return (
    <ol className="sn-strata">
      {[...m.milestones].map((ms, i) => ({ ms, i })).reverse().map(({ ms, i }) => (
        <li key={i} className={ms.reached ? 'laid' : 'open'}>
          <span className="n">{i + 1}</span>
          <span className="nm">{LAYER_NAMES[i]}</span>
          <b>{short(amounts[i])}</b>
          <em>{ms.reached ? `laid ${fmtDate(ms.date)}` : 'unsurveyed'}</em>
        </li>
      ))}
    </ol>
  )
}

export function Varves({ timeline }) {
  return (
    <div className="sn-varves" role="list" aria-label="Yearly deposition bands">
      {timeline.map((t) => (
        <span key={t.year} role="listitem" className={`v ${varveState(t)}${t.isNow ? ' now' : ''}`} title={`${t.year}${t.actual != null ? ` · ${money(t.actual)}` : ''}`}>
          <i aria-hidden="true" /><small>{t.year % 5 === 0 || t.isNow || timeline.length < 9 ? String(t.year).slice(-2) : ''}</small>
          <span className="sr">{t.year}: {varveState(t)}</span>
        </span>
      ))}
    </div>
  )
}
