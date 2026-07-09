// mock-hermes/skills — reproduces ONLY documented Hermes Agent skills behavior.
// Source: https://hermes-agent.nousresearch.com/docs/user-guide/features/skills
//   - skills live under home/skills/<category>/<name>/SKILL.md with YAML
//     frontmatter (name, description ≤60 chars, version, metadata.hermes.*)
//   - progressive disclosure: L0 list (name/description/category) → L1 full
//     SKILL.md → L2 reference files
//   - skill_manage actions: create / patch / edit / delete / write_file / remove_file
//   - with skills.write_approval: true, every skill_manage write stages a full
//     copy under home/pending/skills/<id>/ and lands only on approval of a
//     rendered diff (/skills pending, /skills diff <id>, /skills approve <id>);
//     applies to background self-improvement too
//   - .bundled_manifest records origin hashes; user-modified skills are
//     protected from upstream sync
//   - auto-creation trigger: complex task completed (5+ tool calls)
import { vfs } from '../vfs.js'

export function parseSkill(md) {
  const meta = { name: '?', description: '', version: '?', category: '?', tags: [] }
  if (!md) return meta
  const nm = md.match(/^name:\s*(.+)$/m)
  const ds = md.match(/^description:\s*(.+)$/m)
  const vs = md.match(/^version:\s*(.+)$/m)
  const cat = md.match(/^\s+category:\s*(.+)$/m)
  const tags = md.match(/^\s+tags:\s*\[(.+)\]$/m)
  if (nm) meta.name = nm[1].trim()
  if (ds) meta.description = ds[1].trim()
  if (vs) meta.version = vs[1].trim()
  if (cat) meta.category = cat[1].trim()
  if (tags) meta.tags = tags[1].split(',').map((t) => t.trim())
  return meta
}

// L0 — skills_list(): name / description / category only.
export function skillsList() {
  return vfs
    .list('home/skills/')
    .filter((p) => p.endsWith('SKILL.md'))
    .map((path) => ({ path, ...parseSkill(vfs.read(path)) }))
}

// L1 — skill_view(name): full content.
export function skillView(path) {
  return vfs.read(path)
}

export function bundledManifest() {
  return JSON.parse(vfs.read('home/skills/.bundled_manifest'))
}

// skill_manage write under write_approval → stages under pending/.
export function stagePendingSkill({ id, action, target, content, reason, origin, session }) {
  vfs.write(`home/pending/skills/${id}/SKILL.md`, content, { author: 'companion', op: 'skill stage' })
  vfs.writeJSON(
    `home/pending/skills/${id}/meta.json`,
    { id, action, target, origin, reason, created: new Date().toISOString(), session },
    { author: 'companion', op: 'skill stage' }
  )
  return { id }
}

export function pendingSkills() {
  const ids = new Set(
    vfs
      .list('home/pending/skills/')
      .map((p) => p.match(/^home\/pending\/skills\/([^/]+)\//)?.[1])
      .filter(Boolean)
  )
  return [...ids].map((id) => ({
    id,
    meta: JSON.parse(vfs.read(`home/pending/skills/${id}/meta.json`) || '{}'),
    content: vfs.read(`home/pending/skills/${id}/SKILL.md`),
  }))
}

// /skills diff <id> — old (installed target, if any) vs staged new.
export function pendingDiff(id) {
  const meta = JSON.parse(vfs.read(`home/pending/skills/${id}/meta.json`) || '{}')
  const staged = vfs.read(`home/pending/skills/${id}/SKILL.md`) || ''
  const installedPath = meta.target?.replace(/^home\//, 'home/')
  const old = meta.action === 'create' ? '' : vfs.read(installedPath) || ''
  return { old, next: staged, target: meta.target, meta }
}

// /skills approve <id> — staged copy lands in skills/, pending entry cleared.
export function approvePending(id) {
  const meta = JSON.parse(vfs.read(`home/pending/skills/${id}/meta.json`) || '{}')
  const staged = vfs.read(`home/pending/skills/${id}/SKILL.md`)
  vfs.write(meta.target, staged, { author: 'player', op: 'skill approve' })
  vfs.remove(`home/pending/skills/${id}/SKILL.md`, { author: 'player' })
  vfs.remove(`home/pending/skills/${id}/meta.json`, { author: 'player' })
  // Record origin hash in .bundled_manifest (documented sync-protection surface).
  const manifest = bundledManifest()
  const name = parseSkill(staged).name
  manifest.skills[name] = { originHash: hash8(staged), modified: false }
  vfs.writeJSON('home/skills/.bundled_manifest', manifest, { author: 'player', op: 'manifest update' })
  return meta
}

export function denyPending(id) {
  vfs.remove(`home/pending/skills/${id}/SKILL.md`, { author: 'player' })
  vfs.remove(`home/pending/skills/${id}/meta.json`, { author: 'player' })
}

function hash8(str) {
  let h = 5381
  for (let i = 0; i < str.length; i++) h = ((h << 5) + h + str.charCodeAt(i)) >>> 0
  return h.toString(16).padStart(8, '0')
}
