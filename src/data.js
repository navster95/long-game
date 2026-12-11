import { useCallback, useEffect, useMemo, useState } from 'react'
import { deriveMission } from './derive.js'

async function api(path, { body, ...opts } = {}) {
  const r = await fetch(`/api${path}`, { ...opts, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) })
  if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || `Request failed (${r.status})`)
  return r.status === 204 ? null : r.json()
}

const byQueue = (a, b) => a.done - b.done || a.position - b.position || a.id - b.id
const bySnapshot = (a, b) => a.date.localeCompare(b.date) || a.id - b.id

// The single data source for every skin. See deriveMission() in derive.js for the derived fields.
export function useMission() {
  const [goals, setGoals] = useState([])
  const [snaps, setSnaps] = useState([])
  const [books, setBooks] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [error, setError] = useState('')

  // Every mutation resolves to the saved row (null for deletes), or undefined if it failed (and sets `error`).
  const run = useCallback((p) => p.catch((e) => { setError(e.message) }), [])
  useEffect(() => {
    run(Promise.all([api('/goals'), api('/snapshots'), api('/books')]).then(([g, s, b]) => { setGoals(g); setSnaps(s); setBooks(b); setLoaded(true) }))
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

  // books: reading queue (unfinished by position, then finished). `book.reorder(ids)` takes the full new order of unfinished books.
  const book = useMemo(() => {
    const put = (r) => setBooks((bs) => [...bs.filter((x) => x.id !== r.id), r].sort(byQueue))
    const patch = (id, body) => run(api(`/books/${id}`, { method: 'PATCH', body }).then((r) => { put(r); return r }))
    return {
      add: (b) => run(api('/books', { method: 'POST', body: b }).then((r) => { put(r); return r })),
      update: patch,
      toggle: (b) => patch(b.id, { done: !b.done }), // un-finishing sends the book to the end of the queue
      remove: (id) => run(api(`/books/${id}`, { method: 'DELETE' }).then(() => { setBooks((bs) => bs.filter((x) => x.id !== id)); return null })),
      // Optimistic: shows the new order at once, restores the old one and sets `error` if the save fails.
      reorder: (ids) => {
        let before
        setBooks((bs) => { before = bs; return bs.map((x) => (x.done ? x : { ...x, position: ids.indexOf(x.id) + 1 })).sort(byQueue) })
        return run(api('/books/order', { method: 'PUT', body: { ids } }).then(setBooks, (e) => { setBooks(before); throw e }))
      },
    }
  }, [run])

  const derived = useMemo(() => deriveMission(goals, snaps), [goals, snaps])
  return { loaded, error, clearError: () => setError(''), goals, snaps, books, goal, snap, book, ...derived }
}
