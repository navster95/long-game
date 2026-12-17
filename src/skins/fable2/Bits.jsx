// Small shared pieces: domino numerals, two-step delete, the snapshot form.
import { useEffect, useState } from 'react'
import { today } from '../../derive.js'
import { mosaic } from './fable2.js'

// A figure spelled out in little dominoes that drop into place, left to right. Always paired with readable text.
export function Mosaic({ text, className = '' }) {
  const { cols, cells, text: loose } = mosaic(text)
  return (
    <svg className={`f2-mosaic ${className}`} style={{ '--cols': cols }} viewBox={`0 0 ${cols * 10} 105`} aria-hidden="true" focusable="false">
      {cells.map(([c, r]) => <rect key={`${text}:${c}:${r}`} className="f2-cell" x={c * 10 + 0.5} y={r * 15 + 0.6} width="9" height="13.8" rx="0.8" style={{ animationDelay: `${c * 13 + r * 24}ms` }} />)}
      {loose.map(([c, ch]) => <text key={c} x={c * 10 + 25} y="102" textAnchor="middle">{ch}</text>)}
    </svg>
  )
}

export function useWide(q = '(min-width: 760px)') {
  const [v, setV] = useState(() => matchMedia(q).matches)
  useEffect(() => {
    const mq = matchMedia(q), on = () => setV(mq.matches)
    mq.addEventListener('change', on)
    return () => mq.removeEventListener('change', on)
  }, [q])
  return v
}

// Delete asks once, in place.
export function Sure({ what, onYes, children = 'Delete' }) {
  const [ask, setAsk] = useState(false)
  if (!ask) return <button type="button" className="f2-btn ghost" aria-label={`Delete ${what}`} onClick={() => setAsk(true)}>{children}</button>
  return (
    <span className="f2-sure" role="group" aria-label={`Delete ${what}?`}>
      <button type="button" className="f2-btn danger" onClick={onYes}>Delete for good</button>
      <button type="button" className="f2-btn ghost" autoFocus onClick={() => setAsk(false)}>Keep</button>
    </span>
  )
}

export function SnapForm({ m, first = false }) {
  const [date, setDate] = useState(today()), [amount, setAmount] = useState(''), [note, setNote] = useState('')
  const ok = amount.trim() !== '' && Number.isFinite(+amount) && !!date
  const submit = async (e) => {
    e.preventDefault()
    if (!ok) return
    const r = await m.snap.add({ date, amount: +amount, note: note.trim() })
    if (r) { setAmount(''); setNote('') }
  }
  return (
    <form className={`f2-form${first ? ' first' : ''}`} onSubmit={submit} aria-label="Add a snapshot">
      <label className="f2-f"><span>Net worth</span><input type="number" inputMode="decimal" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="25000" /></label>
      <label className="f2-f"><span>Date</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      {!first && <label className="f2-f wide"><span>Note (optional)</span><input value={note} maxLength={200} onChange={(e) => setNote(e.target.value)} placeholder="What moved it?" /></label>}
      <button className="f2-btn solid" disabled={!ok}>{first ? 'Stand up the first domino' : 'Add snapshot'}</button>
    </form>
  )
}
