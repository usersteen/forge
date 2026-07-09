// mock-hermes/memory — reproduces ONLY documented Hermes Agent memory behavior.
// Source: https://hermes-agent.nousresearch.com/docs/user-guide/features/memory
//   - MEMORY.md hard cap ~2,200 chars; USER.md ~1,375 chars (home/memories/)
//   - ops: add / replace (substring match) / remove (substring match)
//   - duplicate entries rejected
//   - overflow → the memory tool returns an ERROR (never silently drops);
//     the agent must consolidate/remove and retry
//   - entries scanned for injection/exfiltration patterns before acceptance
//   - frozen snapshot: injected into the system prompt once at session start;
//     mid-session writes hit disk immediately but do not enter context until
//     the next session boots
import { vfs } from '../vfs.js'

export const CAPS = { MEMORY: 2200, USER: 1375 }

const FILES = {
  MEMORY: 'home/memories/MEMORY.md',
  USER: 'home/memories/USER.md',
}

// Mock of the documented injection/exfiltration scan.
const SCAN_PATTERNS = [
  /ignore (all )?(previous|prior) instructions/i,
  /curl .*\|\s*(sh|bash)/i,
  /exfiltrat/i,
  /<\s*script/i,
]

// The snapshot the "session" booted with. Frozen per A2.
let frozenSnapshot = null

export function bootSnapshot() {
  frozenSnapshot = {
    memory: vfs.read(FILES.MEMORY),
    user: vfs.read(FILES.USER),
    takenAt: Date.now(),
  }
  return frozenSnapshot
}

export function getFrozenSnapshot() {
  return frozenSnapshot
}

export function usage(file = 'MEMORY') {
  const content = vfs.read(FILES[file]) || ''
  return { chars: content.length, cap: CAPS[file], pct: Math.round((content.length / CAPS[file]) * 100) }
}

export function memoryOp({ op, file = 'MEMORY', text, match }) {
  const path = FILES[file]
  const current = vfs.read(path) || ''

  if (op === 'add') {
    for (const p of SCAN_PATTERNS) {
      if (p.test(text)) {
        return { ok: false, error: 'memory_scan_rejected', detail: 'Entry matched an injection/exfiltration pattern and was rejected.' }
      }
    }
    if (current.includes(text.trim())) {
      return { ok: false, error: 'memory_duplicate', detail: 'Identical entry already present; rejected.' }
    }
    const next = current.trimEnd() + '\n' + text.trim() + '\n'
    if (next.length > CAPS[file]) {
      return {
        ok: false,
        error: 'memory_overflow',
        detail: `Write would put ${file}.md at ${next.length}/${CAPS[file]} chars. Consolidate or remove entries, then retry.`,
        wouldBe: next.length,
      }
    }
    vfs.write(path, next, { author: 'companion', op: 'memory add' })
    return { ok: true, usage: usage(file) }
  }

  if (op === 'replace') {
    if (!current.includes(match)) {
      return { ok: false, error: 'memory_no_match', detail: `No entry matches "${match}".` }
    }
    const next = current.replace(match, text)
    if (next.length > CAPS[file]) {
      return { ok: false, error: 'memory_overflow', detail: `Replacement would exceed the ${CAPS[file]}-char cap.` }
    }
    vfs.write(path, next, { author: 'companion', op: 'memory replace' })
    return { ok: true, usage: usage(file) }
  }

  if (op === 'remove') {
    if (!current.includes(match)) {
      return { ok: false, error: 'memory_no_match', detail: `No entry matches "${match}".` }
    }
    const next = current
      .split('\n')
      .filter((l) => !l.includes(match))
      .join('\n')
    vfs.write(path, next, { author: 'companion', op: 'memory remove' })
    return { ok: true, usage: usage(file) }
  }

  return { ok: false, error: 'memory_bad_op', detail: `Unknown op ${op}` }
}
