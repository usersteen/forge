import React, { useEffect, useRef, useState } from 'react'
import { useStore } from '../store.js'
import { useVfs } from '../vfs.js'
import { port } from '../companion/port.js'
import { claimVerdict } from '../companion/script.js'
import { grant, declineGrant } from '../forge-layer/trust.js'

const SESSION = 's-042'

export default function QuestView() {
  const session = useStore((s) => s.session)
  const patchSession = useStore((s) => s.patchSession)
  const filesRev = useVfs((s) => s.files)
  const [input, setInput] = useState('')
  const scrollRef = useRef(null)

  const tasks = JSON.parse(filesRev['world/state/tasks.json'].content)
  const quest = tasks.quests.find((q) => q.id === 'q-01')

  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight
  }, [session.turns, session.permission, session.claims])

  function send(mode) {
    if (!input.trim()) return
    port.prompt(SESSION, input.trim(), mode)
    setInput('')
  }

  const idle = session.status === 'idle'

  return (
    <div className="quest-view">
      <div className="qv-head">
        <div>
          <div className="qv-title">{quest.title}</div>
          <div className="qv-objective">{quest.objective} <span className="mono-sm dim">· {quest.id} · session {SESSION}</span></div>
        </div>
        <div className="qv-controls">
          <span className="mono-sm dim">speed</span>
          {[1, 4].map((x) => (
            <button key={x} className={`btn sm ${session.speed === x ? 'primary' : ''}`} onClick={() => patchSession({ speed: x })}>{x}×</button>
          ))}
        </div>
      </div>

      <div className="qv-stream" ref={scrollRef}>
        {idle && (
          <div className="qv-resume">
            <p>Session {SESSION} is bound to this quest (workspace <code>dir:world</code>, per the companion's kanban record). Resuming sends the prompt below over the port — the same call a real ACP client would make.</p>
            <button
              className="btn primary"
              onClick={() => port.prompt(SESSION, 'Resume the landscape sweep — survivors table first, then close out the graveyard.')}
            >
              Resume sweep
            </button>
          </div>
        )}

        {session.turns.map((t) => <Turn key={t.id} t={t} />)}

        {session.permission && <PermissionCard req={session.permission} />}
        {session.unlockOffer && <UnlockCard offer={session.unlockOffer} />}
        {session.claims && session.status !== 'working' && <ClaimsPanel claims={session.claims} status={session.status} />}
      </div>

      {!idle && session.status !== 'done' && (
        <div className="qv-composer">
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') send(e.shiftKey ? 'queue' : 'steer') }}
            placeholder="steer (Enter) interrupts now · queue (Shift+Enter) delivers at the next boundary"
          />
          <button className="btn primary" onClick={() => send('steer')}>Steer</button>
          <button className="btn" onClick={() => send('queue')}>Queue</button>
        </div>
      )}
    </div>
  )
}

function Turn({ t }) {
  if (t.kind === 'user') return <div className="turn user"><span className="who">you</span>{t.text}</div>
  if (t.kind === 'say') return <div className="turn say"><span className="who">hermes</span>{t.text}{!t.done && <span className="cursor" />}</div>
  if (t.kind === 'think')
    return (
      <details className="turn think">
        <summary>thinking {!t.done && <span className="cursor" />}</summary>
        <div className="think-body">{t.text}</div>
      </details>
    )
  if (t.kind === 'tool')
    return (
      <div className="turn tool">
        <span className="tool-name">{t.name}</span>
        <span className="tool-args">{t.args}</span>
        {t.result ? <span className="tool-result">→ {t.result}</span> : <span className="cursor" />}
      </div>
    )
  if (t.kind === 'plan')
    return (
      <div className="turn plan">
        <span className="who">plan</span>
        <ol>{t.items.map((it, i) => <li key={i}>{it}</li>)}</ol>
      </div>
    )
  if (t.kind === 'memory') return <div className="turn memory"><span className="who">memory</span>{t.text}</div>
  if (t.kind === 'error') return <div className="turn error"><span className="who">tool error</span>{t.text}</div>
  if (t.kind === 'warn') return <div className="turn warn">{t.text}</div>
  if (t.kind === 'event') return <div className="turn event">{t.text}</div>
  if (t.kind === 'steer') return <div className="turn steer"><span className="who">steer</span>{t.text}</div>
  if (t.kind === 'queue') return <div className="turn queue"><span className="who">queued</span>{t.text}</div>
  return null
}

function PermissionCard({ req }) {
  const [left, setLeft] = useState(Math.ceil((req.expiresAt - Date.now()) / 1000))
  useEffect(() => {
    const iv = setInterval(() => setLeft(Math.max(0, Math.ceil((req.expiresAt - Date.now()) / 1000))), 500)
    return () => clearInterval(iv)
  }, [req])
  return (
    <div className="perm-card">
      <div className="perm-head">
        <span className="chip hermes">acp request_permission</span>
        <span className="mono-sm dim">timeout → deny in {left}s (documented)</span>
      </div>
      <div className="perm-title">{req.title}</div>
      <div className="perm-detail mono-sm">{req.detail}</div>
      <div className="perm-cat mono-sm">forge trust category: {req.category}</div>
      <div className="perm-actions">
        <button className="btn primary" onClick={() => req.answer('once')}>Allow once</button>
        <button className="btn" onClick={() => req.answer('always')}>Allow always</button>
        <button className="btn danger" onClick={() => req.answer('deny')}>Deny</button>
      </div>
    </div>
  )
}

function UnlockCard({ offer }) {
  const patchSession = useStore((s) => s.patchSession)
  const toast = useStore((s) => s.toast)
  function resolve(yes) {
    if (yes) {
      grant(offer.category, { session: SESSION })
      toast(`Trust granted: ${offer.category} auto-runs from now on (revocable)`, 'ok')
    } else {
      declineGrant(offer.category, { session: SESSION })
    }
    patchSession({ unlockOffer: null })
  }
  return (
    <div className="unlock-card">
      <div className="perm-head">
        <span className="chip forge">forge trust unlock</span>
      </div>
      <div className="perm-title">{offer.text}</div>
      <div className="perm-actions">
        <button className="btn primary" onClick={() => resolve(true)}>Grant — auto-run</button>
        <button className="btn" onClick={() => resolve(false)}>Keep asking</button>
      </div>
    </div>
  )
}

function ClaimsPanel({ claims, status }) {
  const [challenging, setChallenging] = useState(null)
  const [comment, setComment] = useState('')
  const allConfirmed = claims.claims.every((c) => c.verdict === 'confirmed')

  function challenge(c) {
    port.prompt(SESSION, `challenge ${c.id}: ${comment || 'cite something stronger than press for this.'}`)
    setChallenging(null)
    setComment('')
  }

  return (
    <div className="claims-panel">
      <div className="claims-head">
        <span>Claim review — {claims.doc.replace('world/docs/findings/', '')}</span>
        <span className="mono-sm dim">confirm, or challenge to steer · citations must resolve or checkpoint fails</span>
      </div>
      {claims.claims.map((c) => (
        <div key={c.id} className={`claim ${c.verdict || ''} ${c.flag ? 'flagged' : ''}`}>
          <div className="claim-top">
            <span className="mono-sm dim">{c.id}</span>
            <span className="claim-text">{c.text} {c.revised && <span className="chip ok sm-chip">revised</span>}</span>
          </div>
          <div className="claim-bottom">
            <span className="claim-cites mono-sm">{c.citations.map((s) => `[${s}]`).join(' ')}</span>
            {c.flag && <span className="claim-flag mono-sm">⚑ {c.flag}</span>}
            {c.verdict === 'confirmed' ? (
              <span className="chip ok sm-chip">confirmed</span>
            ) : (
              <span className="claim-actions">
                <button className="btn sm primary" onClick={() => claimVerdict(c.id, 'confirmed')}>Confirm</button>
                <button className="btn sm" onClick={() => setChallenging(challenging === c.id ? null : c.id)}>Challenge</button>
              </span>
            )}
          </div>
          {challenging === c.id && (
            <div className="claim-challenge">
              <input
                autoFocus
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter') challenge(c) }}
                placeholder="say what's wrong — this steers the session"
              />
              <button className="btn sm primary" onClick={() => challenge(c)}>Send challenge</button>
            </div>
          )}
        </div>
      ))}
      {allConfirmed && status === 'claims' && (
        <div className="claims-finalize">
          <button className="btn primary" onClick={() => port.prompt(SESSION, 'finalize')}>
            Finalize quest — close q-01 & autosave
          </button>
          <span className="mono-sm dim">completion fires the checkpoint; watch the manifest in the Save Inspector</span>
        </div>
      )}
    </div>
  )
}
