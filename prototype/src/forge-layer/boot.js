// forge-layer/boot — FORGE INVENTION. Load-with-verify: run the manifest's
// checks against reality before play, fail loudly, offer repair. Hermes's own
// boot loads a frozen memory snapshot but verifies nothing world-side.
import { vfs } from '../vfs.js'
import { runChecks } from './checks.js'
import { appendEntry } from './ledger.js'
import { runCheckpoint } from './checkpoint.js'
import { bootSnapshot } from '../mock-hermes/memory.js'

export function runBoot() {
  // The companion's documented boot behavior: freeze the memory snapshot.
  bootSnapshot()
  const results = runChecks()
  const fails = results.filter((r) => r.status === 'fail')
  const warns = results.filter((r) => r.status === 'warn')
  return { results, fails, warns, clean: fails.length === 0 }
}

// The seeded discrepancy has one root cause: session s-041 crashed after
// writing the psyche note — untagged, unfiled. Repair does exactly two fixes.
export function repairSeededDiscrepancy() {
  const notePath = 'world/docs/notes/psyche-run-size.md'
  const note = vfs.read(notePath)
  if (note && !note.startsWith('---')) {
    const tagged = [
      '---',
      'layer: workspace',
      'audience: internal',
      'produced-by: hermes/fs-01',
      'session: s-041',
      'quest: q-03',
      'repaired-by: forge/boot',
      '---',
      '',
      note,
    ].join('\n')
    vfs.write(notePath, tagged, { author: 'forge', op: 'repair: add tags' })
  }
  const nav = vfs.readJSON('world/docs/nav.json')
  if (!nav.entries.some((e) => e.path === notePath)) {
    nav.entries.push({ path: notePath, title: 'Psyche run size — working note', kind: 'note', quest: 'q-03' })
    vfs.writeJSON('world/docs/nav.json', nav, { author: 'forge', op: 'repair: nav entry' })
  }
  appendEntry({
    type: 'discrepancy',
    summary: 'Boot check failed: s-041 crashed leaving psyche-run-size.md untagged and unfiled (untagged_docs, docs_in_nav).',
    refs: [notePath],
  })
  appendEntry({
    type: 'repair',
    summary: 'Boot repair applied: tags added to psyche-run-size.md, nav entry created. Root cause: crashed session s-041.',
    refs: [notePath, 'world/docs/nav.json'],
  })
  // Repair mutated the world, so the old manifest is stale by definition —
  // re-stamp the save so the next boot verifies against reality.
  runCheckpoint({ trigger: 'boot repair', session: 'boot' })
  return runChecks()
}

export function proceedFlagged(fails) {
  appendEntry({
    type: 'discrepancy',
    summary: `Boot proceeded FLAGGED with ${fails.length} unrepaired failure(s): ${fails.map((f) => f.id).join(', ')}.`,
    refs: ['world/state/manifest.json'],
  })
}
