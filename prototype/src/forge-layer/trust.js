// forge-layer/trust — FORGE INVENTION. Hermes's permission vocabulary is
// exactly once/always/deny per request (see mock-hermes/acp). The trust
// ledger consumes those answers and turns them into per-category, revocable,
// visible autonomy grants. It does not exist below the CompanionPort seam.
import { vfs } from '../vfs.js'
import { appendEntry } from './ledger.js'

const PATH = 'world/state/trust.json'

export function getTrust() {
  return vfs.readJSON(PATH)
}

export function isGranted(category) {
  return !!getTrust().categories[category]?.granted
}

// Record an approval; returns true when the threshold is newly reached.
export function recordApproval(category, { session, answer }) {
  const t = getTrust()
  const c = t.categories[category]
  c.approvals += 1
  c.history.push({ ts: new Date().toISOString(), session, answer })
  vfs.writeJSON(PATH, t, { author: 'forge', op: 'trust approval' })
  appendEntry({
    type: 'trust',
    summary: `${category} approval ${c.approvals}/${c.threshold} (${session}, answer: ${answer}).`,
    refs: [PATH],
    session,
  })
  return !c.granted && c.approvals >= c.threshold
}

export function grant(category, { session }) {
  const t = getTrust()
  const c = t.categories[category]
  c.granted = true
  c.grantedAt = new Date().toISOString()
  c.history.push({ ts: c.grantedAt, session, answer: 'grant' })
  vfs.writeJSON(PATH, t, { author: 'player', op: 'trust grant' })
  appendEntry({
    type: 'trust',
    summary: `${category} GRANTED by player after ${c.approvals} approvals. Companion may ${c.label.toLowerCase()} without asking. Revocable.`,
    refs: [PATH],
    session,
  })
}

export function declineGrant(category, { session }) {
  appendEntry({
    type: 'trust',
    summary: `${category} unlock offered at threshold and declined by player; per-request approvals continue.`,
    refs: [PATH],
    session,
  })
}
