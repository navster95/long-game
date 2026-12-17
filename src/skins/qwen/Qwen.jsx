// Theme name: Deep Time
import { useEffect, useMemo, useState } from 'react'
import { MISSION, money, pct, date as fmtDate } from '../../mission.js'
import { today } from '../../derive.js'
import WealthChart from '../../WealthChart.jsx'
import Books from '../../Books.jsx'
import { Ic, BASIN, StrataColumn, BedView, SurveyView, Fossil } from './parts.jsx'
import { EGG_TAPS, columnState, growthSince, pacePhrase, countdownPhrase, growthPhrase } from './qwen.js'
import './qwen.css'

const NAV = [['dig', 'The Dig'], ['learn', 'The Basin'], ['apply', 'The Orogeny'], ['side', 'The Drift'], ['survey', 'Field Survey'], ['core', 'The Core'], ['archive', 'Fossil Archive']]
const BOOK_LABELS = {
  eyebrow: 'Fossil archive · books to weather into', title: 'The Fossil Archive',
  sub: 'Every book is a stratum: read in order, the oldest ideas at the base of the queue.',
  add: 'Excavate a book', queue: 'Reading order', next: 'Dig here first', finished: 'Excavated',
  empty: 'No books in the strata yet. Excavate the first one above.', noneFinished: 'Nothing excavated yet.',
}

const DUST = Array.from({ length: 18 }, (_, i) => ({ x: (i * 41 + 7) % 97, d: 9 + ((i * 5) % 8), dl: -((i * 3.7) % 9), s: 2 + (i % 3) }))

/* The first snapshot: the very first deposit of the column. */
function Seed({ m }) {
  const [date, setDate] = useState(today()), [amount, setAmount] = useState('')
  const ok = amount !== '' && Number.isFinite(+amount) && +amount >= 0 && date
  const submit = (e) => { e.preventDefault(); if (ok) m.snap.add({ date, amount: +amount, note: 'First deposit' }).then(() => setAmount('')) }
  return (
    <form className="qw-seed" onSubmit={submit}>
      <label><span>Net worth today</span><input type="number" inputMode="decimal" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="e.g. 42000" /></label>
      <label><span>As of</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
      <button className="qw-btn primary" disabled={!ok}>Take the core sample</button>
    </form>
  )
}

/* The dashboard: today's stratum, the readings, the column, the beds, what's next. */
function Dashboard({ m, go, onSeal, onFossil, taps }) {
  const { latest, progress, pace, requiredGrowth, countdown, categories, upNext } = m
  const pp = pacePhrase(pace), cd = countdownPhrase(countdown)
  const cur = columnState(m).find((b) => b.current)
  return (
    <>
      <section className="qw-hero">
        <div className="qw-hero-l">
          {latest ? (
            <>
              <p className="qw-eyebrow">The strata today · {fmtDate(latest.date)}</p>
              <h1 className="qw-big"><span className="sr">Net worth </span>{money(latest.amount, false)}</h1>
              <p className="qw-sub">{pct(progress)} of the column deposited.{cur ? ` You are standing in the ${cur.rock} (${cur.period} bed).` : ''}</p>
            </>
          ) : (
            <>
              <p className="qw-eyebrow">{MISSION.name} · before the first deposit</p>
              <h1 className="qw-big small">Every mountain began as sediment: <i>log your first net-worth snapshot</i></h1>
              <Seed m={m} />
            </>
          )}
        </div>
        <aside className="qw-plaque" aria-label="The deadline, carved">
          <span className="qw-cap">Carved stone · No. {MISSION.year}</span>
          <p className="qw-plq-l">Full column · <time dateTime={MISSION.deadline}>{fmtDate(MISSION.deadline)}</time></p>
          <p className="qw-plq-b">{cd.days}</p>
          <p className="qw-plq-s">{cd.rest}</p>
        </aside>
      </section>

      <dl className="qw-readings">
        <div className={`qw-reading r-${pp.status}`}><dt>The curve</dt><dd><b>{pp.word}</b><small>{pp.detail}</small></dd></div>
        <div><dt>Required growth</dt><dd><b>{requiredGrowth == null ? '—' : pct(requiredGrowth)}</b><small>{growthPhrase(requiredGrowth)}</small></dd></div>
        <div><dt>The beds</dt><dd><b>{m.totals.done} of {m.totals.goals} sealed</b><small>{m.totals.open} still being laid down</small></dd></div>
      </dl>

      <StrataColumn m={m} />

      <h2 className="qw-h2"><span>The beds</span><i>three processes, one landscape</i></h2>
      <div className="qw-beds">
        {Object.entries(BASIN).map(([k, b]) => {
          const c = categories[k]
          return (
            <button key={k} type="button" className={`qw-bed b-${k}`} onClick={() => go(k)}>
              <span className="qw-cap">{k === 'learn' ? 'Learn' : k === 'apply' ? 'Apply' : 'Side quests'}</span>
              <strong>{b.word}</strong>
              <span className="qw-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={c.avgProgress} aria-label={`${b.word} average progress ${c.avgProgress}%`}><i style={{ width: `${c.avgProgress}%` }} /></span>
              <span className="qw-bed-n">{c.avgProgress}% laid · {c.open} working · {c.done} sealed</span>
            </button>
          )
        })}
      </div>

      <h2 className="qw-h2"><span>Next to weather</span><i>due soonest, then furthest along</i></h2>
      {upNext.length === 0 ? <p className="qw-quiet">Nothing is waiting. Deposit a goal in one of the beds.</p> : (
        <ul className="qw-goals">
          {upNext.map((g) => (
            <li key={g.id} className="qw-goal next">
              <div className="qw-grow">
                <button type="button" className="qw-gtitle" onClick={() => go(g.category, g)}>{g.title}</button>
                <div className="qw-gmeta">
                  <span className="qw-bedtag">{BASIN[g.category].word}</span>
                  <span className="qw-prog" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={g.progress} aria-label={`${g.title} progress`}><i style={{ width: `${g.progress}%` }} /></span>
                  <b>{g.progress}%</b>
                  {g.due && <span className="qw-due">Due {fmtDate(g.due)}</span>}
                </div>
              </div>
              <button type="button" className="qw-seal" aria-label={`Seal in stone: ${g.title}`} onClick={(e) => onSeal(g, e)}>Seal it</button>
            </li>
          ))}
        </ul>
      )}

      <button type="button" className="qw-fignote" onClick={onFossil} aria-label="A curious fossil, half-exposed. Tap to brush it off.">
        <span className="qw-fossil-slot">{taps > 0 ? <Fossil k="trilobite" size={20} /> : <span className="qw-dustbit" aria-hidden="true" />}</span>
        <span><b>Fig. 9</b> — something is buried here. {taps > 0 ? 'Brush it again…' : 'Tap to brush it off.'}</span>
      </button>
    </>
  )
}

/* The wealth view: the ledger of core samples, the log-scale chart, the table. */
function CoreView({ m }) {
  const [date, setDate] = useState(today()), [amount, setAmount] = useState(''), [note, setNote] = useState('')
  const ok = amount !== '' && Number.isFinite(+amount) && +amount >= 0 && date
  const submit = (e) => { e.preventDefault(); if (ok) m.snap.add({ date, amount: +amount, ...(note.trim() ? { note: note.trim() } : {}) }).then(() => { setAmount(''); setNote('') }) }
  const rows = m.snaps.map((s, i) => ({ ...s, no: i + 1, growth: i ? growthSince(m.snaps[i - 1].amount, s.amount) : null })).reverse()
  const del = (s) => { if (confirm(`Remove the ${fmtDate(s.date)} core sample from the ledger?`)) m.snap.remove(s.id) }
  return (
    <>
      <header className="qw-bhead"><p className="qw-eyebrow">Wealth · the core log</p><h1>The Core</h1><p className="qw-sub"><i>Each snapshot is a sample pulled from the column: what the rock was worth the day it was taken.</i></p></header>
      <form className="qw-add" onSubmit={submit}>
        <label className="qw-f"><span>Sample date</span><input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Snapshot date" /></label>
        <label className="qw-f"><span>Net worth</span><input type="number" inputMode="decimal" min="0" step="any" value={amount} onChange={(e) => setAmount(e.target.value)} aria-label="Net worth amount" placeholder="e.g. 340000" /></label>
        <label className="qw-f grow"><span>Note (optional)</span><input value={note} onChange={(e) => setNote(e.target.value)} aria-label="Note" placeholder="A bonus, a good year" /></label>
        <button className="qw-btn primary" disabled={!ok}><Ic n="plus" />Take sample</button>
      </form>
      <section className="qw-chartbox" aria-label="Net worth trajectory"><WealthChart snaps={m.snaps} /></section>
      <h2 className="qw-h2"><span>The ledger</span><i>newest first</i></h2>
      {rows.length === 0 ? <p className="qw-quiet">The ledger is bare rock. Take the first core sample above.</p> : (
        <div className="qw-tablewrap">
          <table className="qw-table">
            <thead><tr><th scope="col">Sample</th><th scope="col">Date</th><th scope="col" className="r">Net worth</th><th scope="col" className="r">Since last</th><th scope="col">Note</th><th scope="col"><span className="sr">Remove</span></th></tr></thead>
            <tbody>
              {rows.map((s) => (
                <tr key={s.id}>
                  <td data-l="Sample" className="no">No. {String(s.no).padStart(3, '0')}</td>
                  <td data-l="Date">{fmtDate(s.date)}</td>
                  <td data-l="Net worth" className="r amt">{money(s.amount, false)}</td>
                  <td data-l="Since last" className="r">{s.growth == null ? '·' : `${s.growth >= 0 ? '+' : '−'}${Math.abs(s.growth * 100).toFixed(1)}%`}</td>
                  <td data-l="Note" className="note">{s.note || ''}</td>
                  <td className="x"><button type="button" className="qw-xbtn" aria-label={`Delete snapshot ${fmtDate(s.date)}`} onClick={() => del(s)}><Ic n="trash" /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  )
}

const reduced = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches

export default function Qwen({ m }) {
  const [view, setView] = useState('dig'), [filter, setFilter] = useState('active'), [openId, setOpenId] = useState(null)
  const [stamp, setStamp] = useState(null), [say, setSay] = useState(''), [taps, setTaps] = useState(0), [awake, setAwake] = useState(0)

  useEffect(() => { if (!stamp) return; const t = setTimeout(() => setStamp(null), 1100); return () => clearTimeout(t) }, [stamp])
  useEffect(() => { if (!awake) return; const t = setTimeout(() => { setAwake(0); setTaps(0) }, 5200); return () => clearTimeout(t) }, [awake])
  useEffect(() => {
    if (!openId) return
    const key = (e) => { if (e.key === 'Escape') { setOpenId(null); document.getElementById(`qw-t-${openId}`)?.focus() } }
    addEventListener('keydown', key); return () => removeEventListener('keydown', key)
  }, [openId])

  const seal = async (g, e) => {
    const rect = e.currentTarget?.getBoundingClientRect()
    const r = await m.goal.toggle(g)
    if (!r) return
    setSay(r.done ? `${g.title} is sealed in stone.` : `${g.title} reopened; the sediment is loose again.`)
    if (r.done && rect && !reduced()) setStamp({ k: Date.now(), x: rect.left, y: rect.top })
  }
  const fossil = () => {
    const n = taps + 1
    if (n >= EGG_TAPS) { setAwake(Date.now()); setTaps(0); setSay('A trilobite wakes after half a billion years of patience. One tap at a time.') }
    else setTaps(n)
  }
  const dust = useMemo(() => DUST.map((f, i) => <i key={i} style={{ left: `${f.x}%`, width: f.s, height: f.s, animationDuration: `${f.d}s`, animationDelay: `${f.dl}s` }} />), [])

  if (!m.loaded) return <div className="skin-qwen"><p className="qw-quiet" style={{ padding: 48 }}>Boring the core…</p></div>
  return (
    <div className="skin-qwen">
      {!reduced() && <div className="qw-dust" aria-hidden="true">{dust}</div>}
      <div className="qw-wrap">
        <header className="qw-top">
          <div className="qw-brand">
            <svg width="26" height="30" viewBox="0 0 26 30" fill="none" stroke="currentColor" strokeWidth="1.300" strokeLinecap="round" aria-hidden="true"><path d="M3 5h20M3 11h20M3 17h20M3 23h20M6 5v20M20 5v20" opacity=".55" /><path d="M3 11h20M3 17h20" /></svg>
            <div><span className="qw-cap">{MISSION.name}</span><span className="qw-brand-t">Deep <i>Time</i></span></div>
          </div>
          <nav aria-label="Deep Time sections">
            {NAV.map(([k, l]) => <button key={k} type="button" className={view === k ? 'on' : ''} aria-current={view === k ? 'page' : undefined} onClick={() => { setView(k); setOpenId(null) }}>{l}</button>)}
          </nav>
        </header>
        {m.error && <div className="qw-err" role="alert">{m.error}<button type="button" className="qw-btn" onClick={m.clearError}>Dismiss</button></div>}
        <main className="qw-page" key={view}>
          {view === 'dig' && <Dashboard m={m} go={(v, g) => { setView(v); if (g) { setFilter(g.done ? 'sealed' : 'active'); setOpenId(g.id) } }} onSeal={seal} onFossil={fossil} taps={taps} />}
          {BASIN[view] && <BedView m={m} cat={view} filter={filter} setFilter={setFilter} openId={openId} setOpenId={setOpenId} onSeal={seal} />}
          {view === 'survey' && <SurveyView m={m} go={(v, g) => { setView(v); if (g) { setFilter(g.done ? 'sealed' : 'active'); setOpenId(g.id) } }} />}
          {view === 'core' && <CoreView m={m} />}
          {view === 'archive' && <Books m={m} labels={BOOK_LABELS} />}
        </main>
      </div>
      <div className="sr" role="status" aria-live="polite">{say}</div>
      {stamp && (
        <div className="qw-stamp" aria-hidden="true" style={{ left: stamp.x, top: stamp.y }} key={stamp.k}>
          <b>SEALED IN STONE</b>
        </div>
      )}
      {awake > 0 && (
        <div className="qw-wake" key={awake} aria-hidden="true">
          <p className="qw-wakemsg"><Fossil k="trilobite" size={22} /> The trilobite has woken. It has outlasted five mass extinctions and it is <i>still</i> patient.</p>
          <div className="qw-scuttler"><Fossil k="trilobite" size={34} /></div>
        </div>
      )}
    </div>
  )
}