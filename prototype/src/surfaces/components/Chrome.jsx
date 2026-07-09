import React from 'react'
import { useStore } from '../../store.js'

const TABS = [
  { id: 'hearth', label: 'Hearth' },
  { id: 'quest', label: 'Quest' },
  { id: 'loom', label: 'Loom' },
  { id: 'inspector', label: 'Save Inspector' },
]

export default function Chrome() {
  const screen = useStore((s) => s.screen)
  const setScreen = useStore((s) => s.setScreen)
  const reviewQueue = useStore((s) => s.reviewQueue)
  const session = useStore((s) => s.session)
  const openReview = useStore((s) => s.openReview)

  const status =
    session.status === 'working' ? ['working', 'work'] :
    session.status === 'claims' ? ['claims await you', 'hot'] :
    session.status === 'done' ? ['idle · quest closed', 'ok'] : ['steady', 'dim']

  return (
    <header className="chrome">
      <span className="chrome-brand">forge · slot 01</span>
      <nav className="chrome-tabs">
        {TABS.map((t) => (
          <button key={t.id} className={`chrome-tab ${screen === t.id ? 'on' : ''}`} onClick={() => setScreen(t.id)}>
            {t.label}
          </button>
        ))}
      </nav>
      <div className="chrome-right">
        {reviewQueue.length > 0 && (
          <button className="chrome-review" onClick={() => openReview(reviewQueue[0].id)}>
            review queue · {reviewQueue.length}
          </button>
        )}
        <span className={`chip ${status[1]}`}>hermes · {status[0]}</span>
      </div>
    </header>
  )
}
