// CompanionPort — the seam (Pressure Test Part B §3). Two channels, sized to
// what is documented:
//   Channel 1 mirrors ACP (Hermes = server, we = client): session ops, streamed
//   session_update events, permission requests with once/always/deny and
//   timeout→deny. A real integration replaces the scripted mock behind these
//   same calls with a stdio JSON-RPC client — pending the non-editor-client
//   spike (quest q-05).
//   Channel 2 mirrors the documented file surfaces of $HERMES_HOME: soul,
//   memory (caps + errors), skills (pending diff/approve), session search.
//   Skill approval is deliberately NOT on channel 1 — ACP doesn't carry it.
// The UI talks only to this object; nothing above it knows the mock exists.
import * as memory from '../mock-hermes/memory.js'
import * as skills from '../mock-hermes/skills.js'
import * as soul from '../mock-hermes/soul.js'
import * as sessions from '../mock-hermes/sessions.js'
import { makePermissionRequest } from '../mock-hermes/acp.js'

const updateListeners = new Set()
const permissionListeners = new Set()

export const port = {
  // ---- Channel 1: ACP-shaped ----
  onSessionUpdate(cb) {
    updateListeners.add(cb)
    return () => updateListeners.delete(cb)
  },
  onPermissionRequest(cb) {
    permissionListeners.add(cb)
    return () => permissionListeners.delete(cb)
  },
  async prompt(sessionId, text) {
    const script = await import('./script.js')
    script.handlePrompt(sessionId, text)
  },
  cancel(sessionId) {
    // Scripted mock: no-op beyond an event.
    emit({ type: 'session_update', sessionId, kind: 'cancelled', ts: Date.now() })
  },

  // ---- Channel 2: $HERMES_HOME file surfaces ----
  home: {
    soul: () => soul.readSoul(),
    memory: {
      read: () => ({ memory: memory.usage('MEMORY'), user: memory.usage('USER') }),
      op: (op) => memory.memoryOp(op),
    },
    skills: {
      list: skills.skillsList,
      view: skills.skillView,
      pending: skills.pendingSkills,
      diff: skills.pendingDiff,
      approve: skills.approvePending,
      deny: skills.denyPending,
      bundledManifest: skills.bundledManifest,
    },
    sessionsSearch: sessions.sessionSearch,
  },
}

// ---- internals used by the scripted mock ----
export function emit(event) {
  for (const cb of updateListeners) cb(event)
}

export function requestPermission({ sessionId, title, detail, category }) {
  return new Promise((resolveAnswer) => {
    const req = makePermissionRequest({ sessionId, title, detail, category }, (choice, meta) =>
      resolveAnswer({ choice, ...meta })
    )
    for (const cb of permissionListeners) cb(req)
  })
}
