import React, { useEffect, useState } from 'react'
import { useStore } from '../store.js'
import { useVfs } from '../vfs.js'
import { runBoot, repairSeededDiscrepancy, proceedFlagged } from '../forge-layer/boot.js'
import { soulLines } from '../mock-hermes/soul.js'
import { usage } from '../mock-hermes/memory.js'
import { skillsList } from '../mock-hermes/skills.js'

const ICONS = { pass: '✓', fail: '✗', warn: '△', info: 'ℹ' }

export default function BootScreen() {
  const setScreen = useStore((s) => s.setScreen)
  const setBoot = useStore((s) => s.setBoot)
  const toast = useStore((s) => s.toast)
  const files = useVfs((s) => s.files)
  const manifest = JSON.parse(files['world/state/manifest.json'].content)
  const tasks = JSON.parse(files['world/state/tasks.json'].content)

  const [phase, setPhase] = useState('slot') // slot | checking | verdict | repaired
  const [shown, setShown] = useState([])
  const [report, setReport] = useState(null)

  const openQuests = tasks.quests.filter((q) => q.status !== 'done').length
  const doneQuests = tasks.quests.filter((q) => q.status === 'done').length

  async function startCheck() {
    setPhase('checking')
    const rep = runBoot()
    setReport(rep)
    for (let i = 0; i < rep.results.length; i++) {
      await new Promise((r) => setTimeout(r, 240))
      setShown((prev) => [...prev, rep.results[i]])
    }
    setPhase('verdict')
  }

  function doRepair() {
    const results = repairSeededDiscrepancy()
    const rep = { results, fails: results.filter((r) => r.status === 'fail'), warns: results.filter((r) => r.status === 'warn') }
    setReport(rep)
    setShown(results)
    setPhase('repaired')
    toast('Save repaired: 2 fixes applied, discrepancy + repair logged to ledger', 'ok')
  }

  function enter(resolution) {
    if (resolution === 'flagged') proceedFlagged(report.fails)
    setBoot({ report, resolution })
    setScreen('hearth')
  }

  const fails = report?.fails?.length ?? 0

  return (
    <div className="boot">
      <div className="boot-card">
        <div className="boot-head">
          <span className="boot-slot">Slot 01 · co-op campaign</span>
          {phase === 'slot' && <span className="chip dim">integrity unverified</span>}
          {phase === 'checking' && <span className="chip hot">checking…</span>}
          {phase === 'verdict' && (fails > 0 ? <span className="chip risk">integrity check failed</span> : <span className="chip ok">integrity ✓</span>)}
          {phase === 'repaired' && <span className="chip ok">repaired · integrity ✓</span>}
        </div>

        <div className="boot-pair">
          <div className="boot-pair-col">
            <div className="boot-k">world</div>
            <div className="boot-v">{tasks.world}</div>
            <div className="boot-k">quests</div>
            <div className="boot-v">{openQuests} active · {doneQuests} done</div>
            <div className="boot-k">last save</div>
            <div className="boot-v">{manifest.session} · {manifest.savedAt.slice(0, 16).replace('T', ' ')}</div>
          </div>
          <div className="boot-pair-col">
            <div className="boot-k">companion profile</div>
            <div className="boot-v">hermes · {manifest.pairing.profile}</div>
            <div className="boot-k">fingerprints at save</div>
            <div className="boot-v mono-sm">soul {manifest.pairing.soulLines}L · mem {manifest.pairing.memoryChars}ch · {manifest.pairing.skillCount} skills</div>
            <div className="boot-k">now</div>
            <div className="boot-v mono-sm">soul {soulLines()}L · mem {usage('MEMORY').chars}ch · {skillsList().length} skills</div>
          </div>
        </div>

        {phase === 'slot' && (
          <div className="boot-actions">
            <button className="btn primary" onClick={startCheck}>Load save — run integrity check</button>
            <div className="boot-note">Boot is load-with-verify (Forge layer). The manifest below was written by the last checkpoint; every assert is a pure predicate over file state — no model.</div>
          </div>
        )}

        {phase !== 'slot' && (
          <div className="boot-checks">
            {shown.map((r) => (
              <div key={r.id} className={`boot-check ${r.status}`}>
                <span className="bc-icon">{ICONS[r.status]}</span>
                <span className="bc-label">{r.label}</span>
                {r.detail && <span className="bc-detail">— {r.detail}</span>}
              </div>
            ))}
          </div>
        )}

        {phase === 'verdict' && fails > 0 && (
          <div className="boot-banner">
            <div className="boot-banner-title">Corrupted save — {fails} failed assert{fails > 1 ? 's' : ''}</div>
            <div className="boot-banner-body">
              Root cause: session s-041 crashed mid-write on 07-05, leaving a working note untagged and unfiled.
              Silent inheritance is how continuity systems rot — repair now, or proceed flagged (logged either way).
            </div>
            <div className="boot-actions row">
              <button className="btn primary" onClick={doRepair}>Repair now ({fails} fixes)</button>
              <button className="btn" onClick={() => enter('flagged')}>Proceed flagged</button>
            </div>
          </div>
        )}

        {phase === 'verdict' && fails === 0 && (
          <div className="boot-actions">
            <button className="btn primary" onClick={() => enter('clean')}>Continue</button>
          </div>
        )}

        {phase === 'repaired' && (
          <div className="boot-actions">
            <button className="btn primary" onClick={() => enter('repaired')}>Continue</button>
          </div>
        )}
      </div>
      <div className="boot-foot">forge habitat prototype · the save file is the ground truth · everything on screen is derived from world/ and home/</div>
    </div>
  )
}
