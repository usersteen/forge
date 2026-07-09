// forge-layer/panels — FORGE INVENTION and the main product. Panels are world
// state (world/panels/<name>/), execute in sandboxed iframes, receive exactly
// one capability (read-only Save Query API over postMessage), and can only
// propose(mutation) into the review queue. A panel is a lens plus a suggestion
// box, never an author. (Pressure test C2 — Rule 3 amendment.)
import { vfs } from '../vfs.js'
import { appendEntry } from './ledger.js'

export function layout() {
  return vfs.readJSON('world/panels/layout.json').order
}

export function panelMeta(name) {
  return vfs.readJSON(`world/panels/${name}/panel.json`)
}

export function panelHtml(name) {
  return vfs.read(`world/panels/${name}/panel.html`)
}

export function installPanel({ name, title, html, origin, proposedFrom, session }) {
  vfs.write(`world/panels/${name}/panel.html`, html, { author: 'player', op: 'panel install' })
  vfs.writeJSON(
    `world/panels/${name}/panel.json`,
    { name, title, version: 1, origin, proposedFrom, installedAt: new Date().toISOString() },
    { author: 'player', op: 'panel install' }
  )
  const lay = vfs.readJSON('world/panels/layout.json')
  if (!lay.order.includes(name)) {
    lay.order.push(name)
    vfs.writeJSON('world/panels/layout.json', lay, { author: 'player', op: 'panel install' })
  }
  appendEntry({
    type: 'panel',
    summary: `Panel "${title}" installed (${origin}). Code reviewed as a diff; sandboxed; read-only query API.`,
    refs: [`world/panels/${name}/panel.html`],
    session,
  })
}

export function revisePanel({ name, html, revisionNote, session }) {
  const meta = panelMeta(name)
  meta.version += 1
  meta.revisedAt = new Date().toISOString()
  meta.revisionNote = revisionNote
  vfs.write(`world/panels/${name}/panel.html`, html, { author: 'player', op: 'panel revise' })
  vfs.writeJSON(`world/panels/${name}/panel.json`, meta, { author: 'player', op: 'panel revise' })
  appendEntry({
    type: 'panel',
    summary: `Panel "${meta.title}" revised to v${meta.version} via element-picker feedback: ${revisionNote}`,
    refs: [`world/panels/${name}/panel.html`],
    session,
  })
}

// ---- Save Query API (the panel's single capability) ----
export function answerQuery(topic) {
  switch (topic) {
    case 'tasks':
      return vfs.readJSON('world/state/tasks.json')
    case 'sources':
      return vfs.readJSON('world/sources/index.json')
    case 'contradictions':
      return vfs.readJSON('world/state/contradictions.json')
    case 'trust':
      return vfs.readJSON('world/state/trust.json')
    case 'manifest':
      return vfs.readJSON('world/state/manifest.json')
    case 'claims':
      return vfs
        .list('world/docs/findings/')
        .filter((p) => p.endsWith('.claims.json'))
        .map((p) => ({ slug: p.match(/findings\/(.+)\.claims\.json$/)[1], ...vfs.readJSON(p) }))
    case 'ledger': {
      // Tail only — panels get read access, not the firehose.
      const files = vfs.list('world/ledger/')
      const lines = files.flatMap((p) => (vfs.read(p) || '').split('\n').filter(Boolean))
      return lines.slice(-30).map((l) => JSON.parse(l))
    }
    default:
      return null
  }
}

// Which topics a VFS path change invalidates (for subscriptions).
export function topicsForPath(path) {
  const topics = []
  if (path === 'world/state/tasks.json') topics.push('tasks')
  if (path === 'world/sources/index.json') topics.push('sources')
  if (path === 'world/state/contradictions.json') topics.push('contradictions')
  if (path === 'world/state/trust.json') topics.push('trust')
  if (path === 'world/state/manifest.json') topics.push('manifest')
  if (path.startsWith('world/ledger/')) topics.push('ledger')
  if (path.endsWith('.claims.json')) topics.push('claims')
  return topics
}
