import React, { useState } from 'react'
import { useStore } from '../store.js'
import { useVfs } from '../vfs.js'
import { port } from '../companion/port.js'
import { allEntries } from '../forge-layer/ledger.js'
import { getTrust } from '../forge-layer/trust.js'
import { mdToHtml } from '../util.js'

const STATUS_ORDER = { running: 0, review: 1, blocked: 2, open: 3, done: 4 }
const STATUS_LABEL = {
  running: 'running · session live',
  review: 'ready for review',
  blocked: 'blocked',
  open: 'open',
  done: 'done',
}

export default function Hearth() {
  const filesRev = useVfs((s) => s.files)
  const setScreen = useStore((s) => s.setScreen)
  const reviewQueue = useStore((s) => s.reviewQueue)
  const openReview = useStore((s) => s.openReview)
  const boot = useStore((s) => s.boot)
  const [soulOpen, setSoulOpen] = useState(false)

  const tasks = JSON.parse(filesRev['world/state/tasks.json'].content)
  const quests = [...tasks.quests].sort((a, b) => STATUS_ORDER[a.status] - STATUS_ORDER[b.status])
  const trust = getTrust()
  const ledger = allEntries()
  const tail = ledger.slice(-7).reverse()
  const cleanChain = countCleanChain(ledger)
  const skills = port.home.skills.list()
  const mem = port.home.memory.read()
  const pending = port.home.skills.pending()

  return (
    <div className="hearth">
      <div className="hearth-main">
        <div className="panel-head">
          <h2>Quest log</h2>
          <span className="mono-sm dim">projection of world/state/tasks.json — nothing here has private state</span>
        </div>

        {boot.resolution === 'flagged' && (
          <div className="flag-banner">Playing on a flagged save — {boot.report.fails.length} unrepaired boot failure(s). Logged to ledger.</div>
        )}

        <div className="quest-list">
          {quests.map((q) => (
            <div key={q.id} className={`quest ${q.status}`} onClick={q.status === 'running' || q.status === 'claims' ? () => setScreen('quest') : undefined}>
              <span className={`dot ${q.status}`} />
              <div className="quest-body">
                <div className="quest-title">
                  {q.title}
                  {q.status === 'running' && <span className="quest-go">open quest →</span>}
                </div>
                <div className="quest-objective">{q.objective}</div>
                {q.blockedBy && <div className="quest-blocked">blocked: {q.blockedBy}</div>}
              </div>
              <span className="quest-status mono-sm">{STATUS_LABEL[q.status]}</span>
            </div>
          ))}
        </div>

        {(reviewQueue.length > 0 || pending.length > 0) && (
          <>
            <div className="panel-head">
              <h2>Needs you</h2>
              <span className="mono-sm dim">every entry names its ask</span>
            </div>
            <div className="review-list">
              {pending.length > 0 && reviewQueue.every((r) => r.pendingId !== pending[0].id) && (
                <SeededPendingCard pending={pending[0]} />
              )}
              {reviewQueue.map((r) => (
                <div key={r.id} className="review-item" onClick={() => openReview(r.id)}>
                  <span className={`chip ${r.hermes ? 'hermes' : 'forge'}`}>{r.hermes ? 'hermes' : 'forge'}</span>
                  <div className="review-item-body">
                    <div className="review-item-title">{r.title}</div>
                    <div className="review-item-sub">{r.subtitle}</div>
                  </div>
                  <button className="btn sm">review diff</button>
                </div>
              ))}
            </div>
          </>
        )}

        <div className="panel-head">
          <h2>Journal</h2>
          <span className="mono-sm dim">ledger tail — world/ledger/*.jsonl</span>
        </div>
        <div className="ledger-tail">
          {tail.map((e) => (
            <div key={e.id} className="ledger-row">
              <span className="mono-sm dim">{e.id}</span>
              <span className={`ledger-type ${e.type}`}>{e.type}</span>
              <span className="ledger-summary">{e.summary}</span>
            </div>
          ))}
        </div>
      </div>

      <aside className="hearth-side">
        <div className="side-card companion-card">
          <div className="side-head">Companion <span className="mono-sm dim">hermes · fs-01</span></div>
          <button className="soul-link" onClick={() => setSoulOpen(true)}>character sheet — SOUL.md (v2)</button>
          <div className="meter-row">
            <span className="mono-sm">MEMORY.md</span>
            <div className="meter"><i style={{ width: `${mem.memory.pct}%` }} /></div>
            <span className="mono-sm dim">{mem.memory.chars}/{mem.memory.cap}</span>
          </div>
          <div className="meter-row">
            <span className="mono-sm">USER.md</span>
            <div className="meter"><i style={{ width: `${mem.user.pct}%` }} /></div>
            <span className="mono-sm dim">{mem.user.chars}/{mem.user.cap}</span>
          </div>
          <div className="side-note">memory ops land on disk immediately; the session's context froze at boot (documented Hermes behavior)</div>
        </div>

        <div className="side-card">
          <div className="side-head">Progression <span className="mono-sm dim">rendered from the save — no particles</span></div>
          <div className="prog-row"><span className="prog-num">{skills.length}</span> skills learned {pending.length > 0 && <span className="chip hot sm-chip">{pending.length} pending</span>}</div>
          <div className="prog-row"><span className="prog-num">{cleanChain}</span> clean checkpoints in a row</div>
          <div className="prog-row"><span className="prog-num">{tasks.quests.filter((q) => q.status === 'done').length}</span> quests closed</div>
        </div>

        <div className="side-card">
          <div className="side-head">Trust ledger <span className="chip forge sm-chip">forge layer</span></div>
          {Object.entries(trust.categories).map(([key, c]) => (
            <div key={key} className="trust-row">
              <div className="trust-top">
                <span>{c.label}</span>
                <span className="mono-sm">{c.granted ? 'granted ✓' : `${c.approvals}/${c.threshold}`}</span>
              </div>
              <div className="meter trust-meter"><i className={c.granted ? 'ok' : ''} style={{ width: c.granted ? '100%' : `${(c.approvals / c.threshold) * 100}%` }} /></div>
            </div>
          ))}
          <div className="side-note">Hermes's own vocabulary is once/always/deny per request; these grants are Forge's, visible and revocable</div>
        </div>
      </aside>

      {soulOpen && <SoulModal onClose={() => setSoulOpen(false)} />}
    </div>
  )
}

function SeededPendingCard({ pending }) {
  const pushReview = useStore((s) => s.pushReview)
  const openReview = useStore((s) => s.openReview)
  function open() {
    const id = pushReview({
      kind: 'skill',
      hermes: true,
      title: `Pending skill: ${pending.meta.id}`,
      subtitle: `${pending.meta.origin} — ${pending.meta.reason}`,
      pendingId: pending.meta.id,
    })
    openReview(id)
  }
  return (
    <div className="review-item" onClick={open}>
      <span className="chip hermes">hermes</span>
      <div className="review-item-body">
        <div className="review-item-title">Pending skill write from {pending.meta.session}: stale-source-refresh</div>
        <div className="review-item-sub">Staged under home/pending/skills/{pending.meta.id} by background self-improvement (documented write_approval flow). Left unreviewed by the crashed session — boot flagged it.</div>
      </div>
      <button className="btn sm">review diff</button>
    </div>
  )
}

function SoulModal({ onClose }) {
  const soul = port.home.soul()
  const files = useVfs((s) => s.files)
  const versions = JSON.parse(files['world/state/soul-versions.json'].content)
  return (
    <div className="modal-scrim" onClick={onClose}>
      <div className="modal soul-modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <div>
            <div className="modal-title">Character sheet — SOUL.md</div>
            <div className="modal-sub">Slot #1 of the system prompt; lives only in the companion's home, never in the world volume (documented). Version history is Forge's.</div>
          </div>
          <span className="chip hermes">hermes file</span>
        </div>
        <div className="soul-versions">
          {versions.versions.map((v) => (
            <span key={v.v} className={`chip ${v.v === versions.current ? 'hot' : 'dim'}`}>v{v.v} · {v.date} — {v.note}</span>
          ))}
        </div>
        <div className="modal-body md" dangerouslySetInnerHTML={{ __html: mdToHtml(soul) }} />
        <div className="modal-actions">
          <button className="btn" onClick={onClose}>Close</button>
        </div>
      </div>
    </div>
  )
}

function countCleanChain(ledger) {
  let n = 0
  for (let i = ledger.length - 1; i >= 0; i--) {
    if (ledger[i].type !== 'checkpoint') continue
    if (/clean/i.test(ledger[i].summary)) n++
    else break
  }
  return n
}
