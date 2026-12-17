// Sound, small drawings shared by every view, and the silent piece.
import { useCallback, useEffect, useRef, useState } from 'react'
import { PIPES, TACET_LENGTH, clock, movementAt } from './fable.js'

// Holds the chord while on. `sounding` is the list of pipe indexes with wind in them. Nothing plays until the user asks.
export function useWind(sounding) {
  const [on, setOn] = useState(false)
  const rig = useRef(null)
  const key = sounding.join()

  useEffect(() => {
    if (!on) return
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) { setOn(false); return }
    const ctx = new AC()
    const master = ctx.createGain()
    master.gain.value = 0
    master.gain.setTargetAtTime(0.5, ctx.currentTime, 0.8)
    master.connect(ctx.destination)
    const wave = ctx.createPeriodicWave(new Float32Array(9), new Float32Array([0, 1, 0.5, 0.26, 0.2, 0.08, 0.06, 0, 0.04]))

    // breath: filtered noise, always there, like a real blower
    const buf = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate), data = buf.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const noise = ctx.createBufferSource(), low = ctx.createBiquadFilter(), hush = ctx.createGain()
    noise.buffer = buf; noise.loop = true
    low.type = 'lowpass'; low.frequency.value = 420
    hush.gain.value = 0.035
    noise.connect(low).connect(hush).connect(master)
    noise.start()

    const pipes = key ? key.split(',').map(Number) : []
    pipes.forEach((i, n) => [-1.5, 1.5].forEach((cents) => {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.setPeriodicWave(wave); o.frequency.value = PIPES[i].hz; o.detune.value = cents
      g.gain.value = 0
      g.gain.setTargetAtTime(0.13 / Math.sqrt(pipes.length), ctx.currentTime + n * 0.35, 0.9)
      o.connect(g).connect(master); o.start()
    }))
    rig.current = { ctx, master, wave }
    return () => {
      rig.current = null
      master.gain.cancelScheduledValues(ctx.currentTime)
      master.gain.setTargetAtTime(0, ctx.currentTime, 0.18)
      setTimeout(() => ctx.close().catch(() => {}), 1000)
    }
  }, [on, key])

  // One pipe on its own for a moment. Silent unless the wind is on.
  const strike = useCallback((i) => {
    const r = rig.current
    if (!r) return
    const t = r.ctx.currentTime, o = r.ctx.createOscillator(), g = r.ctx.createGain()
    o.setPeriodicWave(r.wave); o.frequency.value = PIPES[i].hz
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(0.26, t + 0.12)
    g.gain.setTargetAtTime(0, t + 1.3, 0.35)
    o.connect(g).connect(r.master); o.start(t); o.stop(t + 4)
  }, [])

  return { on, setOn, strike }
}

const DRAW = {
  check: <path d="M5 12.5l4.500 4.500L19 7.500" />,
  undo: <path d="M9 7L4 12l5 5M4 12h9a5 5 0 0 1 0 10h-2" />,
  trash: <path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13" />,
  plus: <path d="M12 5v14M5 12h14" />,
  wind: <path d="M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7a2 2 0 1 1-2 2" />,
  late: <><circle cx="12" cy="12" r="8.500" /><path d="M12 7v5l3 3" /></>,
}
export const Ic = ({ n, size = 16 }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{DRAW[n]}</svg>
)

// The fermata: hold this for as long as you like. It is the theme's mark.
export const Fermata = ({ size = 24 }) => (
  <svg className="fb-fermata" width={size} height={size * 0.6} viewBox="0 0 40 24" aria-hidden="true" focusable="false">
    <path d="M1 23C1 9 9 1 20 1s19 8 19 22h-2.200C36 12 29 6.500 20 6.500S4 12 3.200 23Z" fill="currentColor" /><circle cx="20" cy="19" r="4" fill="currentColor" />
  </svg>
)

export function Tacet({ onClose }) {
  const ref = useRef(null)
  const [sec, setSec] = useState(0)
  useEffect(() => {
    const d = ref.current
    if (!d.open) d.showModal()
    const t0 = Date.now()
    const id = setInterval(() => setSec(Math.min(TACET_LENGTH, (Date.now() - t0) / 1000)), 250)
    return () => clearInterval(id)
  }, [])
  const mv = movementAt(sec)
  return (
    <dialog ref={ref} className="fb-tacet" aria-labelledby="fb-tacet-h" onClose={onClose}>
      <p className="fb-tacet-mv">{mv ? `Movement ${mv}` : 'Fine'}</p>
      <h2 id="fb-tacet-h"><i>{mv ? 'Tacet' : 'Bravo'}</i></h2>
      <p className="fb-tacet-t" role="timer" aria-live="off">{clock(sec)}</p>
      <div className="fb-tacet-bar" aria-hidden="true"><i style={{ width: `${(sec / TACET_LENGTH) * 100}%` }} /></div>
      <p className="fb-tacet-p">{mv ? 'Nothing is happening. Most of compounding sounds like this.' : 'You sat through 4′33″ and touched nothing. That was the whole skill.'}</p>
      <button type="button" className="fb-btn lamp" onClick={() => ref.current.close()}>{mv ? 'Lift the lid' : 'Take a bow'}</button>
    </dialog>
  )
}
