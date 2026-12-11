// Pure helpers for the Books section: area validation, area colors, reorder math. No React, no fetch.

export const MAX_AREAS = 6
export const areaKey = (a) => a.toLowerCase()

// Server-side and form-side validation. Returns { value } (trimmed, deduped case-insensitively, first spelling kept) or { error }.
export function cleanAreas(v) {
  if (!Array.isArray(v) || v.length > MAX_AREAS) return { error: `areas must be a list of up to ${MAX_AREAS} labels` }
  const seen = new Set(), value = []
  for (const a of v) {
    if (typeof a !== 'string' || a.trim().length < 1 || a.trim().length > 30) return { error: 'each area must be 1 to 30 characters' }
    const t = a.trim()
    if (!seen.has(areaKey(t))) { seen.add(areaKey(t)); value.push(t) }
  }
  return { value }
}

// Add comma-separated text to a list of areas: trims, caps each at 30 chars and the list at MAX_AREAS, skips case-insensitive duplicates.
export function mergeAreas(list, text) {
  const out = [...list]
  for (const p of text.split(',')) {
    const t = p.trim().slice(0, 30)
    if (t && out.length < MAX_AREAS && !out.some((a) => areaKey(a) === areaKey(t))) out.push(t)
  }
  return out
}

// Slots 0..5 map to the --books-c0..5 CSS colors (see books.css); anything past the sixth area gets GRAY.
// Order is first appearance scanning books by id (creation order), NOT queue order, so colors do not shuffle when you reorder.
export const GRAY = 6
export function areaColors(books) {
  const out = {}
  let next = 0
  for (const b of [...books].sort((a, b) => a.id - b.id)) {
    for (const a of b.areas) if (!(areaKey(a) in out)) out[areaKey(a)] = Math.min(next++, GRAY)
  }
  return out
}

// Area filter chips: [{ name, count }] sorted by first appearance (same order as the colors).
export function areaCounts(books) {
  const m = new Map()
  for (const b of [...books].sort((a, b) => a.id - b.id)) {
    for (const a of b.areas) { const k = areaKey(a); m.set(k, { name: m.get(k)?.name ?? a, count: (m.get(k)?.count ?? 0) + 1 }) }
  }
  return [...m.values()]
}

// Reorder `id` within `all` (full queue of ids) so it sits at index `to` of the visible list with `id` removed.
// With no filter pass visible = all. The book lands immediately before the visible neighbor now at `to`,
// or immediately after the last visible neighbor when `to` is past the end.
export function reorder(all, visible, id, to) {
  const vis = visible.filter((x) => x !== id)
  const rest = all.filter((x) => x !== id)
  if (!vis.length) return all
  const t = Math.max(0, Math.min(to, vis.length))
  const at = t < vis.length ? rest.indexOf(vis[t]) : rest.indexOf(vis[vis.length - 1]) + 1
  return [...rest.slice(0, at), id, ...rest.slice(at)]
}

// Keyboard move: one step among the visible books. Returns the new full order, or null at the edge.
export function step(all, visible, id, dir) {
  const i = visible.indexOf(id), j = i + dir
  if (i < 0 || j < 0 || j >= visible.length) return null
  return reorder(all, visible, id, j)
}

// Pointer to drop index: how many other rows have their vertical midpoint above y. mids = midpoints of the rows excluding the dragged one.
export const dropIndex = (mids, y) => mids.filter((m) => m < y).length

export const sameOrder = (a, b) => a.length === b.length && a.every((x, i) => x === b[i])
