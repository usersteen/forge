import React, { useEffect, useState } from 'react'
import { useVfs } from '../vfs.js'
import { useStore } from '../store.js'
import { classify } from '../registry.js'
import { port } from '../companion/port.js'
import { mdToHtml, fmtTime } from '../util.js'

export default function SaveInspector() {
  const files = useVfs((s) => s.files)
  const mutations = useVfs((s) => s.mutations)
  const checkpointPulse = useStore((s) => s.checkpointPulse)
  const [selected, setSelected] = useState('world/state/manifest.json')
  const [query, setQuery] = useState('')
  const [, setTick] = useState(0)

  useEffect(() => {
    const iv = setInterval(() => setTick((t) => t + 1), 1500)
    return () => clearInterval(iv)
  }, [])

  const now = Date.now()
  const worldPaths = Object.keys(files).filter((p) => p.startsWith('world/')).sort()
  const homePaths = Object.keys(files).filter((p) => p.startsWith('home/')).sort()

  const sel = files[selected]
  const selInfo = selected ? classify(selected) : null
  const searchHits = query.length >= 3 ? port.home.sessionsSearch(query) : []

  function Tree({ title, paths, root }) {
    return (
      <div className="insp-tree">
        <div className="insp-tree-title">
          {title}
          <span className={`chip sm-chip ${root === 'home' ? 'hermes' : 'forge'}`}>{root === 'home' ? '$HERMES_HOME' : 'world volume'}</span>
        </div>
        {paths.map((p) => {
          const f = files[p]
          const info = classify(p)
          const fresh = now - f.mtime < 4000 && f.author !== 'seed'
          return (
            <div
              key={p}
              className={`insp-file ${selected === p ? 'on' : ''} ${fresh ? 'fresh' : ''}`}
              onClick={() => setSelected(p)}
              title={info.doc ? `documented Hermes surface — ${info.doc}` : info.note}
            >
              <span className={`insp-dot ${info.layer}`} />
              <span className="insp-path">{p.replace(root + '/', '')}</span>
              <span className={`insp-author ${f.author}`}>{f.author}</span>
            </div>
          )
        })}
      </div>
    )
  }

  return (
    <div className="inspector">
      <div className="insp-left">
        <Tree title="world/" paths={worldPaths} root="world" />
        <Tree title="home/" paths={homePaths} root="home" />
      </div>

      <div className="insp-center">
        {sel ? (
          <>
            <div className="insp-view-head">
              <span className="mono-sm">{selected}</span>
              <span className={`chip sm-chip ${selInfo.layer === 'hermes' ? 'hermes' : 'forge'}`}>
                {selInfo.layer === 'hermes' ? 'documented hermes' : 'forge layer'}
              </span>
              <span className="mono-sm dim">last write: {fmtTime(sel.mtime)} by {sel.author}</span>
            </div>
            <div className="insp-view-note mono-sm">{selInfo.note}{selInfo.doc && <> · <a href={selInfo.doc} target="_blank" rel="noreferrer">doc</a></>}</div>
            <div className="insp-view-body">
              {selected.endsWith('.md') ? (
                <div className="md" dangerouslySetInnerHTML={{ __html: mdToHtml(sel.content) }} />
              ) : (
                <pre>{pretty(sel.content, selected)}</pre>
              )}
            </div>
          </>
        ) : (
          <div className="insp-empty">select a file</div>
        )}
      </div>

      <div className="insp-right">
        <div className="side-card">
          <div className="side-head" key={checkpointPulse}>Mutation log <span className="mono-sm dim">newest first</span></div>
          <div className="insp-mutations">
            {mutations.slice(0, 18).map((m, i) => (
              <div key={i} className={`insp-mut ${now - m.ts < 4000 ? 'fresh' : ''}`} onClick={() => setSelected(m.path)}>
                <span className={`insp-author ${m.author}`}>{m.author}</span>
                <span className="mono-sm">{m.op}</span>
                <span className="insp-mut-path">{m.path}</span>
              </div>
            ))}
            {mutations.length === 0 && <div className="mono-sm dim">no mutations yet — everything on screen is the seeded save</div>}
          </div>
        </div>

        <div className="side-card">
          <div className="side-head">session_search <span className="chip hermes sm-chip">hermes</span></div>
          <input className="insp-search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="search past sessions (raw excerpts, never summaries)" />
          {searchHits.slice(0, 5).map((h, i) => (
            <div key={i} className="insp-hit">
              <span className="mono-sm dim">{h.session} · {h.role}</span>
              <div>{h.excerpt}</div>
            </div>
          ))}
        </div>

        <div className="side-card legend">
          <div className="side-head">Legend — the anti-LARP line</div>
          <div className="legend-row"><span className="insp-dot hermes" /> documented Hermes mechanic (hover a file for its doc URL)</div>
          <div className="legend-row"><span className="insp-dot forge" /> Forge-layer invention (trust, ledger, manifest, panels, soul versions)</div>
          <div className="legend-row mono-sm dim">authors: seed · companion · forge · player</div>
          <div className="legend-row mono-sm dim">The deletion test: every screen in this app must be reconstructable from these files alone. If a screen shows something you can't find here, that's a bug.</div>
        </div>
      </div>
    </div>
  )
}

function pretty(content, path) {
  if (path.endsWith('.json') || path.endsWith('.bundled_manifest')) {
    try {
      return JSON.stringify(JSON.parse(content), null, 2)
    } catch {
      return content
    }
  }
  if (path.endsWith('.jsonl')) {
    return content
      .split('\n')
      .filter(Boolean)
      .map((l) => {
        try {
          const e = JSON.parse(l)
          return `${e.id}  ${e.ts}  [${e.type}]  ${e.summary}`
        } catch {
          return l
        }
      })
      .join('\n')
  }
  return content
}
