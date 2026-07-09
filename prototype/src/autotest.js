// Self-test harness: open /?demo=auto and the whole demo path drives itself
// through the same store/port calls the buttons make, reporting into
// #autotest-log and document.title (AUTOTEST PASS / FAIL). Used headlessly:
//   msedge --headless=new --dump-dom --virtual-time-budget=120000 http://localhost:5199/?demo=auto
import { useStore } from './store.js'
import { vfs } from './vfs.js'
import { port } from './companion/port.js'
import { runBoot, repairSeededDiscrepancy } from './forge-layer/boot.js'
import { grant } from './forge-layer/trust.js'
import { panelMeta, layout } from './forge-layer/panels.js'
import { runChecks } from './forge-layer/checks.js'
import { applyPanelInstall, applyPanelRevision, claimVerdict } from './companion/script.js'
import { appendEntry } from './forge-layer/ledger.js'

const S = () => useStore.getState()

function el() {
  let e = document.getElementById('autotest-log')
  if (!e) {
    e = document.createElement('pre')
    e.id = 'autotest-log'
    e.style.cssText = 'position:fixed;bottom:0;left:0;max-height:40vh;overflow:auto;background:#000;color:#5cd6a7;font:10px monospace;padding:6px;z-index:99;margin:0'
    document.body.appendChild(e)
  }
  return e
}
const lines = []
function log(m) {
  lines.push(m)
  el().textContent = lines.join('\n')
}
function assert(cond, label) {
  log((cond ? 'PASS  ' : 'FAIL  ') + label)
  if (!cond) throw new Error('assert failed: ' + label)
}
function waitFor(fn, label, timeout = 110000) {
  return new Promise((resolve, reject) => {
    const t0 = Date.now()
    const iv = setInterval(() => {
      try {
        if (fn()) {
          clearInterval(iv)
          resolve()
        } else if (Date.now() - t0 > timeout) {
          clearInterval(iv)
          reject(new Error('timeout waiting: ' + label))
        }
      } catch (e) {
        clearInterval(iv)
        reject(e)
      }
    }, 80)
  })
}

export async function runAutotest() {
  try {
    log('== autotest: boot ==')
    const rep = runBoot()
    assert(rep.fails.length === 2, 'boot detects exactly 2 seeded failures (docs_in_nav, untagged_docs)')
    assert(rep.warns.length === 1, 'boot warns on 1 unreviewed pending skill')
    assert(rep.results.some((r) => r.id === 'pair_memory' && r.status === 'info'), 'pairing reports memory drift as info')
    repairSeededDiscrepancy()
    assert(runChecks().filter((r) => r.status === 'fail').length === 0, 'repair clears both failures')
    S().setBoot({ report: rep, resolution: 'repaired' })
    S().setScreen('hearth')
    S().patchSession({ speed: 10 })

    // auto-answer permission + unlock as they appear
    useStore.subscribe((st) => {
      if (st.session.permission) {
        const p = st.session.permission
        setTimeout(() => p.answer && p.answer('once'), 0)
      }
      if (st.session.unlockOffer) {
        setTimeout(() => {
          grant('source-fetch', { session: 's-042' })
          S().patchSession({ unlockOffer: null })
        }, 0)
      }
    })

    log('== quest session ==')
    port.prompt('s-042', 'Resume the landscape sweep — survivors table first, then close out the graveyard.')
    await waitFor(() => S().session.status === 'claims', 'session reaches claim review')
    assert(vfs.exists('world/docs/findings/post-shakeout-landscape.md'), 'findings doc written by companion')
    assert(vfs.readJSON('world/sources/index.json').length === 14, '4 source records added (10→14)')
    const memChars = vfs.read('home/memories/MEMORY.md').length
    assert(memChars <= 2200, `memory stayed under cap after consolidation (${memChars}/2200)`)
    assert(S().session.turns.some((t) => t.kind === 'error' && /memory_overflow/.test(t.text)), 'overflow error surfaced from the memory tool')
    assert(vfs.readJSON('world/state/trust.json').categories['source-fetch'].granted, 'trust unlock granted at 5/5')

    log('== challenge → revision ==')
    port.prompt('s-042', 'challenge c3: cite the repo banner — press alone will not carry a date.')
    await waitFor(() => S().session.status === 'claims' && S().session.claims.claims.find((c) => c.id === 'c3').revised, 'c3 revised')
    assert(vfs.readJSON('world/state/contradictions.json').items.find((x) => x.id === 'x-02').status === 'resolved', 'contradiction x-02 resolved')
    for (const c of S().session.claims.claims) claimVerdict(c.id, 'confirmed')

    log('== finalize → checkpoint ==')
    port.prompt('s-042', 'finalize')
    await waitFor(() => S().session.status === 'done', 'finalize completes')
    const manifest = vfs.readJSON('world/state/manifest.json')
    assert(manifest.session === 's-042', 'checkpoint rewrote the manifest for s-042')
    assert(vfs.readJSON('world/state/tasks.json').quests.find((q) => q.id === 'q-01').status === 'done', 'quest q-01 closed')
    assert(vfs.exists('home/pending/skills/pk-0501/SKILL.md'), 'new skill staged under pending (write_approval)')

    log('== review queue: skill + proposed panel ==')
    await waitFor(() => S().reviewQueue.some((r) => r.kind === 'panel'), 'companion proposed the citation-strength panel')
    for (const item of [...S().reviewQueue]) {
      if (item.kind === 'skill') {
        port.home.skills.approve(item.pendingId)
        appendEntry({ type: 'skill', summary: `autotest: approved ${item.pendingId}`, refs: [] })
      } else if (item.kind === 'panel') applyPanelInstall(item)
      S().resolveReview(item.id)
    }
    port.home.skills.approve('pk-0412') // the seeded pending skill
    assert(vfs.exists('home/skills/research/shutdown-date-verification/SKILL.md'), 'approved skill landed in home/skills/')
    assert(layout().includes('citation-strength'), 'proposed panel mounted into the layout')

    log('== player-requested panel ==')
    port.prompt('s-042', 'panel request: show me the pulse of the ledger')
    await waitFor(() => S().reviewQueue.some((r) => r.kind === 'panel'), 'ledger-pulse proposal arrives')
    for (const item of [...S().reviewQueue].filter((r) => r.kind === 'panel')) {
      applyPanelInstall(item)
      S().resolveReview(item.id)
    }
    assert(layout().includes('ledger-pulse'), 'requested panel mounted')

    log('== picker revision → v2 ==')
    port.prompt('s-042', 'panel revise freshness-radar [div.row.stale]: stale should mean 14 days, sort stalest first')
    await waitFor(() => S().reviewQueue.some((r) => r.kind === 'panel-rev'), 'revision diff arrives')
    for (const item of [...S().reviewQueue].filter((r) => r.kind === 'panel-rev')) {
      applyPanelRevision(item)
      S().resolveReview(item.id)
    }
    assert(panelMeta('freshness-radar').version === 2, 'freshness radar at v2')

    log('== final integrity ==')
    const final = runChecks()
    assert(final.filter((r) => r.status === 'fail').length === 0, 'no failed invariants at end of run')
    assert(layout().length === 5, 'base holds 5 panels')
    log('AUTOTEST PASS')
    document.title = 'AUTOTEST PASS'
  } catch (e) {
    log('AUTOTEST FAIL: ' + e.message)
    document.title = 'AUTOTEST FAIL'
  }
}
