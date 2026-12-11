import { DatabaseSync } from 'node:sqlite'
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { validateMission } from './src/mission.js'
import { cleanAreas } from './src/books.js'

const dir = join(import.meta.dirname, 'data')
mkdirSync(dir, { recursive: true })
const db = new DatabaseSync(process.env.MISSION_DB || join(dir, 'long-game.db'))
const NOW = `(strftime('%Y-%m-%dT%H:%M:%fZ','now'))`
db.exec(`
  create table if not exists goals (
    id integer primary key,
    title text not null,
    category text not null check (category in ('learn','apply','side')),
    notes text not null default '',
    progress integer not null default 0 check (progress between 0 and 100),
    done integer not null default 0,
    due text,
    done_at text,
    created_at text not null default ${NOW},
    updated_at text not null default ${NOW}
  );
  create table if not exists books (
    id integer primary key,
    title text not null,
    author text not null default '',
    areas text not null default '[]',
    notes text not null default '',
    position real not null,
    done integer not null default 0,
    done_at text,
    created_at text not null default ${NOW},
    updated_at text not null default ${NOW}
  );
  create table if not exists snapshots (
    id integer primary key,
    date text not null,
    amount real not null,
    note text not null default ''
  );
  create table if not exists settings (
    id integer primary key check (id = 1),
    name text not null,
    target real not null,
    deadline text not null,
    currency text not null,
    updated_at text not null default ${NOW}
  );
`)

const bad = (msg) => Object.assign(new Error(msg), { status: 400 })
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(new Date(s))
const str = (v, name, max) => {
  if (typeof v !== 'string' || v.length > max) throw bad(`${name} must be text up to ${max} chars`)
  return v.trim()
}

// Returns only whitelisted columns, so the keys are safe to put in SQL.
function goalFields(b, partial) {
  const f = {}
  if (!partial || 'title' in b) {
    if (b.title == null || (typeof b.title === 'string' && !b.title.trim())) throw bad('title is required')
    f.title = str(b.title, 'title', 200)
  }
  if (!partial || 'category' in b) {
    if (!['learn', 'apply', 'side'].includes(b.category)) throw bad('category must be learn, apply or side')
    f.category = b.category
  }
  if ('notes' in b) f.notes = str(b.notes, 'notes', 2000)
  if ('progress' in b) {
    if (!Number.isInteger(b.progress) || b.progress < 0 || b.progress > 100) throw bad('progress must be 0-100')
    f.progress = b.progress
  }
  if ('done' in b) {
    if (typeof b.done !== 'boolean') throw bad('done must be true or false')
    f.done = b.done ? 1 : 0
    f.done_at = b.done ? new Date().toISOString() : null
  }
  if ('due' in b) {
    if (b.due !== null && b.due !== '' && !isDate(b.due)) throw bad('due must be YYYY-MM-DD')
    f.due = b.due || null
  }
  return f
}

// Whitelisted columns only. `areas` is stored as a JSON array string.
function bookFields(b, partial) {
  const f = {}
  if (!partial || 'title' in b) {
    if (typeof b.title !== 'string' || !b.title.trim()) throw bad('title is required')
    f.title = str(b.title, 'title', 200)
  }
  if ('author' in b) f.author = str(b.author, 'author', 120)
  if ('areas' in b) {
    const r = cleanAreas(b.areas)
    if (r.error) throw bad(r.error)
    f.areas = JSON.stringify(r.value)
  }
  if ('notes' in b) f.notes = str(b.notes, 'notes', 2000)
  if ('done' in b) {
    if (typeof b.done !== 'boolean') throw bad('done must be true or false')
    f.done = b.done ? 1 : 0
    f.done_at = b.done ? new Date().toISOString() : null
  }
  return f
}
const bookOut = (r) => r && { ...r, areas: JSON.parse(r.areas) }
const nextPosition = () => db.prepare('select coalesce(max(position), 0) + 1 as p from books').get().p

async function booksApi(req, res, id) {
  if (!id && req.method === 'GET') return send(res, 200, db.prepare('select * from books order by done, position, id').all().map(bookOut))
  if (!id && req.method === 'POST') {
    const f = bookFields(await readBody(req), false)
    f.position = nextPosition()
    const keys = Object.keys(f)
    return send(res, 201, bookOut(db.prepare(`insert into books (${keys}) values (${keys.map(() => '?')}) returning *`).get(...Object.values(f))))
  }
  if (id === 'order' && req.method === 'PUT') {
    const { ids } = await readBody(req)
    const open = db.prepare('select id from books where done = 0').all().map((r) => r.id)
    if (!Array.isArray(ids) || ids.length !== open.length || new Set(ids).size !== ids.length || !ids.every((i) => open.includes(i))) throw bad('ids must be exactly the unfinished books')
    const set = db.prepare('update books set position = ? where id = ?')
    db.exec('begin')
    try { ids.forEach((i, k) => set.run(k + 1, i)); db.exec('commit') } catch (e) { db.exec('rollback'); throw e }
    return send(res, 200, db.prepare('select * from books order by done, position, id').all().map(bookOut))
  }
  const n = Number(id)
  if (!Number.isInteger(n)) return send(res, 404, { error: 'not found' })
  if (req.method === 'PATCH') {
    const f = bookFields(await readBody(req), true)
    f.updated_at = new Date().toISOString()
    if (f.done === 0) f.position = nextPosition() // un-finishing sends the book to the end of the queue
    const keys = Object.keys(f)
    const row = db.prepare(`update books set ${keys.map((k) => `${k} = ?`)} where id = ? returning *`).get(...Object.values(f), n)
    return row ? send(res, 200, bookOut(row)) : send(res, 404, { error: 'not found' })
  }
  if (req.method === 'DELETE') { db.prepare('delete from books where id = ?').run(n); return send(res, 204) }
  send(res, 405, { error: 'method not allowed' })
}

function snapshotFields(b) {
  if (!isDate(b.date)) throw bad('date must be YYYY-MM-DD')
  if (typeof b.amount !== 'number' || !Number.isFinite(b.amount)) throw bad('amount must be a number')
  return { date: b.date, amount: b.amount, note: str(b.note ?? '', 'note', 200) }
}

async function readBody(req) {
  let s = ''
  for await (const chunk of req) {
    s += chunk
    if (s.length > 100_000) throw bad('body too large')
  }
  try { return s ? JSON.parse(s) : {} } catch { throw bad('invalid JSON') }
}

const send = (res, code, data) => {
  res.statusCode = code
  res.setHeader('content-type', 'application/json')
  res.end(data === undefined ? '' : JSON.stringify(data))
}

const ORDER = { goals: `done, coalesce(due, '9999'), created_at desc`, snapshots: 'date, id' }

export async function api(req, res) {
  try {
    const [, table, id] = new URL(req.url, 'http://x').pathname.split('/')
    if (table === 'settings' && !id) {
      if (req.method === 'GET') return send(res, 200, db.prepare('select * from settings where id = 1').get() ?? null)
      if (req.method === 'PUT') {
        const { ok, value, errors } = validateMission(await readBody(req))
        if (!ok) return send(res, 400, { error: Object.values(errors)[0], errors })
        const row = db.prepare(`insert into settings (id, name, target, deadline, currency) values (1, ?, ?, ?, ?)
          on conflict (id) do update set name = excluded.name, target = excluded.target, deadline = excluded.deadline,
          currency = excluded.currency, updated_at = ${NOW} returning *`).get(value.name, value.target, value.deadline, value.currency)
        return send(res, 200, row)
      }
      return send(res, 405, { error: 'method not allowed' })
    }
    if (table === 'books') return await booksApi(req, res, id)
    if (!(table in ORDER)) return send(res, 404, { error: 'not found' })

    if (!id && req.method === 'GET') return send(res, 200, db.prepare(`select * from ${table} order by ${ORDER[table]}`).all())

    if (!id && req.method === 'POST') {
      const body = await readBody(req)
      const f = table === 'goals' ? goalFields(body, false) : snapshotFields(body)
      const keys = Object.keys(f)
      const row = db.prepare(`insert into ${table} (${keys}) values (${keys.map(() => '?')}) returning *`).get(...Object.values(f))
      return send(res, 201, row)
    }

    const n = Number(id)
    if (!Number.isInteger(n)) return send(res, 404, { error: 'not found' })

    if (req.method === 'PATCH' && table === 'goals') {
      const f = goalFields(await readBody(req), true)
      f.updated_at = new Date().toISOString()
      const keys = Object.keys(f)
      const row = db.prepare(`update goals set ${keys.map((k) => `${k} = ?`)} where id = ? returning *`).get(...Object.values(f), n)
      return row ? send(res, 200, row) : send(res, 404, { error: 'not found' })
    }

    if (req.method === 'DELETE') {
      db.prepare(`delete from ${table} where id = ?`).run(n)
      return send(res, 204)
    }

    send(res, 405, { error: 'method not allowed' })
  } catch (e) {
    send(res, e.status || 500, { error: e.message })
  }
}
