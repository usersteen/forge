import React from 'react'
import { useStore } from '../../store.js'
import { port } from '../../companion/port.js'
import { applyPanelInstall, applyPanelRevision } from '../../companion/script.js'
import { appendEntry } from '../../forge-layer/ledger.js'
import { panelHtml } from '../../forge-layer/panels.js'
import DiffView from './DiffView.jsx'

// The one review grammar (Mind Diffs demoted to a component, per pressure
// test C5): skills staging (documented Hermes), panel installs and revisions
// (Forge layer). See the change, approve, or send it back.
export default function ReviewDrawer() {
  const reviewQueue = useStore((s) => s.reviewQueue)
  const activeReview = useStore((s) => s.activeReview)
  const closeReview = useStore((s) => s.closeReview)
  const resolveReview = useStore((s) => s.resolveReview)
  const toast = useStore((s) => s.toast)

  const item = reviewQueue.find((r) => r.id === activeReview)
  if (!item) return null

  let oldText = ''
  let newText = ''
  let target = ''
  if (item.kind === 'skill') {
    const d = port.home.skills.diff(item.pendingId)
    oldText = d.old
    newText = d.next
    target = d.target
  } else if (item.kind === 'panel') {
    oldText = ''
    newText = item.panel.html
    target = `world/panels/${item.panel.name}/panel.html (new file)`
  } else if (item.kind === 'panel-rev') {
    oldText = panelHtml(item.panel.name)
    newText = item.panel.html
    target = `world/panels/${item.panel.name}/panel.html`
  } else if (item.kind === 'proposal') {
    oldText = ''
    newText = item.detail
    target = 'panel proposal (no code change — a suggested action)'
  }

  function approve() {
    if (item.kind === 'skill') {
      const meta = port.home.skills.approve(item.pendingId)
      appendEntry({ type: 'skill', summary: `Skill approved from pending (${item.pendingId}) → ${meta.target}. ${meta.reason || ''}`, refs: [meta.target] })
      toast('Skill approved — landed in home/skills/', 'hermes')
    } else if (item.kind === 'panel') {
      applyPanelInstall(item)
      toast(`Panel "${item.panel.title}" installed — live in the Loom`, 'ok')
    } else if (item.kind === 'panel-rev') {
      applyPanelRevision(item)
      toast('Panel revised to v2 — live in the Loom', 'ok')
    } else if (item.kind === 'proposal') {
      appendEntry({ type: 'decision', summary: `Panel proposal accepted: ${item.title}. Queued as follow-up work.`, refs: [] })
      toast('Proposal accepted and logged', 'ok')
    }
    resolveReview(item.id)
  }

  function deny() {
    if (item.kind === 'skill') {
      port.home.skills.deny(item.pendingId)
      appendEntry({ type: 'skill', summary: `Skill staging denied and discarded (${item.pendingId}).`, refs: [] })
      toast('Skill staging discarded', 'warn')
    } else {
      toast('Sent back — nothing landed', 'warn')
    }
    resolveReview(item.id)
  }

  return (
    <div className="modal-scrim" onClick={closeReview}>
      <div className="modal review-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div className="modal-title">{item.title}</div>
            <div className="modal-sub">{item.subtitle}</div>
          </div>
          <span className={`chip ${item.hermes ? 'hermes' : 'forge'}`}>{item.hermes ? 'documented hermes flow' : 'forge layer'}</span>
        </div>
        <div className="modal-target mono-sm">{target}</div>
        <div className="modal-body">
          <DiffView oldText={oldText} newText={newText} />
        </div>
        <div className="modal-actions">
          <button className="btn primary" onClick={approve}>Approve</button>
          <button className="btn danger" onClick={deny}>{item.kind === 'skill' ? 'Deny & discard' : 'Send back'}</button>
          <button className="btn" onClick={closeReview}>Later</button>
        </div>
      </div>
    </div>
  )
}
