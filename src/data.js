import { useCallback, useEffect, useMemo, useState } from 'react'
import { deriveMission } from './derive.js'

async function api(path, { body, ...opts } = {}) {
  const r = await fetch(`/api${path}`, { ...opts, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) })
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `Request failed (${r.status})`)
  return r.status === 204 ? null : r.json()
}

const bySnapshot = (a, b) => a.date.localeCompare(b.date) || a.id - b.id

// The single data source for every skin. See deriveMission() in derive.js for the derived fields.
export function useMission() {
  const [goals, setGoals] = useState([])
  const [snaps, setSnaps] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')

  // Every mutation resolves to the saved row (null for deletes), or undefined if it failed (and sets `error`).
  const run = useCallback((p) => p.catch((e) => { setError(e.message) }), [])
  useEffect(() => {
    run(Promise.all([api('/goals'), api('/snapshots')]).then(([g, s]) => { setGoals(g); setSnaps(s); setLoaded(true) }))
  }, [run])

  const goal = useMemo(() => {
    const patch = (id, body) => run(api(`/goals/${id}`, { method: 'PATCH', body }).then((r) => { setGoals((gs) => gs.map((x) => (x.id === id ? r : x))); return r }))
    return {
      add: (g) => run(api('/goals', { method: 'POST', body: g }).then((r) => { setGoals((gs) => [r, ...gs]); return r })),
      patch,
      // Done sets progress 100; undoing a 100% goal drops it to 90 so it does not instantly re-complete.
      toggle: (g) => patch(g.id, g.done ? { done: false, progress: g.progress === 100 ? 90 : g.progress } : { done: true, progress: 100 }),
      remove: (id) => run(api(`/goals/${id}`, { method: 'DELETE' }).then(() => { setGoals((gs) => gs.filter((x) => x.id !== id)); return null })),
    }
  }, [run])
  const snap = useMemo(() => ({
    add: (s) => run(api('/snapshots', { method: 'POST', body: s }).then((r) => { setSnaps((ss) => [...ss, r].sort(bySnapshot)); return r })),
    remove: (id) => run(api(`/snapshots/${id}`, { method: 'DELETE' }).then(() => { setSnaps((ss) => ss.filter((x) => x.id !== id)); return null })),
  }), [run])

  const derived = useMemo(() => deriveMission(goals, snaps), [goals, snaps])
  return { loaded, error, clearError: () => setError(''), goals, snaps, goal, snap, ...derived }
}
