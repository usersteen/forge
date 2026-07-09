// Virtual file system — "the disk". Seeded from the real files checked into
// prototype/world/ and prototype/home/ (two roots, deliberately: world = repo
// volume, home = the companion's $HERMES_HOME stand-in). Every read and write
// in the app goes through here, so the Save Inspector can show the whole save
// and flash mutations as they happen.
import { create } from 'zustand'
import bundledManifest from '../home/skills/.bundled_manifest?raw'

const seedModules = import.meta.glob(['../world/**/*', '../home/**/*'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

const SEED_TS = Date.parse('2026-07-05T22:00:00Z')

function seedFiles() {
  const files = {}
  for (const [key, content] of Object.entries(seedModules)) {
    const path = key.replace(/^\.\.\//, '')
    files[path] = { content, author: 'seed', mtime: SEED_TS, rev: 0 }
  }
  files['home/skills/.bundled_manifest'] = {
    content: bundledManifest, author: 'seed', mtime: SEED_TS, rev: 0,
  }
  return files
}

export const useVfs = create((set, get) => ({
  files: seedFiles(),
  mutations: [], // { path, op, author, ts } — newest first, capped

  read(path) {
    const f = get().files[path]
    return f ? f.content : null
  },
  readJSON(path) {
    const raw = get().read(path)
    return raw == null ? null : JSON.parse(raw)
  },
  exists(path) {
    return path in get().files
  },
  list(prefix) {
    return Object.keys(get().files).filter((p) => p.startsWith(prefix)).sort()
  },
  write(path, content, { author = 'forge', op } = {}) {
    set((s) => ({
      files: {
        ...s.files,
        [path]: {
          content,
          author,
          mtime: Date.now(),
          rev: (s.files[path]?.rev ?? -1) + 1,
        },
      },
      mutations: [
        { path, op: op || (s.files[path] ? 'write' : 'create'), author, ts: Date.now() },
        ...s.mutations,
      ].slice(0, 300),
    }))
  },
  writeJSON(path, value, meta) {
    get().write(path, JSON.stringify(value, null, 2) + '\n', meta)
  },
  appendLine(path, line, meta = {}) {
    const cur = get().read(path) || ''
    const next = cur.endsWith('\n') || cur === '' ? cur + line + '\n' : cur + '\n' + line + '\n'
    get().write(path, next, { ...meta, op: 'append' })
  },
  remove(path, { author = 'forge' } = {}) {
    set((s) => {
      const files = { ...s.files }
      delete files[path]
      return {
        files,
        mutations: [{ path, op: 'delete', author, ts: Date.now() }, ...s.mutations].slice(0, 300),
      }
    })
  },
}))

// Non-hook accessor for plain modules.
export const vfs = {
  read: (p) => useVfs.getState().read(p),
  readJSON: (p) => useVfs.getState().readJSON(p),
  exists: (p) => useVfs.getState().exists(p),
  list: (p) => useVfs.getState().list(p),
  write: (p, c, m) => useVfs.getState().write(p, c, m),
  writeJSON: (p, v, m) => useVfs.getState().writeJSON(p, v, m),
  appendLine: (p, l, m) => useVfs.getState().appendLine(p, l, m),
  remove: (p, m) => useVfs.getState().remove(p, m),
  subscribe: (fn) => useVfs.subscribe(fn),
}
