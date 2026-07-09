// Path → provenance registry. This powers the Save Inspector's anti-LARP
// legend: every file is badged as documented-Hermes behavior (with the doc URL
// that describes it) or as a Forge-layer invention. If a path can't be
// classified, that's a bug in the prototype, not an unknown.

const HERMES_DOCS = {
  memory: 'https://hermes-agent.nousresearch.com/docs/user-guide/features/memory',
  skills: 'https://hermes-agent.nousresearch.com/docs/user-guide/features/skills',
  personality: 'https://hermes-agent.nousresearch.com/docs/user-guide/features/personality',
  architecture: 'https://hermes-agent.nousresearch.com/docs/developer-guide/architecture',
  kanban: 'https://hermes-agent.nousresearch.com/docs/user-guide/features/kanban',
  acp: 'https://hermes-agent.nousresearch.com/docs/user-guide/features/acp',
}

const RULES = [
  { test: /^home\/memories\//, layer: 'hermes', doc: HERMES_DOCS.memory, note: 'MEMORY.md 2,200-char cap / USER.md 1,375-char cap; frozen snapshot at session start; overflow errors' },
  { test: /^home\/pending\/skills\//, layer: 'hermes', doc: HERMES_DOCS.skills, note: 'write_approval staging — nothing lands in skills/ until the diff is approved' },
  { test: /^home\/skills\/\.bundled_manifest$/, layer: 'hermes', doc: HERMES_DOCS.skills, note: 'Origin hashes; user-modified skills protected from upstream sync' },
  { test: /^home\/skills\//, layer: 'hermes', doc: HERMES_DOCS.skills, note: 'SKILL.md with YAML frontmatter; progressive disclosure L0→L2' },
  { test: /^home\/SOUL\.md$/, layer: 'hermes', doc: HERMES_DOCS.personality, note: 'Slot #1 of the system prompt; loaded from $HERMES_HOME only, never from the cwd' },
  { test: /^home\/state\.db\.json$/, layer: 'hermes', doc: HERMES_DOCS.architecture, note: 'Stand-in for state.db (SQLite + FTS5); sessions with parent/child lineage' },
  { test: /^home\/kanban\.db\.json$/, layer: 'hermes', doc: HERMES_DOCS.kanban, note: 'Stand-in for kanban.db; shared across profiles; heartbeats + zombie rules' },
  { test: /^home\/config\.yaml$/, layer: 'hermes', doc: HERMES_DOCS.acp, note: 'Profile config; skills.write_approval on' },
  { test: /^world\/panels\//, layer: 'forge', note: 'Loom panels — world state; sandboxed; read-only Save Query API; propose-only writes' },
  { test: /^world\/state\/trust\.json$/, layer: 'forge', note: 'Trust ledger — Forge invention. Hermes permission vocabulary is only once/always/deny' },
  { test: /^world\/state\/soul-versions\.json$/, layer: 'forge', note: 'Soul versioning — Forge invention; Hermes has none' },
  { test: /^world\/state\/manifest\.json$/, layer: 'forge', note: 'Checkpoint validation manifest — Forge invention; verified at boot' },
  { test: /^world\/ledger\//, layer: 'forge', note: 'Append-only world journal — Forge invention' },
  { test: /^world\//, layer: 'forge', note: 'World volume — Forge world-state. Hermes touches it only through session tool calls' },
]

export function classify(path) {
  for (const r of RULES) {
    if (r.test.test(path)) return { layer: r.layer, doc: r.doc || null, note: r.note }
  }
  return { layer: 'forge', doc: null, note: 'unclassified (bug)' }
}
