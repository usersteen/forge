import React, { useEffect } from 'react'
import { useStore } from './store.js'
import { port } from './companion/port.js'
import BootScreen from './surfaces/BootScreen.jsx'
import Hearth from './surfaces/Hearth.jsx'
import QuestView from './surfaces/QuestView.jsx'
import Loom from './surfaces/Loom.jsx'
import SaveInspector from './surfaces/SaveInspector.jsx'
import Chrome from './surfaces/components/Chrome.jsx'
import ReviewDrawer from './surfaces/components/ReviewDrawer.jsx'
import Toasts from './surfaces/components/Toasts.jsx'

// Adapter: CompanionPort events → UI store. The only place session_update
// events become React state; screens never talk to the mock directly.
const streamKeys = new Map()
function installAdapter() {
  const st = () => useStore.getState()
  port.onSessionUpdate((e) => {
    if (e.kind === 'plan') {
      st().addTurn({ kind: 'plan', items: e.items, done: true })
    } else if (e.kind.endsWith('_start')) {
      const kind = e.kind.startsWith('thinking') ? 'think' : 'say'
      streamKeys.set(e.key, st().addTurn({ kind, text: '', done: false }))
    } else if (e.kind.endsWith('_chunk')) {
      const id = streamKeys.get(e.key)
      if (id) st().updateTurn(id, (t) => ({ ...t, text: t.text + (t.text ? ' ' : '') + e.chunk }))
    } else if (e.kind.endsWith('_end')) {
      const id = streamKeys.get(e.key)
      if (id) st().updateTurn(id, (t) => ({ ...t, done: true }))
      streamKeys.delete(e.key)
    } else if (e.kind === 'tool_call') {
      streamKeys.set('tool-' + e.key, st().addTurn({ kind: 'tool', name: e.name, args: e.args, result: null, done: false }))
    } else if (e.kind === 'tool_result') {
      const id = streamKeys.get('tool-' + e.key)
      if (id) st().updateTurn(id, (t) => ({ ...t, result: e.result, done: true }))
      streamKeys.delete('tool-' + e.key)
    }
  })
  port.onPermissionRequest((req) => {
    st().patchSession({ permission: req })
  })
}

let adapterInstalled = false

export default function App() {
  const screen = useStore((s) => s.screen)

  useEffect(() => {
    if (!adapterInstalled) {
      adapterInstalled = true
      installAdapter()
      const demo = new URLSearchParams(window.location.search).get('demo')
      if (demo === 'auto') {
        import('./autotest.js').then((m) => m.runAutotest())
      }
      if (demo === 'auto' || demo === 'capture') {
        // hook for scripts/capture.mjs and the self-test: pace the session
        window.__store = useStore
      }
    }
  }, [])

  if (screen === 'boot') return <><BootScreen /><Toasts /></>

  return (
    <div className="app">
      <Chrome />
      <main className="app-main">
        {screen === 'hearth' && <Hearth />}
        {screen === 'quest' && <QuestView />}
        {screen === 'loom' && <Loom />}
        {screen === 'inspector' && <SaveInspector />}
      </main>
      <ReviewDrawer />
      <Toasts />
    </div>
  )
}
