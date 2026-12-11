import { useState } from 'react'
import { MISSION, paceAt, money } from './mission.js'
import { popXY } from './popover.js'
import './WealthChart.css'

const W = 760, H = 280, M = { l: 60, r: 110, t: 18, b: 30 }
const fmtDate = (d) => new Date(d).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })

// Log scale: compounding growth toward the target reads as a straight-ish line instead of a hockey stick.
export default function WealthChart({ snaps }) {
  const [hover, setHover] = useState(null)
  const pts = snaps.filter((s) => s.amount > 0)
  if (!pts.length)
    return <div className="empty">Log your first net-worth snapshot to draw the trajectory to {money(MISSION.target)}.</div>

  const start = pts[0]
  const t0 = +new Date(start.date), t1 = +new Date(MISSION.deadline)
  const x = (d) => M.l + ((+new Date(d) - t0) / (t1 - t0 || 1)) * (W - M.l - M.r)
  const lo = Math.floor(Math.log10(Math.min(...pts.map((p) => p.amount))))
  const hi = Math.ceil(Math.log10(Math.max(MISSION.target, ...pts.map((p) => p.amount))))
  const y = (v) => M.t + ((hi - Math.log10(v)) / (hi - lo || 1)) * (H - M.t - M.b)
  const ticks = Array.from({ length: hi - lo + 1 }, (_, i) => 10 ** (lo + i))
  const years = []
  for (let yr = new Date(t0).getFullYear() + 1; yr <= MISSION.year; yr += 1) if ((MISSION.year - yr) % 5 === 0) years.push(yr)

  const pace = Array.from({ length: 61 }, (_, i) => {
    const d = new Date(t0 + ((t1 - t0) * i) / 60)
    return `${x(d)},${y(paceAt(d, start))}`
  }).join(' ')
  const actual = pts.map((p) => `${x(p.date)},${y(p.amount)}`).join(' ')
  const last = pts.at(-1)

  const onMove = (e) => {
    const box = e.currentTarget.getBoundingClientRect()
    const px = ((e.clientX - box.left) / box.width) * W
    let best = pts[0]
    for (const p of pts) if (Math.abs(x(p.date) - px) < Math.abs(x(best.date) - px)) best = p
    setHover(best)
  }

  return (
    <figure className="chart wealth-chart">
      <div className="legend" aria-hidden="true">
        <span><i className="swatch actual" /> Net worth</span>
        <span><i className="swatch pace" /> Required pace</span>
      </div>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Net worth trajectory: latest ${money(last.amount)} on ${last.date}, target ${money(MISSION.target)} by ${MISSION.deadline}. Full data in the snapshot table.`}
        onPointerMove={onMove} onPointerDown={onMove} onPointerLeave={() => setHover(null)}>
        {ticks.map((t) => (
          <g key={t}>
            <line className="grid" x1={M.l} x2={W - M.r} y1={y(t)} y2={y(t)} />
            <text className="tick" x={M.l - 8} y={y(t) + 4} textAnchor="end">{money(t)}</text>
          </g>
        ))}
        {years.map((yr) => (
          <text key={yr} className="tick" x={x(`${yr}-12-31`)} y={H - 8} textAnchor="middle">{yr}</text>
        ))}
        <line className="goal" x1={M.l} x2={W - M.r} y1={y(MISSION.target)} y2={y(MISSION.target)} />
        <polyline className="pace" points={pace} />
        <text className="label" x={W - M.r + 8} y={y(MISSION.target) + 4}>Goal {money(MISSION.target)}</text>
        <polygon className="area" points={`${x(pts[0].date)},${H - M.b} ${actual} ${x(last.date)},${H - M.b}`} />
        <polyline className="actual" points={actual} />
        {pts.map((p) => <circle key={p.id} className="dot" cx={x(p.date)} cy={y(p.amount)} r={hover === p ? 6 : 4} />)}
        <text className="label strong" x={x(last.date) + 10} y={y(last.amount) - 10}>{money(last.amount)}</text>
        {hover && <line className="crosshair" x1={x(hover.date)} x2={x(hover.date)} y1={M.t} y2={H - M.b} />}
      </svg>
      {hover && (
        <div className="tooltip" style={{ left: `${(x(hover.date) / W) * 100}%`, top: `${(y(hover.amount) / H) * 100}%`, ...popXY(x(hover.date) / W, y(hover.amount) / H) }}>
          <b>{fmtDate(hover.date)}</b>
          <div>Net worth <span>{money(hover.amount, false)}</span></div>
          <div>Required pace <span>{money(paceAt(hover.date, start), false)}</span></div>
          {hover.note && <em>{hover.note}</em>}
        </div>
      )}
      <figcaption>Log scale · pace compounds steadily from your first snapshot to {money(MISSION.target)} by {MISSION.deadline.slice(0, 4)}</figcaption>
    </figure>
  )
}
