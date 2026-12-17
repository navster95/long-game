import { useState } from 'react'
import WealthChart from '../../WealthChart.jsx'
import { MISSION, money, date, pct } from '../../mission.js'
import { today } from '../../derive.js'
import { ledgerRows } from './haiku.js'

// The ledger of the tower: the trajectory, a form to record a measurement, and every measurement as a row.
export default function Ledger({ m }) {
  const [form, setForm] = useState({ date: today(), amount: '', note: '' })
  const [err, setErr] = useState('')
  const [askDel, setAskDel] = useState(null)
  const rows = ledgerRows(m.snaps)

  const add = async (e) => {
    e.preventDefault()
    const amount = Number(form.amount)
    if (form.amount.trim() === '' || !Number.isFinite(amount)) { setErr('Enter the net worth as a number.'); return }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(form.date)) { setErr('Pick a date.'); return }
    setErr('')
    const r = await m.snap.add({ date: form.date, amount, note: form.note.trim() })
    if (r) setForm((f) => ({ ...f, amount: '', note: '' }))
  }
  const remove = async (id) => {
    const r = await m.snap.remove(id)
    if (r === null) setAskDel(null)
  }

  return (
    <section className="hk-ledger" aria-labelledby="hk-ledger-h">
      <header className="hk-head">
        <p className="hk-eyebrow">Measurements</p>
        <h1 id="hk-ledger-h">The ledger of the tower</h1>
        <p className="hk-lede">Each measurement is a course of stone. The line is drawn on a log scale, so compounding looks steady.</p>
      </header>

      <section className="hk-card hk-chartbox" aria-label="Trajectory to the target">
        <WealthChart snaps={m.snaps} />
      </section>

      <form className="hk-card hk-add" onSubmit={add} noValidate>
        <h2 className="hk-h2">Record a course</h2>
        <div className="hk-fields">
          <label className="hk-f">
            <span>Date</span>
            <input type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} />
          </label>
          <label className="hk-f">
            <span>Net worth, {MISSION.currency}</span>
            <input type="number" step="any" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
          </label>
          <label className="hk-f wide">
            <span>Note (optional)</span>
            <input type="text" maxLength={200} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
          </label>
        </div>
        {err && <p className="hk-warn" role="alert">{err}</p>}
        <button className="hk-btn primary" type="submit">Lay this course</button>
      </form>

      <section className="hk-card" aria-labelledby="hk-rows-h">
        <h2 id="hk-rows-h" className="hk-h2">Every course, newest first</h2>
        {rows.length ? (
          <div className="hk-tablewrap">
            <table className="hk-table">
              <thead>
                <tr><th scope="col">Date</th><th scope="col">Net worth</th><th scope="col">Change</th><th scope="col">Note</th><th scope="col"><span className="sr">Remove</span></th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.id}>
                    <td>{date(r.date)}</td>
                    <td className="num">{money(r.amount, false)}</td>
                    <td className="num">
                      {r.delta == null ? '–' : (
                        <>
                          <span className={r.delta >= 0 ? 'up' : 'down'}>{r.delta > 0 ? '+' : ''}{money(r.delta, false)}</span>
                          {r.growth != null && <span className="hk-sub"> ({pct(r.growth)})</span>}
                        </>
                      )}
                    </td>
                    <td>{r.note || <span className="hk-quiet">–</span>}</td>
                    <td className="act">
                      {askDel === r.id ? (
                        <>
                          <button type="button" className="hk-btn danger" onClick={() => remove(r.id)}>Yes, remove</button>{' '}
                          <button type="button" className="hk-btn" onClick={() => setAskDel(null)}>Keep</button>
                        </>
                      ) : (
                        <button type="button" className="hk-btn ghost" onClick={() => setAskDel(r.id)} aria-label={`Remove the course of ${date(r.date)}`}>Remove</button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : <p className="hk-quiet">No courses laid yet. The first measurement sets the foundation.</p>}
      </section>
    </section>
  )
}
