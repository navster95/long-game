import { useState } from 'react'
import { validateMission, countdown, money, short, localeOf, date as fmtDate } from './mission.js'
import './setup.css'

const CODES = ['USD', 'EUR', 'GBP', 'INR', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'SGD', 'AED', 'BRL', 'MXN', 'SEK', 'NZD']

// First-run card and the mission-settings dialog body. `initial` is {name, target, deadline, currency}; saving reloads the page.
const o = (v) => ({ currency: v.currency })

export default function Setup({ initial, onCancel }) {
  const [f, setF] = useState({ ...initial, target: String(initial.target) })
  const [serverErrors, setServerErrors] = useState({})
  const [fail, setFail] = useState('')
  const [saving, setSaving] = useState(false)
  const { ok, value, errors } = validateMission(f)
  const [touched, setTouched] = useState(false)
  const shown = touched ? { ...errors, ...serverErrors } : serverErrors
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setServerErrors(({ [k]: _, ...rest }) => rest) }

  const save = async (e) => {
    e.preventDefault()
    setTouched(true)
    if (!ok) return
    setSaving(true); setFail('')
    try {
      const r = await fetch('/api/settings', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify(value) })
      if (r.ok) return location.reload()
      const j = await r.json().catch(() => ({}))
      setServerErrors(j.errors ?? {}); setFail(j.errors ? '' : j.error || 'Could not save')
    } catch { setFail('Could not reach the local server') }
    setSaving(false)
  }

  const field = (k, label, props) => (
    <div className="field">
      <label htmlFor={`setup-${k}`}>{label}</label>
      <input id={`setup-${k}`} value={f[k]} onChange={set(k)} aria-invalid={!!shown[k]} aria-describedby={shown[k] ? `setup-${k}-err` : undefined} {...props} />
      {shown[k] && <p className="err" id={`setup-${k}-err`}>{shown[k]}</p>}
    </div>
  )

  return (
    <div className="setup">
      <form className="card" onSubmit={save} noValidate aria-labelledby="setup-title">
        <img src="/favicon.svg" alt="" width="56" height="56" />
        <h1 id="setup-title">{onCancel ? 'Mission settings' : 'Start your Long Game'}</h1>
        <p className="lede">{onCancel ? 'Change the mission anytime. Your goals and snapshots stay as they are.' : 'Name the mission, set the target and the date. You can change all of it later with the gear button.'}</p>
        {field('name', 'Mission name', { type: 'text', autoComplete: 'off', maxLength: 80 })}
        <div className="row">
          {field('target', 'Target', { type: 'text', inputMode: 'decimal', autoComplete: 'off' })}
          {field('currency', 'Currency', { type: 'text', list: 'setup-codes', maxLength: 3, autoComplete: 'off' })}
        </div>
        <datalist id="setup-codes">{CODES.map((c) => <option key={c} value={c} />)}</datalist>
        {field('deadline', 'Deadline', { type: 'date' })}
        <p className="preview" aria-live="polite">
          {ok ? `${money(value.target, true, o(value))} by ${fmtDate(value.deadline, { locale: localeOf(value.currency) })} · ${countdown(new Date(), value.deadline).days.toLocaleString()} days to go · debt shows as ${short(-250_000, o(value))}` : 'Fill in the fields to preview your mission.'}
        </p>
        {fail && <p className="err" role="alert">{fail}</p>}
        <div className="actions">
          {onCancel && <button type="button" className="ghost" onClick={onCancel}>Close</button>}
          <button type="submit" disabled={saving}>{saving ? 'Saving…' : onCancel ? 'Save' : "Let's go"}</button>
        </div>
      </form>
    </div>
  )
}
