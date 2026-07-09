// forge-layer/ledger — FORGE INVENTION. The world volume's append-only journal.
// Hermes has no equivalent; its session history lives in state.db (see
// mock-hermes/sessions). The ledger is the spine binding world and companion
// deltas into one record.
import { vfs } from '../vfs.js'
import { parseJsonl } from '../util.js'

const CURRENT = 'world/ledger/2026-07.jsonl'

export function allEntries() {
  return vfs
    .list('world/ledger/')
    .flatMap((p) => parseJsonl(vfs.read(p)))
    .sort((a, b) => (a.id < b.id ? -1 : 1))
}

export function lastEntry() {
  const all = allEntries()
  return all[all.length - 1]
}

export function appendEntry({ type, summary, refs = [], session }) {
  const last = lastEntry()
  const n = last ? parseInt(last.id.slice(3), 10) + 1 : 1
  const entry = {
    id: 'lg-' + n,
    ts: new Date().toISOString(),
    type,
    summary,
    refs,
    ...(session ? { session } : {}),
  }
  vfs.appendLine(CURRENT, JSON.stringify(entry), { author: 'forge' })
  return entry
}
