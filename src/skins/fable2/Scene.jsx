// The domino renderer: one flat-shaded axonometric look, on canvas when it moves and in SVG when it stands still.
import { useEffect, useRef } from 'react'
import { layout, settle, faces, outline, shadow, bounds, inside, pipSpots } from './fable2.js'

export const INK = '#15110f', BONE = '#fff5e4'
// One flood colour per room. `edge` is the shaded side of a bone domino standing in that colour.
export const ROOMS = {
  run: { bg: '#ff5a36', shadow: '#e24a28', edge: '#f7bfa8' },
  learn: { bg: '#5fb4ff', shadow: '#459de9', edge: '#bedcf4' },
  apply: { bg: '#ffbd17', shadow: '#eaa500', edge: '#f5d488' },
  side: { bg: '#ff8fbc', shadow: '#ec74a6', edge: '#f7c3d8' },
  review: { bg: '#3ccf9f', shadow: '#26b888', edge: '#b6e8d4' },
  wealth: { bg: '#ab9aff', shadow: '#9583ee', edge: '#d3caff' },
  books: { bg: '#c9e64c', shadow: '#b2cf33', edge: '#dfeaa0' },
}
export const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
const DISPLAY = 'Futura, "Avenir Next", "Century Gothic", "Trebuchet MS", sans-serif'

/* ---------- sound: a short wooden clack, lower for bigger dominoes ---------- */
let ac
export function clack(size = 0) {
  try {
    ac ??= new AudioContext()
    if (ac.state === 'suspended') ac.resume()
    const t = ac.currentTime, f = 1500 * 0.76 ** Math.min(size, 9), len = 0.05 + 0.025 * Math.min(size, 9)
    const o = ac.createOscillator(), g = ac.createGain()
    o.type = 'triangle'
    o.frequency.setValueAtTime(f, t)
    o.frequency.exponentialRampToValueAtTime(f * 0.45, t + len)
    g.gain.setValueAtTime(0.22, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + len)
    o.connect(g).connect(ac.destination)
    o.start(t); o.stop(t + len + 0.02)
  } catch { /* no audio here: stay quiet */ }
}

/* ---------- canvas plumbing: draws only while `frame` says something is still moving ---------- */
export function useScene(ref, frame) {
  const latest = useRef(frame), wake = useRef(() => {})
  latest.current = frame
  useEffect(() => {
    const cv = ref.current, ctx = cv.getContext('2d')
    let raf = 0, last = 0, W = 0, H = 0, dpr = 1
    const tick = (now) => {
      const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016
      last = now
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.clearRect(0, 0, W, H)
      if (W > 0 && H > 0 && latest.current(ctx, W, H, dt)) raf = requestAnimationFrame(tick)
      else { raf = 0; last = 0 }
    }
    wake.current = () => { if (!raf) raf = requestAnimationFrame(tick) }
    const size = () => {
      W = cv.clientWidth; H = cv.clientHeight; dpr = Math.min(2, window.devicePixelRatio || 1)
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr)
      wake.current()
    }
    const ro = new ResizeObserver(size)
    ro.observe(cv); size()
    return () => { cancelAnimationFrame(raf); raf = 0; wake.current = () => {}; ro.disconnect() }
  }, [ref])
  useEffect(() => { wake.current() }) // any render may have changed what the scene should show
  return wake
}

const cut = new Map()
function fit(ctx, text, max) {
  const key = `${ctx.font}|${Math.round(max)}|${text}`
  if (cut.has(key)) return cut.get(key)
  let s = text
  if (ctx.measureText(s).width > max) {
    while (s.length > 1 && ctx.measureText(`${s}…`).width > max) s = s.slice(0, -1)
    s = `${s.trimEnd()}…`
  }
  if (cut.size > 600) cut.clear()
  cut.set(key, s)
  return s
}

export function drawShadows(ctx, tiles, cam, color) {
  ctx.beginPath()
  for (const t of tiles) {
    shadow(t).forEach(([x, y], i) => ctx[i ? 'lineTo' : 'moveTo'](x * cam.s + cam.x, y * cam.s + cam.y))
    ctx.closePath()
  }
  ctx.fillStyle = color
  ctx.fill()
}

export function drawTile(ctx, t, cam, pal, { ink = false, pips = [0, 0], label = '' } = {}) {
  const f = faces(t), s = cam.s, fg = ink ? BONE : INK
  const put = ({ m, w, h }, fill, inner) => {
    ctx.save()
    ctx.transform(m[0], m[1], m[2], m[3], m[4] * s + cam.x, m[5] * s + cam.y)
    ctx.fillStyle = fill
    ctx.fillRect(-0.4, -0.4, w * s + 0.8, h * s + 0.8)
    inner?.(w * s, h * s)
    ctx.restore()
  }
  if (f.foot) put(f.foot, ink ? '#2a2320' : pal.edge)
  if (f.cap) put(f.cap, ink ? '#5a4d46' : '#fffdf8')
  put(f.spine, ink ? '#39302b' : pal.edge, (w, h) => {
    const px = Math.min(w * 0.56, 46)
    if (!label || px < 5) return
    ctx.translate(w / 2, h * 0.95)
    ctx.rotate(-Math.PI / 2)
    ctx.fillStyle = fg
    ctx.font = `700 ${px.toFixed(1)}px ${DISPLAY}`
    ctx.textBaseline = 'middle'
    ctx.fillText(fit(ctx, label, h * 0.9), 0, px * 0.06)
  })
  put(f.pips, ink ? INK : BONE, (w, h) => {
    if (w < 5) return
    ctx.fillStyle = fg
    const bar = Math.max(1, w * 0.022)
    ctx.fillRect(w * 0.12, h / 2 - bar / 2, w * 0.76, bar)
    ctx.beginPath()
    pips.forEach((n, k) => pipSpots(n).forEach(([x, y]) => {
      const cx = x * w, cy = (h / 2) * (k + y), r = w * 0.1
      ctx.moveTo(cx + r, cy)
      ctx.arc(cx, cy, r, 0, Math.PI * 2)
    }))
    ctx.fill()
  })
}

/* ---------- a line of dominoes, one per goal, snapshot or book ---------- */
// items: [{ id, label, pips: [a, b], lean: 0..1 (1 = fallen), h, ink }]
export function Line({ items, pal, label, onPick, thick = 0.2, gap = 0.5, className = '' }) {
  const ref = useRef(null)
  const st = useRef({ tiles: new Map(), cam: null, polys: [] }).current
  const wake = useScene(ref, (ctx, W, H, dt) => {
    if (!items.length) return false
    // The last one has no neighbour to stop it, so hold its lean to the same 30 degrees as the rest.
    const leans = items.map((g, i) => (i === items.length - 1 && g.lean < 1 ? g.lean / 3 : g.lean))
    const posed = settle(layout(items.map((g) => g.h ?? 1), { thick, gap }), leans)
    const b = bounds(posed.map(outline)), mx = W < 700 ? 18 : 48
    const s = Math.min((H - 50) / (b.y1 - b.y0), (W - mx * 2) / (b.x1 - b.x0), H * 0.62)
    const goal = { s, x: W - mx - b.x1 * s, y: H - 36 - b.y1 * s }
    const still = reduced()
    let moving = false
    if (!st.cam || still) st.cam = goal
    else {
      const k = 1 - Math.exp(-dt * 7), c = st.cam
      st.cam = { s: c.s + (goal.s - c.s) * k, x: c.x + (goal.x - c.x) * k, y: c.y + (goal.y - c.y) * k }
      if (Math.abs(goal.x - st.cam.x) + Math.abs(goal.y - st.cam.y) + Math.abs(goal.s - st.cam.s) > 0.1) moving = true
      else st.cam = goal
    }
    const seen = new Set()
    const now = posed.map((t, i) => {
      const id = items[i].id
      seen.add(id)
      let c = st.tiles.get(id)
      if (!c) { c = { x: t.x, a: 0, v: 0, wait: 0.15 + i * 0.09 }; st.tiles.set(id, c) }
      if (still) { c.x = t.x; c.a = t.a; c.v = 0; c.wait = 0 } else if (c.wait > 0) { c.wait -= dt; moving = true } else {
        c.x += (t.x - c.x) * (1 - Math.exp(-dt * 7))
        c.v += ((t.a - c.a) * 70 - c.v * 16) * dt
        c.a += c.v * dt
        if (Math.abs(t.x - c.x) > 0.001 || Math.abs(t.a - c.a) > 0.001 || Math.abs(c.v) > 0.01) moving = true
        else { c.x = t.x; c.a = t.a; c.v = 0 }
      }
      return { ...t, x: c.x, a: Math.max(0, c.a) }
    })
    for (const id of st.tiles.keys()) if (!seen.has(id)) st.tiles.delete(id)
    drawShadows(ctx, now, st.cam, pal.shadow)
    for (let i = now.length - 1; i >= 0; i--) drawTile(ctx, now[i], st.cam, pal, items[i])
    st.polys = now.map((t) => outline(t).map(([x, y]) => [x * st.cam.s + st.cam.x, y * st.cam.s + st.cam.y]))
    return moving
  })
  const find = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    return st.polys.findIndex((p) => inside(p, [e.clientX - r.left, e.clientY - r.top]))
  }
  useEffect(() => { document.fonts?.ready.then(() => wake.current()) }, [wake])
  return (
    <canvas ref={ref} className={`f2-canvas ${className}`} role="img" aria-label={label}
      onPointerMove={onPick && ((e) => { e.currentTarget.style.cursor = find(e) >= 0 ? 'pointer' : '' })}
      onClick={onPick && ((e) => { const i = find(e); if (items[i]) onPick(items[i].id) })} />
  )
}

/* ---------- the same dominoes, standing still, in SVG ---------- */
// tiles: posed tiles from layout/settle, each with optional { pips, ink }
export function Axo({ tiles, pal, className }) {
  const S = 100
  const path = (p) => `M${p.map(([x, y]) => `${(x * S).toFixed(1)} ${(y * S).toFixed(1)}`).join('L')}Z`
  const b = bounds([...tiles.map(outline), ...tiles.map(shadow)])
  const face = (f, fill, inner) => f && (
    <g transform={`matrix(${[...f.m.slice(0, 4), f.m[4] * S, f.m[5] * S].map((v) => v.toFixed(4)).join(' ')})`}>
      <rect x="-.2" y="-.2" width={f.w * S + 0.4} height={f.h * S + 0.4} fill={fill} />{inner}
    </g>
  )
  return (
    <svg className={className} aria-hidden="true" focusable="false" viewBox={`${b.x0 * S - 4} ${b.y0 * S - 4} ${(b.x1 - b.x0) * S + 8} ${(b.y1 - b.y0) * S + 8}`}>
      <path d={tiles.map((t) => path(shadow(t))).join('')} fill={pal.shadow} />
      {[...tiles].reverse().map((t, k) => {
        const f = faces(t), w = t.w * S, h = t.h * S, fg = t.ink ? BONE : INK
        return (
          <g key={k}>
            {face(f.foot, t.ink ? '#2a2320' : pal.edge)}{face(f.cap, t.ink ? '#5a4d46' : '#fffdf8')}{face(f.spine, t.ink ? '#39302b' : pal.edge)}
            {face(f.pips, t.ink ? INK : BONE, <>
              <rect x={w * 0.12} y={h / 2 - 0.6} width={w * 0.76} height="1.2" fill={fg} />
              {(t.pips ?? [0, 0]).map((n, i) => pipSpots(n).map(([x, y], j) => <circle key={`${i}${j}`} cx={x * w} cy={(h / 2) * (i + y)} r={w * 0.1} fill={fg} />))}
            </>)}
          </g>
        )
      })}
    </svg>
  )
}

/* ---------- flat pip drawings ---------- */
// Progress on a double six: filled pips earned, rings still to come.
export function PipMeter({ pips, className = 'f2-meter' }) {
  const spots = [...pipSpots(6).map(([x, y]) => [x * 40, y * 40]), ...pipSpots(6).map(([x, y]) => [x * 40, 44 + y * 40])]
  return (
    <svg className={className} viewBox="0 0 40 84" aria-hidden="true" focusable="false">
      <path d="M5 42H35" stroke="currentColor" strokeWidth="1.4" />
      {spots.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={i < pips ? 4.2 : 3.4} fill={i < pips ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={i < pips ? 0 : 1} />)}
    </svg>
  )
}
export const PipFace = ({ n }) => (
  <svg className="f2-face" viewBox="0 0 40 40" aria-hidden="true" focusable="false">{pipSpots(n).map(([x, y], i) => <circle key={i} cx={x * 40} cy={y * 40} r="4.4" fill="currentColor" />)}</svg>
)
