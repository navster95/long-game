import { CATEGORIES } from '../../derive.js'

// Form state for a goal ("stone"). Progress stays a string while typing; stoneBody() cleans it up.
export const BLANK = { title: '', category: 'learn', progress: 0, due: '', notes: '' }
export const fromGoal = (g) => ({ title: g.title, category: g.category, progress: g.progress, due: g.due || '', notes: g.notes || '' })
const clamp = (n) => Math.min(100, Math.max(0, Math.round(Number(n) || 0)))
export const stoneBody = (v) => ({ title: v.title.trim(), category: v.category, progress: clamp(v.progress), due: v.due || null, notes: v.notes.trim() })

export function StoneFields({ v, set, id }) {
  const put = (k) => (e) => set({ ...v, [k]: e.target.value })
  return (
    <div className="hk-fields">
      <label className="hk-f wide">
        <span>Name of the stone</span>
        <input id={`${id}-title`} type="text" value={v.title} onChange={put('title')} maxLength={200} autoComplete="off" />
      </label>
      <label className="hk-f">
        <span>Quarry</span>
        <select id={`${id}-cat`} value={v.category} onChange={put('category')}>
          {Object.entries(CATEGORIES).map(([k, c]) => <option key={k} value={k}>{c.label}</option>)}
        </select>
      </label>
      <label className="hk-f">
        <span>Due</span>
        <input id={`${id}-due`} type="date" value={v.due} onChange={put('due')} />
      </label>
      <div className="hk-f wide hk-progress">
        <label htmlFor={`${id}-pct`}><span>Progress, percent</span></label>
        <div className="hk-progress-row">
          <input id={`${id}-pct`} type="number" min="0" max="100" step="1" inputMode="numeric" value={v.progress} onChange={put('progress')} />
          <input type="range" min="0" max="100" step="1" value={clamp(v.progress)} aria-label="Progress slider" onChange={put('progress')} />
        </div>
      </div>
      <label className="hk-f wide">
        <span>Notes</span>
        <textarea id={`${id}-notes`} rows="2" maxLength={2000} value={v.notes} onChange={put('notes')} />
      </label>
    </div>
  )
}
