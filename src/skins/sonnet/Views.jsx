import { useId, useState } from 'react'
import { MISSION, money, pct, date as fmtDate } from '../../mission.js'
import { MILESTONE_AMOUNTS, today, short } from '../../derive.js'
import WealthChart from '../../WealthChart.jsx'
import Books from '../../Books.jsx'
import { Btn, DangerBtn, Section, Strata, Varves, MineralTag } from './parts.jsx'
import { Specimen } from './Goals.jsx'
import { paceLine, mineralOf, EGG_TAPS } from './sonnet.js'

export function Dashboard({ m, onEgg }) {
  const [taps, setTaps] = useState(0)
  const { countdown: cd, latest, pace, requiredGrowth: rg } = m
  const poke = () => { const n = taps + 1; if (n >= EGG_TAPS) { setTaps(0); onEgg() } else setTaps(n) }
  const reached = m.milestones.filter((x) => x.reached).length
  return (
    <section className="sn-view" aria-labelledby="sn-h-core">
      <header className="sn-head"><p className="eyebrow">{MISSION.name}</p><h1 id="sn-h-core">The Core Sample</h1><p className="lede">Wealth is laid down one thin layer at a time. Read the rock, not the day.</p></header>
      <div className="sn-hero sn-card">
        <div className="sn-sectionwrap">
          <Section m={m} amounts={MILESTONE_AMOUNTS} />
          <button type="button" className="sn-fossil" aria-label="Small fossil" onClick={poke} />
        </div>
        <div className="sn-readout">
          <p className="k">Sediment so far</p>
          <p className="big">{latest ? money(latest.amount, false) : 'Bare rock'}</p>
          <p className="sub">{latest ? `measured ${fmtDate(latest.date)}` : 'Log a first snapshot in the Ledger to begin.'}</p>
          <div className="sn-gauge" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(m.progress * 100)} aria-label="Progress to target"><i style={{ width: `${m.progress * 100}%` }} /></div>
          <p className="sub"><b>{pct(m.progress)}</b> of {money(MISSION.target)} by {fmtDate(MISSION.deadline)}</p>
        </div>
      </div>
      <div className="sn-stats">
        <div className="sn-card stat"><p className="k">Time left to deposit</p><p className="big">{cd.years}<small>y</small> {cd.restDays}<small>d</small></p><p className="sub">{cd.days.toLocaleString(MISSION.locale)} days until {MISSION.year}</p></div>
        <div className={`sn-card stat ${pace.status}`}><p className="k">Rate against the line</p><p className="big">{pace.diff == null ? '—' : `${pace.diff >= 0 ? '+' : ''}${money(pace.diff)}`}</p><p className="sub">{paceLine(pace, (v) => money(v))}</p></div>
        <div className="sn-card stat"><p className="k">Growth needed per year</p><p className="big">{rg == null ? '—' : pct(rg)}</p><p className="sub">{rg == null ? 'Needs a positive snapshot' : 'compounded until the deadline'}</p></div>
        <div className="sn-card stat"><p className="k">Strata laid</p><p className="big">{reached}<small>/8</small></p><p className="sub">{reached === 8 ? 'The summit is reached' : `Next: ${short(MILESTONE_AMOUNTS[reached])}`}</p></div>
      </div>
      <div className="sn-cols">
        <section className="sn-card" aria-labelledby="sn-h-strata"><h2 id="sn-h-strata">The eight strata</h2><Strata m={m} amounts={MILESTONE_AMOUNTS} /></section>
        <section className="sn-card" aria-labelledby="sn-h-var"><h2 id="sn-h-var">Varves: one band per year</h2><p className="hint">Bright where you beat the line, rust where you fell short, ghosted for years not yet laid.</p><Varves timeline={m.timeline} />
          <ul className="sn-key" aria-hidden="true"><li className="ahead">ahead</li><li className="behind">behind</li><li className="blank">unmeasured</li></ul>
        </section>
      </div>
      <section className="sn-card" aria-labelledby="sn-h-next">
        <h2 id="sn-h-next">Up next to core</h2>
        {m.upNext.length ? <ul className="sn-speclist">{m.upNext.map((g) => <Specimen key={g.id} g={g} m={m} />)}</ul> : <p className="sn-empty small">Nothing queued. Add a goal in the Specimens drawer.</p>}
      </section>
      <div className="sn-minerals">
        {Object.values(m.categories).map((c) => (
          <div key={c.key} className={`sn-card mineral c-${c.key}`}><MineralTag cat={c.key} /><p className="big">{c.avgProgress}<small>%</small></p><p className="sub">{c.label}: {c.done} of {c.total} done · {mineralOf(c.key).verb}</p></div>
        ))}
      </div>
    </section>
  )
}

export function Ledger({ m }) {
  const id = useId()
  const [d, setD] = useState(today())
  const [amount, setAmount] = useState('')
  const [note, setNote] = useState('')
  const ok = d && amount !== '' && Number.isFinite(+amount) && +amount >= 0
  const submit = async (e) => {
    e.preventDefault()
    if (!ok) return
    const r = await m.snap.add({ date: d, amount: +amount, ...(note.trim() ? { note: note.trim() } : {}) })
    if (r) { setAmount(''); setNote('') }
  }
  const rows = [...m.snaps].reverse()
  return (
    <section className="sn-view" aria-labelledby="sn-h-led">
      <header className="sn-head"><p className="eyebrow">Net worth</p><h1 id="sn-h-led">The Ledger of Layers</h1><p className="lede">Each snapshot is a borehole. Join them and the trajectory shows.</p></header>
      <form className="sn-card sn-add" onSubmit={submit} aria-label="Log a snapshot">
        <h2>Log a borehole</h2>
        <label htmlFor={`${id}d`}>Date<input id={`${id}d`} type="date" value={d} onChange={(e) => setD(e.target.value)} required /></label>
        <label htmlFor={`${id}a`}>Net worth ({MISSION.currency})<input id={`${id}a`} type="number" inputMode="decimal" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} required /></label>
        <label htmlFor={`${id}n`} className="wide">Note (optional)<input id={`${id}n`} value={note} onChange={(e) => setNote(e.target.value)} /></label>
        <Btn kind="primary" type="submit" icon="plus" disabled={!ok}>Add snapshot</Btn>
      </form>
      <section className="sn-card sn-chart" aria-label="Wealth chart"><WealthChart snaps={m.snaps} /></section>
      <section className="sn-card" aria-labelledby="sn-h-tab">
        <h2 id="sn-h-tab">Snapshot table</h2>
        {rows.length ? (
          <div className="sn-tablewrap"><table className="sn-table">
            <thead><tr><th scope="col">Date</th><th scope="col" className="r">Net worth</th><th scope="col">Note</th><th scope="col"><span className="sr">Actions</span></th></tr></thead>
            <tbody>{rows.map((s) => (
              <tr key={s.id}><td>{fmtDate(s.date)}</td><td className="r">{money(s.amount, false)}</td><td className="note">{s.note || ''}</td><td className="r"><DangerBtn what={`snapshot ${fmtDate(s.date)}`} onConfirm={() => m.snap.remove(s.id)} /></td></tr>
            ))}</tbody>
          </table></div>
        ) : <p className="sn-empty small">No boreholes yet.</p>}
      </section>
    </section>
  )
}

export const BOOK_LABELS = {
  eyebrow: 'The reading strata', title: 'The Library Vault', sub: 'Books are read slowly, in order, one layer on another.',
  add: 'Add a book', queue: 'Reading queue', next: 'Next layer', finished: 'Read and sealed',
  empty: 'No books in the vault yet.', emptyFilter: 'No books in this area.', noneFinished: 'Nothing sealed yet.',
}
export const LibraryView = ({ m }) => <section className="sn-view sn-library"><Books m={m} labels={BOOK_LABELS} /></section>
