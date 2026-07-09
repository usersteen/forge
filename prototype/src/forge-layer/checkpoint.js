// forge-layer/checkpoint — FORGE INVENTION. Autosave: deterministic code runs
// the invariant battery over companion-written state (cross-author
// verification), then writes the manifest the NEXT boot will verify.
// Triggers at quest boundaries and session close, not just logout.
import { vfs } from '../vfs.js'
import { runChecks } from './checks.js'
import { appendEntry, lastEntry } from './ledger.js'
import { soulLines } from '../mock-hermes/soul.js'
import { usage } from '../mock-hermes/memory.js'
import { skillsList, pendingSkills } from '../mock-hermes/skills.js'

export function runCheckpoint({ trigger, session }) {
  const results = runChecks()
  const fails = results.filter((r) => r.status === 'fail')

  const entry = appendEntry({
    type: 'checkpoint',
    summary:
      fails.length === 0
        ? `Checkpoint clean (${trigger}). 0 discrepancies. Pairing fingerprints recorded.`
        : `Checkpoint ran with ${fails.length} discrepancy(ies): ${fails.map((f) => f.id).join(', ')} (${trigger}).`,
    refs: ['world/state/manifest.json'],
    session,
  })

  const tasks = vfs.readJSON('world/state/tasks.json')
  const manifest = {
    schema: 3,
    session,
    savedAt: new Date().toISOString(),
    trigger,
    asserts: [
      { check: 'json_valid', path: 'world/state/tasks.json' },
      { check: 'open_quests', equals: tasks.quests.filter((q) => q.status === 'open').length },
      { check: 'ledger_tail', entry: entry.id },
      { check: 'nav_refs_resolve' },
      { check: 'docs_in_nav' },
      { check: 'untagged_docs', equals: 0 },
      { check: 'citations_resolve' },
      { check: 'panels_consistent' },
      { check: 'pending_skills_empty' },
    ],
    pairing: {
      profile: 'fs-01',
      soulLines: soulLines(),
      memoryChars: usage('MEMORY').chars,
      skillCount: skillsList().length,
      pendingSkills: pendingSkills().length,
    },
  }
  vfs.writeJSON('world/state/manifest.json', manifest, { author: 'forge', op: 'checkpoint' })
  return { results, fails, clean: fails.length === 0, entry }
}
