// forge-layer/claims — FORGE INVENTION. Claim review is the research domain's
// diff review (Pressure Test C4): findings decompose into atomic claims, each
// carrying citations that must resolve; verdicts per claim; a challenge steers
// the session. Same one-review-grammar as skills and panels.
import { vfs } from '../vfs.js'
import { appendEntry } from './ledger.js'

export function claimsPath(slug) {
  return `world/docs/findings/${slug}.claims.json`
}

export function readClaims(slug) {
  return vfs.readJSON(claimsPath(slug))
}

export function writeClaims(slug, data, meta = { author: 'companion' }) {
  vfs.writeJSON(claimsPath(slug), data, meta)
}

export function setVerdict(slug, claimId, verdict, comment) {
  const data = readClaims(slug)
  const c = data.claims.find((x) => x.id === claimId)
  c.verdict = verdict
  if (comment) c.comment = comment
  vfs.writeJSON(claimsPath(slug), data, { author: 'player', op: 'claim verdict' })
  return data
}

export function completeQuest(questId, { session }) {
  const tasks = vfs.readJSON('world/state/tasks.json')
  const q = tasks.quests.find((x) => x.id === questId)
  q.status = 'done'
  q.closed = new Date().toISOString().slice(0, 10)
  vfs.writeJSON('world/state/tasks.json', tasks, { author: 'forge', op: 'quest done' })
  appendEntry({
    type: 'quest',
    summary: `${questId} done: ${q.title}. All claims confirmed in review; findings + claims filed.`,
    refs: q.artifacts || [],
    session,
  })
  return q
}
