// forge-layer/checks — FORGE INVENTION. The shared invariant battery used by
// boot (load-with-verify) and checkpoint (autosave). Deterministic predicates
// over file state; no model anywhere near this code. The value is cross-AUTHOR
// verification: the app verifies what the companion's sessions wrote.
import { vfs } from '../vfs.js'
import { parseFrontmatter } from '../util.js'
import { allEntries } from './ledger.js'
import { soulLines } from '../mock-hermes/soul.js'
import { usage } from '../mock-hermes/memory.js'
import { skillsList, pendingSkills } from '../mock-hermes/skills.js'

const REQUIRED_TAGS = ['layer', 'audience', 'produced-by', 'session']

export function docPaths() {
  return vfs.list('world/docs/').filter((p) => p.endsWith('.md'))
}

export function untaggedDocs() {
  return docPaths().filter((p) => {
    const fm = parseFrontmatter(vfs.read(p))
    return !fm || REQUIRED_TAGS.some((t) => !fm[t])
  })
}

export function docsMissingFromNav() {
  const nav = vfs.readJSON('world/docs/nav.json')
  const navPaths = new Set(nav.entries.map((e) => e.path))
  return docPaths().filter((p) => !navPaths.has(p))
}

export function navRefsBroken() {
  const nav = vfs.readJSON('world/docs/nav.json')
  return nav.entries.filter((e) => !vfs.exists(e.path)).map((e) => e.path)
}

export function unresolvedCitations() {
  const sources = new Set(vfs.readJSON('world/sources/index.json').map((s) => s.id))
  const bad = []
  for (const p of docPaths()) {
    const cited = (vfs.read(p).match(/\[S-\d+\]/g) || []).map((c) => c.slice(1, -1))
    for (const c of cited) if (!sources.has(c)) bad.push({ doc: p, cite: c })
  }
  return bad
}

export function panelsInconsistent() {
  const layout = vfs.readJSON('world/panels/layout.json')
  const problems = []
  for (const name of layout.order) {
    if (!vfs.exists(`world/panels/${name}/panel.html`)) problems.push(`layout references missing panel ${name}`)
  }
  const dirs = new Set(
    vfs.list('world/panels/').map((p) => p.match(/^world\/panels\/([^/]+)\//)?.[1]).filter(Boolean)
  )
  for (const d of dirs) {
    if (!layout.order.includes(d)) problems.push(`panel ${d} on disk but not in layout`)
  }
  return problems
}

// Run the full battery against the manifest. Returns [{id,label,status,detail}]
// status: pass | fail | warn | info
export function runChecks() {
  const manifest = vfs.readJSON('world/state/manifest.json')
  const results = []
  const add = (id, label, status, detail = '') => results.push({ id, label, status, detail })

  try {
    vfs.readJSON('world/state/tasks.json')
    add('json_valid', 'tasks.json parses', 'pass')
  } catch (e) {
    add('json_valid', 'tasks.json parses', 'fail', String(e))
  }

  const tasks = vfs.readJSON('world/state/tasks.json')
  const openCount = tasks.quests.filter((q) => q.status === 'open').length
  const expectOpen = manifest.asserts.find((a) => a.check === 'open_quests')?.equals
  add(
    'open_quests',
    `open quest count == ${expectOpen}`,
    openCount === expectOpen ? 'pass' : 'fail',
    openCount === expectOpen ? `${openCount} open` : `manifest says ${expectOpen}, found ${openCount}`
  )

  // Tail semantics: the recorded entry must EXIST (missing = corrupted/lost
  // history → fail); entries after it are un-checkpointed activity → warn,
  // like a game reporting unsaved progress.
  const expectTail = manifest.asserts.find((a) => a.check === 'ledger_tail')?.entry
  const entries = allEntries()
  const idx = entries.findIndex((e) => e.id === expectTail)
  add(
    'ledger_tail',
    `ledger contains checkpoint entry ${expectTail}`,
    idx === -1 ? 'fail' : idx === entries.length - 1 ? 'pass' : 'warn',
    idx === -1
      ? `entry ${expectTail} not found — history lost or rewritten`
      : idx === entries.length - 1
        ? ''
        : `${entries.length - 1 - idx} un-checkpointed entr${entries.length - idx - 1 > 1 ? 'ies' : 'y'} since last save`
  )

  const brokenNav = navRefsBroken()
  add('nav_refs_resolve', 'nav.json references resolve', brokenNav.length === 0 ? 'pass' : 'fail', brokenNav.join(', '))

  const missing = docsMissingFromNav()
  add(
    'docs_in_nav',
    'every doc referenced from nav.json',
    missing.length === 0 ? 'pass' : 'fail',
    missing.map((p) => p.replace('world/docs/', '')).join(', ')
  )

  const untagged = untaggedDocs()
  add(
    'untagged_docs',
    'untagged docs == 0',
    untagged.length === 0 ? 'pass' : 'fail',
    untagged.length ? `found ${untagged.length}: ${untagged.map((p) => p.replace('world/docs/', '')).join(', ')}` : ''
  )

  const badCites = unresolvedCitations()
  add(
    'citations_resolve',
    'every [S-###] citation resolves to a source record',
    badCites.length === 0 ? 'pass' : 'fail',
    badCites.map((b) => `${b.cite} in ${b.doc}`).join(', ')
  )

  const panelProblems = panelsInconsistent()
  add('panels_consistent', 'panel layout ↔ panel dirs consistent', panelProblems.length === 0 ? 'pass' : 'fail', panelProblems.join('; '))

  const pending = pendingSkills()
  add(
    'pending_skills_empty',
    'no unreviewed skill writes in pending/',
    pending.length === 0 ? 'pass' : 'warn',
    pending.length ? `${pending.length} staged: ${pending.map((p) => p.meta.id).join(', ')} — level-ups left unreviewed` : ''
  )

  // Pairing fingerprints (Attack C1): world-side record of the companion.
  const pr = manifest.pairing
  const sl = soulLines()
  add('pair_soul', `soul fingerprint (${pr.soulLines} lines)`, sl === pr.soulLines ? 'pass' : 'fail', sl === pr.soulLines ? '' : `SOUL.md is now ${sl} lines with no soul-version record`)
  const sk = skillsList().length
  add(
    'pair_skills',
    `skill count (${pr.skillCount})`,
    sk === pr.skillCount ? 'pass' : 'info',
    sk === pr.skillCount ? '' : `companion changed since last save (${pr.skillCount} → ${sk} skills — approvals land any time)`
  )
  const mem = usage('MEMORY').chars
  add(
    'pair_memory',
    'memory fingerprint',
    mem === pr.memoryChars ? 'pass' : 'info',
    mem === pr.memoryChars
      ? ''
      : `companion changed since last save (MEMORY.md ${pr.memoryChars} → ${mem} chars — memory writes are immediate in Hermes; sessions in any world move it)`
  )

  return results
}
