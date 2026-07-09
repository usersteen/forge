import React, { useState } from 'react'
import { useStore } from '../store.js'
import { useVfs } from '../vfs.js'
import { port } from '../companion/port.js'
import PanelFrame from './PanelFrame.jsx'

const SESSION = 's-042'

export default function Loom() {
  const filesRev = useVfs((s) => s.files)
  const loom = useStore((s) => s.loom)
  const patchLoom = useStore((s) => s.patchLoom)
  const reviewQueue = useStore((s) => s.reviewQueue)
  const openReview = useStore((s) => s.openReview)
  const [composer, setComposer] = useState('')
  const [picking, setPicking] = useState(null) // panel name in picker mode
  const [pick, setPick] = useState(null) // {panel, selector, text}
  const [pickComment, setPickComment] = useState('')

  const order = JSON.parse(filesRev['world/panels/layout.json'].content).order
  const panels = order
    .filter((n) => filesRev[`world/panels/${n}/panel.json`])
    .map((n) => ({
      name: n,
      meta: JSON.parse(filesRev[`world/panels/${n}/panel.json`].content),
      html: filesRev[`world/panels/${n}/panel.html`].content,
    }))

  const panelProposals = reviewQueue.filter((r) => r.kind === 'panel' || r.kind === 'panel-rev')

  function requestPanel() {
    if (!composer.trim()) return
    port.prompt(SESSION, 'panel request: ' + composer.trim())
    setComposer('')
  }

  function sendRevision() {
    if (!pick) return
    port.prompt(SESSION, `panel revise ${pick.panel} [${pick.selector}]: ${pickComment || 'tighten this up.'}`)
    setPick(null)
    setPickComment('')
  }

  return (
    <div className="loom">
      <div className="panel-head">
        <h2>The base</h2>
        <span className="mono-sm dim">
          panels are world state (world/panels/) · sandboxed iframes · one capability: read-only save queries · writes can only be proposed
        </span>
      </div>

      {panelProposals.length > 0 && (
        <div className="loom-pending" onClick={() => openReview(panelProposals[0].id)}>
          <span className="chip hot">pending</span> {panelProposals[0].title} — code diff awaits review
          <button className="btn sm primary">review</button>
        </div>
      )}

      <div className="loom-grid">
        {panels.map((p) => (
          <div key={p.name + ':' + p.meta.version} className="loom-panel">
            <div className="loom-panel-head">
              <span className="lp-title">{p.meta.title}</span>
              <span className="mono-sm dim">v{p.meta.version}</span>
              <span className={`chip sm-chip ${p.meta.origin === 'companion-proposed' ? 'hermes-soft' : 'dim'}`}>
                {p.meta.origin === 'companion-proposed' ? 'proposed by hermes' : 'you asked for this'}
              </span>
              <span className="lp-spacer" />
              {p.name === 'freshness-radar' && (
                <button
                  className={`btn sm ${picking === p.name ? 'primary' : ''}`}
                  title="element-picker revision (scripted for this panel in the prototype)"
                  onClick={() => { setPicking(picking === p.name ? null : p.name); setPick(null) }}
                >
                  {picking === p.name ? 'click an element…' : 'revise'}
                </button>
              )}
            </div>
            <div className="loom-panel-why mono-sm">{p.meta.proposedFrom}</div>
            <PanelFrame
              name={p.name}
              html={p.html}
              pickerActive={picking === p.name}
              onPicked={(selector, text) => { setPicking(null); setPick({ panel: p.name, selector, text }) }}
            />
          </div>
        ))}
      </div>

      {pick && (
        <div className="loom-pickbar">
          <span className="mono-sm">picked <code>{pick.selector}</code>{pick.text ? ` — “${pick.text}”` : ''}</span>
          <input
            autoFocus
            value={pickComment}
            onChange={(e) => setPickComment(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') sendRevision() }}
            placeholder='say what should change — e.g. "stale should mean 14 days, and sort stalest first"'
          />
          <button className="btn primary sm" onClick={sendRevision}>Send to hermes</button>
          <button className="btn sm" onClick={() => setPick(null)}>Cancel</button>
        </div>
      )}

      <div className="loom-composer">
        <span className="mono-sm dim">ask for a panel in one sentence</span>
        <div className="loom-composer-row">
          <input
            value={composer}
            onChange={(e) => setComposer(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') requestPanel() }}
            placeholder='e.g. "show me the pulse of the ledger — what kinds of things happened lately"'
            disabled={loom.composerBusy}
          />
          <button className="btn primary" onClick={requestPanel} disabled={loom.composerBusy}>
            {loom.composerBusy ? 'hermes is drafting…' : 'Ask hermes'}
          </button>
        </div>
        <span className="mono-sm dim">the reply is a code diff in the review queue, like every other mutation — approve and it mounts here</span>
      </div>
    </div>
  )
}
