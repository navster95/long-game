import { useEffect, useRef, useState } from 'react'
import { MISSION, money, pct } from '../../mission.js'
import { today, short, daysSince, STALE_DAYS } from '../../derive.js'
import { popX } from '../../popover.js'
import WealthChart from '../../WealthChart.jsx'
import { REALMS, TRUNK_Y, markerY, realmIndex, ravens, threadLeft, runesFor, daysLate, fmtDate, PATHS } from './norse.js'
import Books from '../../Books.jsx'
import './norse.css'

const useReduced = () => {
  const [r, setR] = useState(() => matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const q = matchMedia('(prefers-reduced-motion: reduce)'), f = () => setR(q.matches)
    q.addEventListener('change', f)
    return () => q.removeEventListener('change', f)
  }, [])
  return r
}
const isOverdue = (g) => !g.done && g.due && g.due < today()

/* ---------- hand-drawn 24px icons ---------- */
const P = (d) => <path d={d} />
const ICONS = {
  tree: P('M12 21v-8M12 13c-3.500 0-6-2.200-6-5 2-3 5-3 6-1 1-2 4-2 6 1 0 2.800-2.500 5-6 5zM8.500 21h7M12 16l-3-2M12 17l3-2'),
  learn: P('M5 11h14v9H5zM7 11V6l5-3 5 3v5M9 15.500h6M12 6v3'),
  apply: P('M12 3l7.500 3v6c0 4.500-3.200 7.500-7.500 9-4.300-1.500-7.500-4.500-7.500-9V6zM12 3v18M5 11h14'),
  side: P('M2.500 15h19l-3.500 5H6zM12 3v12M12 4c4 1.800 6.500 6 6.500 10M12 6.500c-2.500 1.500-4 4-4 7M2.500 15c1-2 2-2.500 3.500-2.500'),
  thing: P('M3 20V9.500l2.500-3L8 9.500V20M10 20V5l2-2 2 2v15M16 20V10l2.500-3L21 10v10M2 20h20'),
  hoard: P('M3.500 19h17M5.500 19c0-4 2.500-6.500 6.500-6.500s6.500 2.500 6.500 6.500M9 12.500l-.8-3.500 3.800-2 3.800 2-.8 3.500M12 4v1.500'),
  check: P('M5 12.500l4.500 4.500L19 7'),
  plus: P('M12 5v14M5 12h14'),
  trash: P('M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13M10.500 11v5M13.500 11v5'),
  pencil: P('M4 20l1-4L16 5l3 3L8 19zM14 7l3 3'),
  close: P('M6 6l12 12M18 6L6 18'),
  broken: P('M10 14l-2 2a3 3 0 0 1-4-4l3-3M14 10l2-2a3 3 0 0 1 4 4l-3 3M9 5l1.500 3M15 19l-1.500-3M5 5l2 2M19 19l-2-2'),
  silent: P('M4 10v4h3l5 4V6L7 10zM16 9l5 6M21 9l-5 6'),
  nearly: P('M3 17l6-6 4 4 8-8M15 7h6v6'),
  told: P('M7 4h11a1 1 0 0 1 1 1v14H9a2 2 0 0 1-2-2zM7 4a2 2 0 0 0-2 2v2h2M11 9h6M11 13h6'),
  horn: P('M3 15c7 0 11-4 13.500-9.500 1 4 3 6 4.500 7-3.500 1-6.500 5-7.500 8.500-2.500-4-6.500-6-10.500-6zM7 15l1 5'),
  coin: <><circle cx="12" cy="12" r="8.500" /><path d="M9.500 9.500c.6-1.400 4.200-1.400 4.800.3s-4.800 1.600-4.800 3.600 4 2 4.900.6M12 6.500v1.400M12 16.100v1.400" /></>,
  seed: P('M12 21v-7M12 14c-4 0-6-3-6-6 4 0 6 2 6 6zM12 14c0-4 2.500-6 6-6 0 3.500-2 6-6 6'),
}
const Ic = ({ n, size = 18, className }) => (
  <svg className={className} width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.800" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{ICONS[n]}</svg>
)
const PATH_ICON = { learn: 'learn', apply: 'apply', side: 'side' }
const CatChip = ({ cat }) => (
  <span className={`chip c-${cat}`}><Ic n={PATH_ICON[cat]} size={14} />{PATHS[cat].name}<small>{PATHS[cat].plain}</small></span>
)

/* ---------- shared SVG defs: the interlace braid (two strands, alternating over/under) ---------- */
function Defs() {
  const A = 'M0 6C7 -2 7 -2 14 6S21 14 28 6', B = 'M0 6C7 14 7 14 14 6S21 -2 28 6'
  const gap = { stroke: 'var(--band)', strokeWidth: 5, fill: 'none' }, line = { stroke: 'var(--knot)', strokeWidth: 2.200, fill: 'none', strokeLinecap: 'round' }
  return (
    <svg className="defs" width="0" height="0" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id="nrs-over"><rect x="9" y="0" width="10" height="12" /></clipPath>
        <pattern id="nrs-braid" width="28" height="12" patternUnits="userSpaceOnUse">
          <path d={A} style={line} />
          <path d={B} style={gap} /><path d={B} style={line} />
          <g clipPath="url(#nrs-over)"><path d={A} style={gap} /><path d={A} style={line} /></g>
        </pattern>
        <pattern id="nrs-braid-v" width="28" height="12" patternUnits="userSpaceOnUse" patternTransform="translate(212 0) rotate(90)">
          <path d={A} style={{ ...line, stroke: 'var(--bark-hi)' }} /><path d={B} style={{ ...gap, stroke: 'var(--bark-edge)' }} /><path d={B} style={{ ...line, stroke: 'var(--bark-hi)' }} />
          <g clipPath="url(#nrs-over)"><path d={A} style={{ ...gap, stroke: 'var(--bark-edge)' }} /><path d={A} style={{ ...line, stroke: 'var(--bark-hi)' }} /></g>
        </pattern>
        <pattern id="nrs-braid-vl" width="28" height="12" patternUnits="userSpaceOnUse" patternTransform="translate(212 0) rotate(90)">
          <path d={A} style={{ ...line, stroke: 'var(--rune-lit)' }} /><path d={B} style={{ ...gap, stroke: 'var(--bark-edge)' }} /><path d={B} style={{ ...line, stroke: 'var(--rune-lit)' }} />
          <g clipPath="url(#nrs-over)"><path d={A} style={{ ...gap, stroke: 'var(--bark-edge)' }} /><path d={A} style={{ ...line, stroke: 'var(--rune-lit)' }} /></g>
        </pattern>
        <linearGradient id="nrs-bark" x1="0" x2="1"><stop offset="0" style={{ stopColor: 'var(--bark-1)' }} /><stop offset=".5" style={{ stopColor: 'var(--bark-2)' }} /><stop offset="1" style={{ stopColor: 'var(--bark-1)' }} /></linearGradient>
        <linearGradient id="nrs-sap" x1="0" y1="1" x2="0" y2="0"><stop offset="0" style={{ stopColor: 'var(--gold)', stopOpacity: 0.75 }} /><stop offset="1" style={{ stopColor: 'var(--aura)', stopOpacity: 0.55 }} /></linearGradient>
        <radialGradient id="nrs-leaf"><stop offset="0" style={{ stopColor: 'var(--leaf-2)' }} /><stop offset="1" style={{ stopColor: 'var(--leaf-1)' }} /></radialGradient>
        <radialGradient id="nrs-pool"><stop offset="0" style={{ stopColor: 'var(--well-hi)' }} /><stop offset="1" style={{ stopColor: 'var(--well)' }} /></radialGradient>
      </defs>
    </svg>
  )
}
const Knot = () => (
  <div className="knot" aria-hidden="true"><svg width="100%" height="12"><rect width="100%" height="12" fill="url(#nrs-braid)" /></svg></div>
)

/* ---------- backdrop: aurora fjord (dark) / snowy dawn with birch (light) ---------- */
const STARS = Array.from({ length: 46 }, (_, i) => [(i * 137.5) % 1000, ((i * 71.3) % 380) + 6, i % 7 === 0 ? 1.600 : 0.9])
function Sky() {
  return (
    <div className="sky" aria-hidden="true">
      <div className="aurora a1" /><div className="aurora a2" /><div className="aurora a3" />
      <svg className="stars" viewBox="0 0 1000 400" preserveAspectRatio="xMidYMin slice">{STARS.map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} />)}</svg>
      <svg className="ridges" viewBox="0 0 1440 260" preserveAspectRatio="xMidYMax slice">
        <path className="r1" d="M0 150L120 90 190 128 300 40 420 118 520 70 640 140 760 56 880 120 980 82 1100 150 1220 60 1330 110 1440 80V260H0z" />
        <path className="r2" d="M0 200L90 160 200 190 330 140 470 196 600 150 740 204 880 156 1010 198 1150 150 1290 200 1440 168V260H0z" />
        <path className="water" d="M0 240H1440V260H0z" />
      </svg>
      <svg className="birch bl" viewBox="0 0 120 700" preserveAspectRatio="xMinYMax meet">
        {[[24, 14, 0], [64, 9, 0.5], [98, 7, 1]].map(([x, w, o], i) => (
          <g key={i} opacity={0.55 + o * 0.2}>
            <path d={`M${x} 700 L${x + 1} 0`} strokeWidth={w} className="bt" />
            {Array.from({ length: 14 }, (_, k) => <path key={k} d={`M${x - w / 2 + 1} ${40 + k * 47 + (i * 13) % 20}h${w * 0.55}`} className="bm" />)}
            <path d={`M${x} 200 q18 -26 34 -34M${x} 330 q-18 -20 -30 -30M${x} 460 q16 -16 28 -22`} className="bb" />
          </g>
        ))}
      </svg>
      <svg className="birch br" viewBox="0 0 120 700" preserveAspectRatio="xMaxYMax meet">
        {[[34, 8, 0.2], [74, 13, 0.6]].map(([x, w, o], i) => (
          <g key={i} opacity={0.55 + o * 0.2}>
            <path d={`M${x} 700 L${x - 1} 0`} strokeWidth={w} className="bt" />
            {Array.from({ length: 14 }, (_, k) => <path key={k} d={`M${x - w / 2} ${70 + k * 44 + (i * 9) % 16}h${w * 0.6}`} className="bm" />)}
            <path d={`M${x} 260 q-18 -22 -32 -28M${x} 400 q16 -18 28 -26`} className="bb" />
          </g>
        ))}
      </svg>
    </div>
  )
}

/* ---------- the raven (my own silhouette) ---------- */
const Raven = ({ className }) => (
  <svg className={className} viewBox="0 0 52 34" aria-hidden="true">
    <path d="M6 31l9-4C14 17 22 11 30 12c3-5 9-5 12-2l9 2-9 2c0 4-5 8-13 10L16 28z" />
    <path className="wing" d="M17 19C21 9 29 4 37 1c-4 6-5 11-5 17z" />
    <circle className="eye" cx="40" cy="11" r="1.300" />
  </svg>
)

/* ---------- Yggdrasil ---------- */
const NODE = [[200, 738], [80, 640], [322, 562], [72, 482], [330, 402], [82, 326], [320, 252], [92, 178], [200, 72]]
const VW = 400, VH = 780
const ROOTS = [
  'M162 712C134 730 98 724 62 748C40 762 22 760 6 756', 'M174 722C160 746 134 752 104 770', 'M188 728C184 750 176 762 164 776',
  'M238 712C266 730 302 724 338 748C360 762 378 760 394 756', 'M226 722C240 746 266 752 296 770', 'M212 728C216 750 224 762 236 776',
]
const BOUGHS = [ // [trunkY, tipX, tipY] for realms 1..8
  ...NODE.slice(1).map(([x, y], i) => [TRUNK_Y[i + 1], x, y]),
]
const BARK_LINES = ['M190 700C192 560 188 300 192 130', 'M200 710C201 560 199 300 200 130', 'M210 700C208 560 212 300 208 130', 'M170 700C178 600 182 500 180 400', 'M230 700C222 600 218 500 220 400']
const TRUNK = 'M146 724C170 692 177 640 178 560C180 450 184 300 182 110L218 110C216 300 220 450 222 560C223 640 230 692 254 724Z'
const CANOPY = [[200, 122, 112, 50], [132, 112, 66, 42], [268, 112, 66, 42], [84, 150, 56, 32], [316, 150, 56, 32], [166, 80, 52, 30], [234, 80, 52, 30], [200, 100, 72, 40], [200, 150, 150, 26]]
// Foliage: a few hundred small leaves scattered over the canopy, seeded so the tree is the same on every render.
const FOLIAGE = (() => {
  let s = 41
  const rnd = () => ((s = (s * 1664525 + 1013904223) % 4294967296) / 4294967296)
  const out = []
  for (const [cx, cy, rx, ry] of CANOPY) {
    const n = Math.round((rx * ry) / 26)
    for (let i = 0; i < n; i++) {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd())
      out.push({ x: cx + Math.cos(a) * rx * r * 0.95, y: cy + Math.sin(a) * ry * r * 0.95, rot: Math.round(rnd() * 360), sc: 0.7 + rnd() * 0.8, k: Math.floor(rnd() * 4) })
    }
  }
  return out
})()
const LEAF = 'M0 0C6 -6 6 -15 0 -22C-6 -15 -6 -6 0 0Z'
const RING = [...'ᚠᚢᚦᚨᚱᚲᚷᚹᚺᚾᛁᛃᛇᛈᛉᛊᛏᛒᛖᛗᛚᛜᛞᛟ'].join(' ')
const TRUNK_RUNES = [['ᚠ', 700, 1], ['ᚢ', 640, 0], ['ᚦ', 590, 1], ['ᚨ', 535, 0], ['ᚱ', 480, 1], ['ᚲ', 425, 0], ['ᚷ', 370, 1], ['ᚹ', 315, 0], ['ᛉ', 260, 1], ['ᛏ', 205, 0], ['ᛒ', 160, 1]]

function Tree({ m }) {
  const { latest, milestones, first } = m
  const reduce = useReduced()
  const [tip, setTip] = useState(null) // index of the realm popover
  const [below, setBelow] = useState(false) // flip under the node when it sits near the top of the screen
  const show = (i, e) => { setBelow(e.currentTarget.getBoundingClientRect().top < 200); setTip(i) }
  const [clicks, setClicks] = useState(0)
  const [flying, setFlying] = useState(false)
  const [note, setNote] = useState('')
  const wrap = useRef(null)
  const amount = latest?.amount || 0
  const my = latest ? markerY(amount) : TRUNK_Y[0]
  const stands = REALMS[realmIndex(amount)]
  const reached = (i) => (i === 0 ? !!first : milestones[i - 1]?.reached)
  const realmDate = (i) => (i === 0 ? first?.date : milestones[i - 1]?.date)
  const realmDateText = (i) => (realmDate(i) ? fmtDate(realmDate(i)) : '')

  useEffect(() => {
    if (tip == null) return
    const off = () => setTip(null)
    const key = (e) => e.key === 'Escape' && off()
    const away = (e) => !e.target.closest?.('.realm') && off()
    addEventListener('scroll', off, true); addEventListener('keydown', key); addEventListener('pointerdown', away)
    return () => { removeEventListener('scroll', off, true); removeEventListener('keydown', key); removeEventListener('pointerdown', away) }
  }, [tip])
  useEffect(() => { if (!flying) return; const t = setTimeout(() => setFlying(false), 1100); return () => clearTimeout(t) }, [flying])

  const poke = () => {
    if (flying) return
    const n = clicks + 1
    if (n < 3) return setClicks(n)
    setClicks(0); setNote('Huginn takes wing and scouts the nine realms.'); if (!reduce) setFlying(true)
  }
  const pos = (x, y) => ({ left: `${(x / VW) * 100}%`, top: `${(y / VH) * 100}%` })
  const summary = latest
    ? `The world tree Yggdrasil. You stand in ${stands.name} with ${money(amount, false)} of ${money(MISSION.target)}. ${REALMS.map((r, i) => `${r.name}${i ? ` at ${short(r.amount)}` : ' at the roots'}: ${reached(i) ? `reached ${realmDateText(i)}` : 'not yet reached'}`).join('; ')}.`
    : `The world tree Yggdrasil. No seed planted yet. Nine realms climb from the roots at Helheim to Asgard at the crown, which is ${money(MISSION.target)}.`

  const ti = tip, tp = ti != null ? NODE[ti] : null
  return (
    <figure className="tree" ref={wrap} aria-label="Yggdrasil, the world tree">
      <figcaption className="sr">{summary}</figcaption>
      <svg viewBox={`0 0 ${VW} ${VH}`} aria-hidden="true" focusable="false">
        <defs><clipPath id="nrs-lit"><rect x="0" y={my} width={VW} height={VH - my} /></clipPath></defs>
        <ellipse className="halo" cx="200" cy="130" rx="190" ry="140" />
        {ROOTS.map((d, i) => <g key={i}><path d={d} className="root" strokeWidth={i % 3 === 0 ? 13 : i % 3 === 1 ? 9 : 6} /><path d={d} className="root-hi" strokeWidth="2" /></g>)}
        <ellipse className="pool" cx="200" cy="742" rx="62" ry="13" />
        <ellipse className="pool-ring" cx="200" cy="742" rx="62" ry="13" />
        <path className="trunk" d={TRUNK} />
        {BARK_LINES.map((d, i) => <path key={i} className="bark" d={d} />)}
        {BOUGHS.map(([ty, x, y], i) => {
          const d = `M200 ${ty + 8}C${200 + (x - 200) * 0.35} ${ty + 12} ${200 + (x - 200) * 0.6} ${y + 20} ${x} ${y + 4}`
          return <g key={i}><path d={d} className="bough" strokeWidth={13 - i} /><path d={d} className={`bough-lit ${reached(i + 1) ? 'on' : ''}`} strokeWidth={4} /></g>
        })}
        <g className="ring"><path id="nrs-ringpath" d="M200 -40a170 170 0 1 1 -.01 0" fill="none" /><circle cx="200" cy="130" r="176" className="ring-line" /><circle cx="200" cy="130" r="150" className="ring-line" /><text><textPath href="#nrs-ringpath" startOffset="0">{RING + ' ' + RING}</textPath></text></g>
        <g className="leaves">{CANOPY.map(([cx, cy, rx, ry], i) => <ellipse key={i} cx={cx} cy={cy} rx={rx} ry={ry} />)}</g>
        <g className="foliage">{FOLIAGE.map((f, i) => <path key={i} d={LEAF} className={`lf${f.k}`} transform={`translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) rotate(${f.rot}) scale(${f.sc.toFixed(2)})`} />)}</g>
        {NODE.slice(1, 8).map(([x, y], i) => <g key={i} className="tuft"><ellipse cx={x + (x < 200 ? -18 : 18)} cy={y - 6} rx="30" ry="15" /><ellipse cx={x + (x < 200 ? 6 : -6)} cy={y - 14} rx="24" ry="12" /></g>)}
        <g transform="translate(0 -16)"><path className={`hall ${reached(8) ? 'on' : ''}`} d="M160 52L200 14 240 52H226V58H174V52zM186 52V40h28v12M200 14v-9M195 7l5-6 5 6" />
        <g className="shields">{Array.from({ length: 11 }, (_, i) => <circle key={i} cx={170 + i * 6} cy="62" r="2.800" />)}</g></g>
        <rect className="braid" x="188" y="120" width="24" height="596" fill="url(#nrs-braid-v)" />
        <g className="trunk-runes">{TRUNK_RUNES.map(([r, y, s]) => <text key={y} x={s ? 160 : 240} y={y} textAnchor="middle">{r}</text>)}</g>
        <g clipPath="url(#nrs-lit)"><path className="trunk-lit" d={TRUNK} /><rect className="braid" x="188" y="120" width="24" height="596" fill="url(#nrs-braid-vl)" /><g className="trunk-runes lit">{TRUNK_RUNES.map(([r, y, s]) => <text key={y} x={s ? 160 : 240} y={y} textAnchor="middle">{r}</text>)}</g></g>
      </svg>

      {NODE.map(([x, y], i) => {
        const r = REALMS[i], ok = reached(i)
        return (
          <button key={r.key} type="button" className={`realm ${ok ? 'reached' : 'dim'} ${ti === i ? 'open' : ''}`} style={pos(x, y)}
            aria-label={`${r.name}, ${i ? short(r.amount) : 'the roots'}: ${ok ? `reached ${realmDateText(i)}` : 'not yet reached'}`}
            aria-expanded={ti === i}
            onPointerEnter={(e) => e.pointerType === 'mouse' && show(i, e)} onPointerLeave={(e) => e.pointerType === 'mouse' && setTip((t) => (t === i ? null : t))}
            onFocus={(e) => show(i, e)} onBlur={() => setTip((t) => (t === i ? null : t))}
            onClick={(e) => show(i, e)}>
            <span className="disc" aria-hidden="true">{r.rune}</span>
            <span className="rl" aria-hidden="true">{r.name}<b>{i ? short(r.amount) : 'roots'}</b></span>
          </button>
        )
      })}
      {tp && (
        <div className="realm-pop" role="status" style={{ ...pos(tp[0], tp[1]), transform: `${popX(tp[0] / VW).transform} translateY(${below ? '60px' : 'calc(-100% - 30px)'})` }}>
          <span className="pr" aria-hidden="true">{REALMS[ti].rune}</span>
          <b>{REALMS[ti].name}</b><i>{REALMS[ti].epithet}</i>
          {reached(ti) ? <p>{ti ? `${short(REALMS[ti].amount)} reached` : 'Seed planted'} on {fmtDate(realmDate(ti))}.</p>
            : <p>{amount ? `${short(Math.max(0, REALMS[ti].amount - amount))} more to open this gate.` : 'Plant your seed to begin the climb.'}</p>}
        </div>
      )}
      <div className={`marker ${latest ? '' : 'seed'}`} style={pos(200, my)} aria-hidden="true"><i className="orb" /><span>{latest ? 'YOU' : 'SEED'}</span></div>
      <button type="button" className="raven-perch" style={pos(272, 176)} onClick={poke} aria-label="Huginn the raven. Click three times to send him flying.">
        {!flying && <Raven />}
      </button>
      {flying && <div className="nrs-fx nrs-raven" aria-hidden="true"><Raven /></div>}
      <div className="sr" role="status">{note}</div>
    </figure>
  )
}

/* ---------- Norns: distaff, thread and spindle ---------- */
function Spindle({ left }) {
  const sc = 0.55 + 0.45 * left, w = 6 + 15 * (1 - left), h = 12 + 30 * (1 - left)
  return (
    <svg className="spindle" viewBox="0 0 120 150" aria-hidden="true" focusable="false">
      <path className="dist" d="M30 40V146" />
      <g transform={`translate(30 34) scale(${sc.toFixed(2)}) translate(-30 -34)`}>
        <path className="wool" d="M30 6C48 14 50 46 30 62C10 46 12 14 30 6z" />
        <path className="wool-l" d="M30 10C38 22 38 44 30 58M24 16C20 28 22 44 28 56M36 16C42 28 40 42 33 56" />
      </g>
      <path className="th" d={`M30 ${34 + 28 * sc}C34 96 86 72 92 ${118 - h}`} />
      <path className="shaft" d="M92 64V140" />
      <path className="wound" d={`M${92 - w} 118L92 ${118 - h}L${92 + w} 118z`} />
      <path className="wind" d={`M${92 - w * 0.7} 111H${92 + w * 0.7}M${92 - w * 0.4} 104H${92 + w * 0.4}M${92 - w * 0.85} 116H${92 + w * 0.85}`} />
      <ellipse className="whorl" cx="92" cy="121" rx="17" ry="5.500" />
      <path className="tip" d="M92 140l-3 8h6z" />
      <text className="rn" x="14" y="110" textAnchor="middle">ᚢ</text><text className="rn" x="46" y="136" textAnchor="middle">ᚹ</text><text className="rn" x="14" y="136" textAnchor="middle">ᛊ</text>
    </svg>
  )
}

/* ---------- Dashboard ---------- */
function Seed({ m }) {
  const [v, setV] = useState('')
  const [busy, setBusy] = useState(false)
  const submit = async (e) => {
    e.preventDefault()
    if (busy || v === '' || !(+v >= 0)) return
    setBusy(true); await m.snap.add({ date: today(), amount: +v }); setBusy(false)
  }
  return (
    <section className="slab seed" aria-labelledby="seed-h">
      <Knot />
      <div className="slab-in">
        <span className="rune-big" aria-hidden="true">ᚠ</span>
        <h2 id="seed-h">Plant your seed</h2>
        <p>Enter your starting net worth. The tree grows from the roots, and so do you.</p>
        <form onSubmit={submit} className="inline-form">
          <label>Net worth today<span className="money-in"><b aria-hidden="true">{MISSION.symbol}</b><input type="number" inputMode="decimal" min="0" step="any" required value={v} onChange={(e) => setV(e.target.value)} placeholder="0" /></span></label>
          <button type="submit" className="btn primary" disabled={busy}><Ic n="seed" />Plant the seed</button>
        </form>
      </div>
    </section>
  )
}

function Dashboard({ m, go }) {
  const { latest, first, progress, pace, requiredGrowth, countdown, categories, upNext } = m
  const amt = latest?.amount || 0
  const idx = realmIndex(amt), next = REALMS[idx + 1]
  const rv = ravens(pace)
  const left = threadLeft(countdown.days, first)
  return (
    <div className="dash">
      <Tree m={m} />
      <div className="dash-col">
        {!latest ? <Seed m={m} /> : (
          <section className="slab hoard-card" aria-labelledby="h-now">
            <Knot />
            <div className="slab-in">
              <h2 id="h-now" className="eyebrow">Your hoard</h2>
              <p className="big" aria-label={`${money(amt, false)} of ${money(MISSION.target)}`}>{money(amt, false)}<small> of {money(MISSION.target)}</small></p>
              <div className="rune-bar" role="progressbar" aria-label="Progress to Asgard" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress * 100)} aria-valuetext={`${pct(progress)} of ${money(MISSION.target)}`}>
                <i style={{ width: `${Math.max(1.500, progress * 100)}%` }} />
              </div>
              <p className="muted">{pct(progress)} of the way by coin. The tree climbs on a log scale, so every realm is a tenfold-ish step.</p>
              <p className="where"><span aria-hidden="true" className="r">{REALMS[idx].rune}</span>You stand in <b>{REALMS[idx].name}</b>, {REALMS[idx].epithet}. {next ? <>Next gate: <b>{next.name}</b> at {short(next.amount)}, {short(Math.max(0, next.amount - amt))} to go.</> : 'The golden hall is yours.'}</p>
              <p className="muted">Logged {fmtDate(latest.date)}{latest.note ? ` · ${latest.note}` : ''}</p>
            </div>
          </section>
        )}
        <div className="pair">
          <section className={`slab ravens lv-${rv.level}`} aria-labelledby="h-rav">
            <Knot />
            <div className="slab-in">
              <h2 id="h-rav" className="eyebrow">The ravens report</h2>
              <p className="verdict"><span className="glyph" aria-hidden="true">{rv.glyph}</span>{rv.word}</p>
              <p>{rv.line}</p>
              {pace.diff != null && <p className="muted">{short(Math.abs(pace.diff))} {pace.diff >= 0 ? 'ahead of' : 'behind'} the path ({short(pace.expected)} expected).</p>}
              <p className="req"><span className="muted">Growth the Norns require</span><b>{requiredGrowth != null ? `${pct(requiredGrowth)} / year` : 'Awaiting your seed'}</b></p>
            </div>
          </section>
          <section className="slab norns" aria-labelledby="h-nor">
            <Knot />
            <div className="slab-in">
              <h2 id="h-nor" className="eyebrow">The Norns</h2>
              <div className="norn-row">
                <Spindle left={left} />
                <p className="weave">The Norns have woven <b>{countdown.days.toLocaleString()}</b> days until {MISSION.deadline.slice(0, 4)}.<span className="muted">{countdown.years} years, {countdown.restDays} days of thread remain on the distaff.</span></p>
              </div>
            </div>
          </section>
        </div>
        <section className="paths" aria-label="The three paths">
          {Object.entries(PATHS).map(([k, p]) => {
            const c = categories[k]
            return (
              <button key={k} type="button" className={`slab path-tile c-${k}`} onClick={() => go(k)}>
                <span className="pt-head"><Ic n={PATH_ICON[k]} size={22} /><span><b>{p.name}</b><small>{p.plain}</small></span></span>
                <span className="pt-count">{c.done} of {c.total} sung</span>
                <span className="mini-bar" role="progressbar" aria-label={`${p.name} average progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.avgProgress}><i style={{ width: `${c.avgProgress}%` }} /></span>
                <span className="pt-pct">{c.avgProgress}%</span>
              </button>
            )
          })}
        </section>
        <section className="slab" aria-labelledby="h-up">
          <Knot />
          <div className="slab-in">
            <h2 id="h-up" className="eyebrow">Next deeds</h2>
            {upNext.length === 0 ? <p className="muted">No open sagas. Carve a new one on any path.</p> : (
              <ul className="linklist">
                {upNext.map((g) => (
                  <li key={g.id}><button type="button" className="linkrow" onClick={() => go(g.category, g.id)}>
                    <CatChip cat={g.category} /><span className="lt">{g.title}</span>
                    {isOverdue(g) ? <span className="oath"><Ic n="broken" size={13} />OATH BROKEN</span> : g.due ? <span className="muted">due {fmtDate(g.due)}</span> : <span className="muted">{g.progress}%</span>}
                  </button></li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}

/* ---------- Goals ---------- */
function Stone({ g }) {
  const p = g.done ? 100 : g.progress
  const runes = runesFor(g.id)
  return (
    <div className="stone" role="progressbar" aria-label={`${g.title} progress`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={p} aria-valuetext={`${p}% carved${g.done ? ', deed sung' : ''}`}>
      <div className="stone-face" aria-hidden="true">
        <div className="rl-dim">{runes.map((r, i) => <span key={i}>{r}</span>)}</div>
        <div className="rl-lit" style={{ clipPath: `inset(${100 - p}% 0 0 0)` }}>{runes.map((r, i) => <span key={i}>{r}</span>)}</div>
      </div>
      <span className="stone-pct" aria-hidden="true">{p}%</span>
    </div>
  )
}

function Editor({ g, m, onClose, onMove }) {
  const [title, setTitle] = useState(g.title)
  const [notes, setNotes] = useState(g.notes || '')
  const [prog, setProg] = useState(g.progress)
  const box = useRef(null)
  useEffect(() => setTitle(g.title), [g.title])
  useEffect(() => setNotes(g.notes || ''), [g.notes])
  useEffect(() => setProg(g.progress), [g.progress])
  useEffect(() => { box.current?.scrollIntoView?.({ block: 'nearest' }) }, [])
  useEffect(() => { const k = (e) => e.key === 'Escape' && onClose(true); addEventListener('keydown', k); return () => removeEventListener('keydown', k) }, [onClose])
  const saveTitle = () => { const t = title.trim(); if (!t) return setTitle(g.title); if (t !== g.title) m.goal.patch(g.id, { title: t }) }
  const saveProg = (e) => { const v = +e.currentTarget.value; if (v !== g.progress) m.goal.patch(g.id, { progress: v }) }
  const del = async () => { if (confirm(`Delete "${g.title}"? This cannot be undone.`)) { await m.goal.remove(g.id); onClose(false) } }
  return (
    <div className="editor" role="group" aria-label={`Edit saga: ${g.title}`} ref={box}>
      <label className="f-title">Saga title
        <input value={title} autoFocus onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} />
      </label>
      <fieldset className="f-cat"><legend>Path</legend>
        <div className="seg">
          {Object.entries(PATHS).map(([k, p]) => (
            <label key={k} className={`c-${k}`}><input type="radio" name={`cat-${g.id}`} checked={g.category === k} onChange={async () => { if (await m.goal.patch(g.id, { category: k })) onMove(k) }} /><Ic n={PATH_ICON[k]} size={15} />{p.name}<small>{p.plain}</small></label>
          ))}
        </div>
      </fieldset>
      <label className="f-prog">Progress carved: <output>{prog}%</output>
        <input type="range" min="0" max="100" step="1" value={prog} onChange={(e) => setProg(+e.target.value)} onPointerUp={saveProg} onKeyUp={saveProg} onBlur={saveProg} />
      </label>
      <label className="f-due">Due date
        <input type="date" value={g.due || ''} onChange={(e) => m.goal.patch(g.id, { due: e.target.value || null })} />
      </label>
      <label className="f-notes">Notes
        <textarea rows="3" value={notes} onChange={(e) => setNotes(e.target.value)} onBlur={() => notes !== (g.notes || '') && m.goal.patch(g.id, { notes })} />
      </label>
      <div className="f-actions">
        <button type="button" className="btn danger" onClick={del}><Ic n="trash" />Delete saga</button>
        <button type="button" className="btn" onClick={() => onClose(true)}><Ic n="close" />Close</button>
      </div>
    </div>
  )
}

function Saga({ g, m, open, setOpen, onClose, onMove, sing, fx, showCat }) {
  const broken = isOverdue(g)
  return (
    <li className={`saga c-${g.category} ${g.done ? 'is-done' : ''} ${broken ? 'is-broken' : ''} ${open ? 'is-open' : ''}`}>
      <div className="saga-row">
        <Stone g={g} />
        <div className="saga-main">
          <button type="button" id={`saga-t-${g.id}`} className="saga-title" aria-expanded={open} onClick={() => setOpen(open ? null : g.id)}>
            {g.title}<Ic n="pencil" size={14} className="pen" />
          </button>
          <div className="saga-meta">
            {showCat && <CatChip cat={g.category} />}
            {g.done ? <span className="tag sung"><Ic n="check" size={13} />Deed sung</span> : broken ? <span className="oath"><Ic n="broken" size={13} />OATH BROKEN<small>{daysLate(g.due)}d late</small></span> : null}
            {g.due && !broken && <span className="muted">due {fmtDate(g.due)}</span>}
            {broken && <span className="muted">was due {fmtDate(g.due)}</span>}
            {g.notes && !open && <span className="muted note">{g.notes}</span>}
          </div>
        </div>
        <button type="button" className={`tick ${g.done ? 'on' : ''}`} aria-pressed={!!g.done} aria-label={g.done ? `Reopen saga: ${g.title}` : `Sing the deed: ${g.title}`} onClick={() => sing(g)}>
          <Ic n={g.done ? 'check' : 'horn'} size={18} /><span className="tl">{g.done ? 'Sung' : 'Sing'}</span>
        </button>
      </div>
      {fx && <div className="nrs-fx fx" aria-hidden="true"><i className="nrs-flare" /><b className="nrs-sung"><Ic n="horn" size={18} />DEED SUNG</b></div>}
      {open && <Editor g={g} m={m} onClose={onClose} onMove={onMove} />}
    </li>
  )
}

const PathArt = ({ k }) => (
  <svg className="path-art" viewBox="0 0 240 110" aria-hidden="true" focusable="false">
    {k === 'learn' && <g>
      <ellipse className="a-water" cx="120" cy="86" rx="62" ry="12" />
      <path className="a-stone" d="M62 66v24c0 8 26 14 58 14s58-6 58-14V66z" /><ellipse className="a-rim" cx="120" cy="66" rx="58" ry="12" /><ellipse className="a-water" cx="120" cy="66" rx="46" ry="8" />
      <path className="a-wood" d="M72 66V22M168 66V22M66 24h108M120 24v22" /><rect className="a-stone" x="113" y="46" width="14" height="12" rx="2" />
      <path className="a-line" d="M80 90h22M126 98h30M92 80h10M140 86h14" />
      <text className="a-rune" x="120" y="16" textAnchor="middle">ᛗ ᛁ ᛗ</text>
    </g>}
    {k === 'apply' && <g>
      {[0, 1, 2, 3, 4].map((i) => <g key={i}><path className="a-wood" d={`M${42 + i * 38} 8v52`} /><path className="a-iron" d={`M${42 + i * 38} 4l-4 10h8z`} /></g>)}
      {[0, 1, 2, 3, 4].map((i) => <g key={i}><circle className={`a-shield s${i % 3}`} cx={50 + i * 35} cy="70" r="30" /><circle className="a-rim2" cx={50 + i * 35} cy="70" r="30" /><circle className="a-boss" cx={50 + i * 35} cy="70" r="6" /><path className="a-line" d={`M${50 + i * 35} 42v56M${22 + i * 35} 70h56`} /></g>)}
    </g>}
    {k === 'side' && <g>
      <path className="a-sail" d="M118 14l44 14-4 40-40 4z" /><path className="a-line" d="M126 20l-2 48M138 24l-2 44M150 27l-2 40" />
      <path className="a-wood" d="M118 10v74" />
      <path className="a-hull" d="M30 70c20 4 40 14 90 14s70-10 90-14c-4 18-20 26-48 28H92C64 96 40 90 30 70zM30 70c-8-10-10-22-2-30 4 6 3 12 6 18M30 40c-6-4-4-10 2-10" />
      <path className="a-line" d="M60 80l6 12M92 83l-4 12M130 84l4 12M170 80l-2 12" />
      <path className="a-wave" d="M6 100q12-8 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 24 0 18 0" />
      <path className="a-wave" d="M14 108q12-7 24 0t24 0 24 0 24 0 24 0 24 0 24 0 24 0 18 0" />
    </g>}
  </svg>
)

function Paths({ cat, m, openId, setOpenId, onMove, sing, sungId, reduce }) {
  const [filter, setFilter] = useState('active')
  const [title, setTitle] = useState('')
  const [due, setDue] = useState('')
  const p = PATHS[cat], c = m.categories[cat]
  const list = m.goals.filter((g) => g.category === cat)
  const shown = list.filter((g) => (filter === 'active' ? !g.done || g.id === sungId : !!g.done))
  const add = async (e) => {
    e.preventDefault()
    const t = title.trim(); if (!t) return
    const r = await m.goal.add({ title: t, category: cat, ...(due ? { due } : {}) })
    if (r) { setTitle(''); setDue('') }
  }
  const closeEditor = (refocus) => { const id = openId; setOpenId(null); if (refocus) setTimeout(() => document.getElementById(`saga-t-${id}`)?.focus(), 0) }
  return (
    <div className={`paths-view c-${cat}`}>
      <header className="path-head slab">
        <Knot />
        <div className="slab-in ph">
          <div>
            <p className="eyebrow">{p.place}</p>
            <h2>{p.name}<small>{p.plain}</small></h2>
            <p className="muted">{p.blurb}</p>
            <p className="ph-stats"><b>{c.open}</b> open · <b>{c.done}</b> sung · <b>{c.avgProgress}%</b> carved on average</p>
          </div>
          <PathArt k={cat} />
        </div>
      </header>
      <section className="slab" aria-label={`${p.name} sagas`}>
        <div className="slab-in">
          <div className="toolbar">
            <div className="seg" role="radiogroup" aria-label="Show sagas">
              {[['active', 'Active'], ['done', 'Done']].map(([v, l]) => (
                <label key={v}><input type="radio" name="filter" checked={filter === v} onChange={() => setFilter(v)} />{l}<small>{v === 'active' ? c.open : c.done}</small></label>
              ))}
            </div>
          </div>
          <form className="add" onSubmit={add}>
            <label className="grow"><span>New saga</span><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder={`A deed for the ${p.name.toLowerCase()} path…`} /></label>
            <label><span>Due date <small>(optional)</small></span><input type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
            <button type="submit" className="btn primary"><Ic n="plus" />Carve saga</button>
          </form>
          {shown.length === 0 ? (
            <p className="empty"><span aria-hidden="true">ᚠ</span>{filter === 'active' ? (list.length ? 'Every saga on this path is sung. Carve another.' : 'No sagas on this path yet. Carve the first.') : 'No deeds have been sung on this path yet.'}</p>
          ) : (
            <ul className="sagas">
              {shown.map((g) => (
                <Saga key={g.id} g={g} m={m} open={openId === g.id} setOpen={setOpenId} onClose={closeEditor} onMove={onMove} sing={sing} fx={!reduce && sungId === g.id} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </div>
  )
}

/* ---------- The Thing (review) ---------- */
function Thing({ m, go, sing }) {
  const { overdue, stalled, almost, recent } = m
  const groups = [
    { k: 'broken', icon: 'broken', title: 'Broken oaths', hint: 'Deeds past their due date.', list: overdue, tick: true, detail: (g) => `${daysLate(g.due)} days past the oath` },
    { k: 'silent', icon: 'silent', title: 'Fallen silent', hint: `Untouched for ${STALE_DAYS}+ days.`, list: stalled, tick: true, detail: (g) => `silent ${Math.floor(daysSince(g.updated_at))} days` },
    { k: 'nearly', icon: 'nearly', title: 'Nearly sung', hint: 'Carved 75% or more.', list: almost, tick: true, detail: (g) => `${g.progress}% carved` },
    { k: 'told', icon: 'told', title: 'Sagas told', hint: 'Deeds sung in the last 30 days.', list: recent, tick: false, detail: (g) => `sung ${g.done_at ? fmtDate(g.done_at) : 'recently'}` },
  ]
  return (
    <div className="thing">
      <header className="slab path-head">
        <Knot />
        <div className="slab-in">
          <p className="eyebrow">The assembly of the realms</p>
          <h2>The Thing<small>Review</small></h2>
          <p className="muted">The assembly weighs your deeds: what was promised, what went quiet, what is nearly done, and what the skalds already sing.</p>
        </div>
      </header>
      <div className="thing-grid">
        {groups.map((gr) => (
          <section key={gr.k} className={`slab th-${gr.k}`} aria-labelledby={`th-${gr.k}`}>
            <Knot />
            <div className="slab-in">
              <h3 id={`th-${gr.k}`}><Ic n={gr.icon} size={20} />{gr.title}<span className="count" aria-label={`${gr.list.length} deeds`}>{gr.list.length}</span></h3>
              <p className="muted">{gr.hint}</p>
              {gr.list.length === 0 ? <p className="empty small"><span aria-hidden="true">ᛟ</span>{gr.k === 'told' ? 'No deeds sung yet this moon. Go sing one.' : 'Nothing here. The hall is quiet.'}</p> : (
                <ul className="thing-list">
                  {gr.list.map((g) => (
                    <li key={g.id} className={`c-${g.category}`}>
                      <button type="button" className="thing-open" onClick={() => go(g.category, g.id)}>
                        <CatChip cat={g.category} /><span className="lt">{g.title}</span><span className="muted">{gr.detail(g)}</span>
                      </button>
                      {gr.tick && <button type="button" className="tick sm" aria-label={`Sing the deed: ${g.title}`} onClick={() => sing(g)}><Ic n="horn" size={16} /><span className="tl">Sing</span></button>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}

/* ---------- The Hoard (wealth) ---------- */
function Hoard({ m }) {
  const [date, setDate] = useState(today())
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    if (!date || amount === '' || !(+amount >= 0)) return
    const r = await m.snap.add({ date, amount: +amount, ...(note.trim() ? { note: note.trim() } : {}) })
    if (r) { setAmount(''); setNote('') }
  }
  const rows = [...m.snaps].reverse()
  const del = (s) => { if (confirm(`Remove the ${fmtDate(s.date)} entry from the hoard?`)) m.snap.remove(s.id) }
  return (
    <div className="hoard">
      <header className="slab path-head">
        <Knot />
        <div className="slab-in">
          <p className="eyebrow">Beneath the roots</p>
          <h2>The Hoard<small>Wealth</small></h2>
          <p className="muted">Every snapshot is a coin in the pile. The chart shows the climb on a log scale against the path the Norns require.</p>
        </div>
      </header>
      <section className="slab" aria-labelledby="h-log">
        <Knot />
        <div className="slab-in">
          <h3 id="h-log" className="eyebrow">Add to the hoard</h3>
          <form className="add" onSubmit={submit}>
            <label>Snapshot date<input type="date" required value={date} onChange={(e) => setDate(e.target.value)} /></label>
            <label>Net worth ($)<input type="number" inputMode="decimal" min="0" step="any" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0" /></label>
            <label className="grow"><span>Note <small>(optional)</small></span><input value={note} onChange={(e) => setNote(e.target.value)} placeholder="a bonus, a windfall, a bad month…" /></label>
            <button type="submit" className="btn primary"><Ic n="coin" />Add to hoard</button>
          </form>
        </div>
      </section>
      <section className="slab chart-card" aria-labelledby="h-ch">
        <Knot />
        <div className="slab-in">
          <h3 id="h-ch" className="eyebrow">The climb</h3>
          <WealthChart snaps={m.snaps} />
        </div>
      </section>
      <section className="slab" aria-labelledby="h-led">
        <Knot />
        <div className="slab-in">
          <h3 id="h-led" className="eyebrow">Ledger of the hoard</h3>
          {rows.length === 0 ? <p className="empty small"><span aria-hidden="true">ᚠ</span>The hoard is empty. Add your first snapshot above.</p> : (
            <div className="tbl-wrap">
              <table className="ledger">
                <thead><tr><th scope="col">Date</th><th scope="col" className="num">Net worth</th><th scope="col">Realm</th><th scope="col">Note</th><th scope="col"><span className="sr">Remove</span></th></tr></thead>
                <tbody>
                  {rows.map((s) => (
                    <tr key={s.id}>
                      <td>{fmtDate(s.date)}</td>
                      <td className="num">{money(s.amount, false)}</td>
                      <td><span className="rn" aria-hidden="true">{REALMS[realmIndex(s.amount)].rune}</span> {REALMS[realmIndex(s.amount)].name}</td>
                      <td className="muted">{s.note || ''}</td>
                      <td className="act"><button type="button" className="btn icon danger" aria-label={`Delete snapshot ${fmtDate(s.date)}`} onClick={() => del(s)}><Ic n="trash" size={16} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  )
}

/* ---------- App shell ---------- */
const NAV = [['tree', 'The Tree', 'Mission', 'tree'], ['learn', 'Wisdom', 'Learn', 'learn'], ['apply', 'Battle', 'Apply', 'apply'], ['side', 'Voyage', 'Side Quests', 'side'], ['thing', 'The Thing', 'Review', 'thing'], ['hoard', 'The Hoard', 'Wealth', 'hoard'], ['books', 'Sagas', 'Books', 'told']]
const BOOK_LABELS = { eyebrow: 'Runestones · sagas to read', title: 'The Runestones', sub: 'Sagas to read, in the order the Norns have laid them, and the path each one will strengthen.', add: 'Carve a saga', queue: 'Saga order', next: 'Read next', finished: 'Sagas told', empty: 'No stones are carved yet. Carve the first saga above.', emptyFilter: 'No sagas on this path.', noneFinished: 'No sagas told yet.' }

export default function Norse({ m }) {
  const [view, setView] = useState('tree')
  const [openId, setOpenId] = useState(null)
  const [sungId, setSungId] = useState(null)
  const [say, setSay] = useState('')
  const reduce = useReduced()
  const timer = useRef(0)
  useEffect(() => () => clearTimeout(timer.current), [])
  const go = (v, id = null) => { setView(v); setOpenId(id); if (!id) scrollTo(0, 0) }
  const sing = async (g) => {
    const r = await m.goal.toggle(g)
    if (!r) return
    if (r.done) {
      setSay(`Deed sung: ${g.title}`)
      if (!reduce) { setSungId(g.id); clearTimeout(timer.current); timer.current = setTimeout(() => setSungId(null), 950) }
    } else setSay(`Saga reopened: ${g.title}`)
  }
  if (!m.loaded) return <div className="skin-norse"><Defs /><Sky /><p className="loading"><span aria-hidden="true">ᛉ</span> The Norns are weaving…</p></div>
  const nOver = m.overdue.length
  return (
    <div className="skin-norse">
      <Defs /><Sky />
      <header className="top">
        <div className="brand"><span className="b-rune" aria-hidden="true">ᛉ</span><div><h1>Yggdrasil</h1><p>{MISSION.name} · climb to {money(MISSION.target)}</p></div></div>
        <nav aria-label="Paths">
          {NAV.map(([k, name, plain, icon]) => (
            <button key={k} type="button" className={`nav ${view === k ? 'on' : ''}`} aria-current={view === k ? 'page' : undefined} onClick={() => go(k)}>
              <Ic n={icon} size={18} /><span className="nl">{name}<small>{plain}</small></span>
              {k === 'thing' && nOver > 0 && <span className="badge">{nOver}<span className="sr"> broken oaths</span></span>}
            </button>
          ))}
        </nav>
      </header>
      {m.error && <div className="err" role="alert"><span>{m.error}</span><button type="button" className="btn" onClick={m.clearError}>Dismiss</button></div>}
      <main id="norse-main">
        {view === 'tree' && <Dashboard m={m} go={go} />}
        {(view === 'learn' || view === 'apply' || view === 'side') && <Paths key={view} cat={view} m={m} openId={openId} setOpenId={setOpenId} onMove={setView} sing={sing} sungId={sungId} reduce={reduce} />}
        {view === 'thing' && <Thing m={m} go={go} sing={sing} />}
        {view === 'hoard' && <Hoard m={m} />}
        {view === 'books' && <Books m={m} labels={BOOK_LABELS} />}
      </main>
      <div className="sr" role="status">{say}</div>
    </div>
  )
}
