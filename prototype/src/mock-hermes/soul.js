// mock-hermes/soul — reproduces ONLY documented SOUL.md behavior.
// Source: https://hermes-agent.nousresearch.com/docs/user-guide/features/personality
//   - SOUL.md is "slot #1 of the system prompt", replacing the default identity
//   - loaded ONLY from $HERMES_HOME (home/SOUL.md here) — never from the cwd
//   - /personality overlays are session-scoped toggles; they never modify the file
//   - Hermes has NO soul versioning, NO edit-approval gate, NO documented
//     self-editing of SOUL.md — anything like that in this prototype lives in
//     forge-layer (soul-versions.json), not here.
import { vfs } from '../vfs.js'

export function readSoul() {
  return vfs.read('home/SOUL.md')
}

export function soulLines() {
  const s = readSoul() || ''
  return s.trimEnd().split('\n').length
}

// Session-scoped overlay state (never persisted — per docs).
let overlay = null
export function setOverlay(name) {
  overlay = name
}
export function getOverlay() {
  return overlay
}
