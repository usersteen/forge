// mock-hermes/sessions — reproduces ONLY documented session-store behavior.
// Source: https://hermes-agent.nousresearch.com/docs/developer-guide/architecture
//         https://hermes-agent.nousresearch.com/docs/user-guide/features/memory
//   - sessions persist in SQLite (state.db) with parent/child lineage across
//     compressions and per-profile isolation (JSON stand-in here)
//   - session_search returns RAW message excerpts via FTS5 — never summaries
import { vfs } from '../vfs.js'

const DB = 'home/state.db.json'

export function allSessions() {
  return vfs.readJSON(DB).sessions
}

export function newSession({ id, parent = null }) {
  const db = vfs.readJSON(DB)
  db.sessions.push({ id, parent, platform: 'acp', startedAt: new Date().toISOString(), messages: [] })
  vfs.writeJSON(DB, db, { author: 'companion', op: 'session create' })
  return id
}

export function appendMessage(sessionId, role, text) {
  const db = vfs.readJSON(DB)
  const s = db.sessions.find((x) => x.id === sessionId)
  if (!s) return
  s.messages.push({ role, ts: new Date().toISOString(), text })
  vfs.writeJSON(DB, db, { author: 'companion', op: 'session append' })
}

export function endSession(sessionId) {
  const db = vfs.readJSON(DB)
  const s = db.sessions.find((x) => x.id === sessionId)
  if (!s) return
  s.endedAt = new Date().toISOString()
  vfs.writeJSON(DB, db, { author: 'companion', op: 'session close' })
}

// FTS5 stand-in: substring match, raw excerpts back.
export function sessionSearch(query) {
  const q = query.toLowerCase()
  const hits = []
  for (const s of allSessions()) {
    for (const m of s.messages) {
      if (m.text.toLowerCase().includes(q)) {
        hits.push({ session: s.id, role: m.role, ts: m.ts, excerpt: m.text })
      }
    }
  }
  return hits
}
