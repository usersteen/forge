// mock-hermes/acp — event shapes and permission semantics mirror the documented
// ACP integration (Hermes = server over stdio JSON-RPC; we are the client).
// Sources: https://hermes-agent.nousresearch.com/docs/user-guide/features/acp
//          https://hermes-agent.nousresearch.com/docs/developer-guide/acp-internals
//   - session ops: new / load / resume / fork
//   - streaming: session_update events (thinking chunks, message chunks,
//     tool_call / tool_result activity, plan updates)
//   - permission bridge: allow_once → "once", allow_always → "always",
//     reject → "deny"; TIMEOUTS AND BRIDGE FAILURES DENY BY DEFAULT
//   - ACP does NOT carry the skills-approval flow (that is a file surface),
//     and excludes messaging/cron — which is why CompanionPort has two channels.

export const PERMISSION_TIMEOUT_MS = 60_000

export function sessionUpdate(sessionId, kind, payload) {
  return { type: 'session_update', sessionId, kind, ...payload, ts: Date.now() }
}

// Creates a permission request whose unanswered fate is denial (documented).
export function makePermissionRequest({ sessionId, title, detail, category }, resolve) {
  const req = {
    type: 'request_permission',
    id: 'perm-' + Math.random().toString(36).slice(2, 8),
    sessionId,
    title,
    detail,
    category,
    options: ['once', 'always', 'deny'],
    expiresAt: Date.now() + PERMISSION_TIMEOUT_MS,
  }
  const timer = setTimeout(() => resolve('deny', { timedOut: true }), PERMISSION_TIMEOUT_MS)
  req.answer = (choice) => {
    clearTimeout(timer)
    resolve(choice, { timedOut: false })
  }
  return req
}
