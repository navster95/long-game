// The hero: eight dominoes, each 1.5 times the last, posed by the user's net worth. One number, `front`, drives everything.
import { useMemo, useRef } from 'react'
import { chain, settle, leansAt, outline, topOf, baseOf, bounds, inside, MILESTONE_PIPS, RATIO, SMALLEST_M } from './fable2.js'
import { useScene, drawShadows, drawTile, clack, reduced, INK } from './Scene.jsx'

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v))
const mix = (a, b, k) => a + (b - a) * k
const COUNT = 29 // 8 milestones, then the ones nobody asked for
const metres = (i) => { const h = SMALLEST_M * RATIO ** i; return h < 1 ? `${Math.round(h * 100)} cm` : `${Math.round(h)} m` }

// Half a skyscraper outline, x from its centre and y up, as shares of its 443 m.
const TOWER = [[0.15, 0], [0.15, 0.06], [0.125, 0.06], [0.125, 0.2], [0.1, 0.2], [0.1, 0.26], [0.08, 0.26], [0.08, 0.66], [0.066, 0.66], [0.066, 0.72], [0.05, 0.72], [0.05, 0.77], [0.024, 0.8], [0.024, 0.85], [0.008, 0.87], [0.003, 1]]

// mode: rest (follow `front`), scrub (follow `front`, with sound), push and beyond (play `run`, then hold).
// run: { k, from, to, base, wait }: a new k starts a fall. base is seconds for the first domino.
export default function Stage({ pal, front, mode, run, sel, labels, label, sound, onPick, onDone, flagRef, padBottom = 118 }) {
  const ref = useRef(null)
  const tiles = useMemo(() => chain(COUNT), [])
  const home = useMemo(() => bounds(tiles.slice(0, 8).map(outline)), [tiles])
  const st = useRef({ f: 0, cf: 0, z: 1, play: null, seen: null, far: false, rock: null, polys: [] }).current

  const wake = useScene(ref, (ctx, W, H, dt) => {
    const still = reduced(), narrow = W < 700
    if (run && run.k !== st.seen) {
      st.seen = run.k
      st.f = run.from
      if (mode !== 'beyond') st.cf = run.from
      st.play = { i: Math.floor(run.from), q: 0, to: run.to, base: run.base, wait: run.wait ?? 0, mode }
      st.far = mode === 'beyond'
    }
    if (st.play && st.play.mode !== mode) st.play = null // interrupted: head for wherever `front` is now

    /* the fall */
    let ended = false
    if (st.play && still) { st.f = st.play.to; st.play = null; ended = true }
    if (st.play) {
      const p = st.play
      if (p.wait > 0) p.wait -= dt
      else {
        p.q += dt / (st.far ? p.base : p.base * Math.sqrt(RATIO) ** p.i) // bigger dominoes fall more slowly
        if (p.q >= 1 && p.i < Math.floor(p.to)) { p.q = 0.1; p.i++; if (sound && mode !== 'rest') clack(p.i - 1) }
        st.f = Math.min(p.to, p.i + Math.min(1, p.q) ** 2.1)
        if (st.f >= p.to) { st.play = null; ended = true }
      }
    } else if (mode === 'rest' || mode === 'scrub') {
      const was = Math.floor(st.f + 0.001)
      st.f = still ? front : st.f + (front - st.f) * (1 - Math.exp(-dt * 9))
      if (Math.abs(front - st.f) < 0.0005) st.f = front
      if (mode === 'scrub' && sound && Math.floor(st.f + 0.001) > was) clack(was)
    }
    if (st.rock) { st.rock.t += dt; if (st.rock.t > 1.5 || still) st.rock = null }

    /* the camera: close on the first domino, pulling back as they grow */
    const zoomTo = st.play ? 1 : 0
    st.cf = still ? st.f : st.cf + (st.f - st.cf) * (1 - Math.exp(-dt * 4))
    st.z = still ? 0 : st.z + (zoomTo - st.z) * (1 - Math.exp(-dt * 2.6))
    if (Math.abs(st.f - st.cf) < 0.0005) st.cf = st.f
    if (Math.abs(zoomTo - st.z) < 0.002) st.z = zoomTo
    if (st.far && mode !== 'beyond' && (st.cf < 7.02 || Math.abs(st.f - st.cf) < 0.02)) st.far = false

    const pb = narrow ? 34 : padBottom
    const s0 = Math.min((H - 16 - pb) / (home.y1 - home.y0), (W * (narrow ? 0.96 : 0.64)) / (home.x1 - home.x0))
    const ox = W - (narrow ? 8 : 44) - home.x1 * s0, oy = H - pb - home.y1 * s0
    const { cf, z, far } = st
    const bi = far ? Math.min(cf, COUNT - 1) : Math.min(cf, 7)
    const baseAt = (c) => {
      const i = Math.min(Math.floor(c), COUNT - 2), a = baseOf(tiles[i]), b = baseOf(tiles[i + 1])
      return [mix(a[0], b[0], c - i), mix(a[1], b[1], c - i)]
    }
    const s = s0 * RATIO ** (0.8 * z * Math.max(0, 7 - cf)) * RATIO ** -Math.max(0, cf - 7)
    const hb = baseAt(Math.min(bi, 7)), past = clamp(cf - 7, 0, 1), near = z * (1 - Math.min(cf, 7) / 7)
    const px = mix(mix(ox + s0 * hb[0], W * (narrow ? 0.5 : 0.64), near), far ? W * (narrow ? 0.36 : 0.55) : ox + s0 * hb[0] - W * 0.2, past)
    const py = mix(oy + s0 * hb[1], H - pb - 10, near)
    const b = baseAt(bi)
    const cam = { s, x: px - s * b[0], y: py - s * b[1] }

    /* draw */
    const n = far ? COUNT : 8
    const now = settle(tiles.slice(0, n), leansAt(st.f, n))
    const r = st.rock
    if (r && r.i >= Math.floor(st.f)) now[r.i].a += Math.abs(0.15 * Math.exp(-3 * r.t) * Math.sin(9 * r.t))
    drawShadows(ctx, now, cam, pal.shadow)
    if (far) {
      const last = tiles[COUNT - 1], [tx, ty] = baseOf(last), tall = last.h * (443 / 426) * s
      const x = (tx + last.h * (narrow ? 0.55 : 0.85)) * s + cam.x, y = ty * s + cam.y
      ctx.beginPath()
      for (const [dx, dy] of TOWER) ctx.lineTo(x + dx * tall, y - dy * tall)
      for (const [dx, dy] of [...TOWER].reverse()) ctx.lineTo(x - dx * tall, y - dy * tall)
      ctx.closePath()
      ctx.fillStyle = INK
      ctx.fill()
    }
    for (let i = n - 1; i >= 0; i--) drawTile(ctx, now[i], cam, pal, { ink: i === 7, pips: MILESTONE_PIPS[i] ?? [6, 6], label: labels[i] ?? metres(i) })
    st.polys = now.slice(0, 8).map((t) => outline(t).map(([x, y]) => [x * s + cam.x, y * s + cam.y]))

    /* the tag over the next (or the chosen) domino */
    const flag = flagRef.current
    if (flag) {
      const [fx, fy] = topOf(now[clamp(sel ?? Math.floor(front), 0, 7)])
      const fw = flag.offsetWidth, x = clamp(fx * s + cam.x, fw / 2 + 10, W - fw / 2 - 10), y = Math.max(flag.offsetHeight + 8, fy * s + cam.y - 12)
      flag.style.transform = `translate(${(x - fw / 2).toFixed(1)}px, ${(y - flag.offsetHeight).toFixed(1)}px)`
      flag.style.opacity = mode === 'rest' && !st.play && z < 0.06 && !far ? 1 : 0
    }
    if (ended) onDone?.(mode)
    return !!(st.play || st.rock || st.cf !== st.f || st.z !== zoomTo || ((mode === 'rest' || mode === 'scrub') && st.f !== front))
  })

  const find = (e) => {
    const r = e.currentTarget.getBoundingClientRect()
    return st.polys.findIndex((p) => inside(p, [e.clientX - r.left, e.clientY - r.top]))
  }
  return (
    <canvas ref={ref} className="f2-canvas" role="img" aria-label={label}
      onPointerMove={(e) => { e.currentTarget.style.cursor = find(e) >= 0 ? 'pointer' : '' }}
      onClick={(e) => { const i = find(e); if (i >= 0) { st.rock = { i, t: 0 }; wake.current(); onPick(i) } }} />
  )
}
