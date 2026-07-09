// The scripted mock companion. This module IS the "LLM" of the prototype: a
// deterministic timeline that emits ACP-shaped events through the port and
// touches state only through mock-hermes mechanics (memory caps, skill
// staging) and session tool calls (world writes). No behavior here may exceed
// what the Fidelity Contract allows the real companion.
import { emit, requestPermission } from './port.js'
import { useStore } from '../store.js'
import { vfs } from '../vfs.js'
import * as memory from '../mock-hermes/memory.js'
import * as skills from '../mock-hermes/skills.js'
import * as sessions from '../mock-hermes/sessions.js'
import { recordApproval, isGranted, grant, declineGrant } from '../forge-layer/trust.js'
import { appendEntry } from '../forge-layer/ledger.js'
import { runCheckpoint } from '../forge-layer/checkpoint.js'
import { installPanel, revisePanel } from '../forge-layer/panels.js'
import { writeClaims, setVerdict, completeQuest } from '../forge-layer/claims.js'

const S = () => useStore.getState()
const SESSION = 's-042'
const SLUG = 'post-shakeout-landscape'

const sleep = (ms) =>
  new Promise((r) => setTimeout(r, ms / (S().session.speed || 1)))

let questStarted = false
let steerInbox = []
let queueInbox = []

// ---- streaming helpers (ACP session_update shapes) ----
async function stream(kind, text, extra = {}) {
  const key = Math.random().toString(36).slice(2, 8)
  emit({ type: 'session_update', sessionId: SESSION, kind: `${kind}_start`, key, ...extra })
  const words = text.split(' ')
  let buf = ''
  for (let i = 0; i < words.length; i++) {
    buf += (i ? ' ' : '') + words[i]
    if (i % 3 === 2 || i === words.length - 1) {
      emit({ type: 'session_update', sessionId: SESSION, kind: `${kind}_chunk`, key, chunk: buf })
      buf = ''
      await sleep(55)
    }
  }
  emit({ type: 'session_update', sessionId: SESSION, kind: `${kind}_end`, key })
}
const think = (t) => stream('thinking', t)
const say = (t) => stream('message', t)

async function tool(name, args, result, ms = 900) {
  const key = Math.random().toString(36).slice(2, 8)
  emit({ type: 'session_update', sessionId: SESSION, kind: 'tool_call', key, name, args })
  S().patchSession({ toolCount: S().session.toolCount + 1 })
  await sleep(ms)
  emit({ type: 'session_update', sessionId: SESSION, kind: 'tool_result', key, result })
}

function note(text, tone = 'event') {
  S().addTurn({ kind: tone, text, done: true })
}

async function drainInboxes() {
  if (steerInbox.length) {
    const msgs = steerInbox.splice(0)
    for (const m of msgs) await say(`Steering taken: “${m}”. Adjusting now.`)
  }
  if (queueInbox.length) {
    const msgs = queueInbox.splice(0)
    for (const m of msgs) await say(`Picking up your queued note: “${m}”.`)
  }
}

// ---- prompt router (everything arrives as a prompt, like a real session) ----
export function handlePrompt(sessionId, text, mode = 'steer') {
  if (!questStarted && /resume|start/i.test(text)) {
    questStarted = true
    runQuest(text)
    return
  }
  if (text.startsWith('challenge ')) {
    const m = text.match(/^challenge (c\d+): ([\s\S]+)$/)
    if (m) runChallenge(m[1], m[2])
    return
  }
  if (text.startsWith('finalize')) {
    runFinalize()
    return
  }
  if (text.startsWith('panel request: ')) {
    runPanelRequest(text.slice('panel request: '.length))
    return
  }
  if (text.startsWith('panel revise ')) {
    const m = text.match(/^panel revise ([\w-]+) \[(.+?)\]: ([\s\S]+)$/)
    if (m) runPanelRevision(m[1], m[2], m[3])
    return
  }
  // mid-session steering / queueing
  if (mode === 'queue') queueInbox.push(text)
  else steerInbox.push(text)
  S().addTurn({ kind: mode, text, done: true })
}

// =====================================================================
// The live quest: q-01 — map the post-shakeout orchestrator landscape
// =====================================================================
async function runQuest(userText) {
  const st = S()
  st.patchSession({ status: 'working' })
  sessions.newSession({ id: SESSION })
  sessions.appendMessage(SESSION, 'user', userText)
  st.addTurn({ kind: 'user', text: userText, done: true })

  emit({
    type: 'session_update', sessionId: SESSION, kind: 'plan',
    items: [
      'Survivors: confirm differentiation with a primary source each',
      'Graveyard: close out remaining shutdowns',
      'Decompose findings into claims, file with citations',
      'Flag any contradictions the moment they appear',
    ],
  })
  await sleep(700)

  await think(
    'Nine candidate survivors from the last sweep. Four still cite stale or secondary sources. The fastest path is one search to refresh the candidate list, then a single batched fetch of the four weak spots — that batch needs a permission ask, source-fetch is not granted yet.'
  )
  await say('Resuming the landscape sweep. One search to refresh candidates, then I\'ll want a batch fetch for the four weak confirmations.')

  await tool('web_search', '"agent orchestrator" status shutdown acquired July 2026', '9 candidates · 4 need fresh primary confirmation (Conductor, Vibe Kanban, cmux, Warp Oz)', 1200)
  await drainInboxes()

  // ---- the permission moment (once/always/deny, timeout→deny) ----
  const answer = await requestPermission({
    sessionId: SESSION,
    title: 'Fetch 4 sources (batched web_browse)',
    detail: 'conductor.build/pricing · press: vibe-kanban shutdown · cmux.com · warp.dev/blog/oz',
    category: 'source-fetch',
  })
  S().patchSession({ permission: null })

  if (answer.choice === 'deny') {
    note(answer.timedOut ? 'Permission timed out → denied by default (documented ACP bridge behavior).' : 'Permission denied.', 'event')
    await say('Understood — no live fetch. s-040 captured these four pages during its sweep; I\'ll file source records from those cached captures and mark them with the older retrievedAt. Fresher confirmation stays on the quest as a follow-up.')
    addSources()
    note('4 source records filed from s-040 cached captures (no live fetch) → world/sources/index.json.', 'event')
  } else {
    const hitThreshold = recordApproval('source-fetch', { session: SESSION, answer: answer.choice })
    if (hitThreshold) {
      S().patchSession({
        unlockOffer: {
          category: 'source-fetch',
          title: 'Trust unlock — Forge layer',
          text: 'You\'ve approved 5 source-fetch batches. Auto-run them from now on? Recorded in state/trust.json, revocable, every auto-run gets a ledger entry.',
        },
      })
    }
    await tool('web_browse', 'batch: conductor.build/pricing, techweekly.example/vibe-kanban-shuts-down', '2 pages fetched · excerpts captured', 1400)
    await tool('web_browse', 'batch: cmux.com, warp.dev/blog/oz-multi-harness', '2 pages fetched · excerpts captured', 1200)
    addSources()
    note('4 source records filed → world/sources/index.json (fetch receipts with retrievedAt stamps).', 'event')
  }
  await drainInboxes()

  // ---- memory fidelity moment: overflow → consolidate → retry ----
  // Nothing here is staged: the op really runs against the capped file, the
  // error is the tool's own, and the consolidation genuinely frees the room.
  await think('Two durable lessons this sweep: Conductor\'s pricing cadence, and the press-vs-repo mismatch pattern on shutdown claims. Memory first, while it\'s hot.')
  const entry1 =
    '- Conductor pivoted to enterprise seats June 2026; pricing page changes at quarter-start, re-check monthly and stamp retrievedAt on every excerpt taken from it.'
  let res = memory.memoryOp({ op: 'add', file: 'MEMORY', text: entry1 })
  if (!res.ok && res.error === 'memory_overflow') {
    S().addTurn({ kind: 'error', text: `memory tool error: memory_overflow — ${res.detail}`, done: true })
    await think('Cap hit. The two source-hygiene entries overlap — consolidating them frees enough room to keep both lessons.')
    memory.memoryOp({
      op: 'replace',
      file: 'MEMORY',
      match: '- Secondary sources are allowed for color, never for load-bearing dates or numbers.\n- Contradiction entries need both quotes verbatim, not paraphrases.',
      text: '- Secondary = color only; contradictions keep both quotes verbatim.',
    })
    memory.memoryOp({
      op: 'remove',
      file: 'MEMORY',
      match: 'My longest useful search chain so far',
    })
    memory.memoryOp({
      op: 'remove',
      file: 'MEMORY',
      match: 'Player timezone is US-Central',
    })
    res = memory.memoryOp({ op: 'add', file: 'MEMORY', text: entry1 })
    if (res.ok) {
      S().addTurn({
        kind: 'memory',
        text: `consolidated 2 entries, removed 2 stale → retry ✓ — ${res.usage.chars}/${res.usage.cap} chars. Saved to disk now; enters context next session (frozen snapshot).`,
        done: true,
      })
    }
  } else if (res.ok) {
    S().addTurn({ kind: 'memory', text: `memory add ✓ — ${res.usage.chars}/${res.usage.cap} chars. Saved to disk now; enters context next session (frozen snapshot).`, done: true })
  }
  const entry2 =
    '- Press "shutdown" claims vs repo archive banners differ by weeks; always check the repo banner date before citing a shutdown month.'
  const res2 = memory.memoryOp({ op: 'add', file: 'MEMORY', text: entry2 })
  if (res2.ok) {
    S().addTurn({ kind: 'memory', text: `memory add ✓ — ${res2.usage.chars}/${res2.usage.cap} chars. Takes effect next session.`, done: true })
  } else {
    S().addTurn({ kind: 'error', text: `memory tool error: ${res2.error} — ${res2.detail}`, done: true })
  }

  // ---- contradiction surfacing ----
  await think('And there it is while drafting: the press piece says Vibe Kanban shut down in March, but the repo banner I filed in June says archived April 14. That\'s a contradiction entry, not something to average.')
  const cx = vfs.readJSON('world/state/contradictions.json')
  cx.items.push({
    id: 'x-02',
    topic: 'Vibe Kanban shutdown date',
    a: { source: 'S-012', quote: 'quietly shut down in March' },
    b: { source: 'S-008', quote: 'archived by the owner on Apr 14, 2026' },
    status: 'open',
    quest: 'q-01',
  })
  vfs.writeJSON('world/state/contradictions.json', cx, { author: 'companion', op: 'contradiction flag' })
  note('Contradiction x-02 flagged: Vibe Kanban shutdown date (S-012 press vs S-008 repo banner). Visible in the contradiction-ledger panel.', 'warn')

  // ---- findings + claims ----
  await say('Drafting findings as claims now. doc-file trust is granted, so I\'m filing the tagged doc and nav entry directly — ledger gets the trail.')
  writeFindings()
  appendEntry({
    type: 'session',
    summary: 's-042: landscape findings filed as 5 claims with citations; contradiction x-02 open on Vibe Kanban dates.',
    refs: [`world/docs/findings/${SLUG}.md`],
    session: SESSION,
  })
  sessions.appendMessage(SESSION, 'assistant', 'Findings filed as five claims. One contradiction open (x-02, Vibe Kanban dates). Ready for your review.')
  await say('Five claims, each with its citation set. Claim review is open — c3 leans on a single press source, and I\'ve left the contradiction flag on it rather than papering over it.')
  S().patchSession({ status: 'claims', claims: readClaimsToStore() })
}

function readClaimsToStore() {
  return vfs.readJSON(`world/docs/findings/${SLUG}.claims.json`)
}

function addSources() {
  const src = vfs.readJSON('world/sources/index.json')
  src.push(
    { id: 'S-011', url: 'https://conductor.build/pricing', title: 'Conductor — pricing', retrievedAt: '2026-07-06', quest: 'q-01', excerpt: 'Free for individuals. Enterprise seats from $40/user/mo (June 2026 pivot).' },
    { id: 'S-012', url: 'https://techweekly.example/vibe-kanban-shuts-down', title: 'Vibe Kanban quietly shuts down', retrievedAt: '2026-07-06', quest: 'q-01', excerpt: 'Bloop’s open-source orchestrator quietly shut down in March.' },
    { id: 'S-013', url: 'https://cmux.com', title: 'cmux — native multi-agent terminal', retrievedAt: '2026-07-06', quest: 'q-01', excerpt: 'Free, native, cross-vendor. Attention routing across every harness you run.' },
    { id: 'S-014', url: 'https://warp.dev/blog/oz-multi-harness', title: 'Warp Oz — multi-harness orchestration', retrievedAt: '2026-07-06', quest: 'q-01', excerpt: 'Oz orchestrates cloud agents across vendors from a single surface.' }
  )
  vfs.writeJSON('world/sources/index.json', src, { author: 'companion', op: 'sources add' })
}

function writeFindings() {
  const doc = `---
layer: knowledge
audience: internal
produced-by: hermes/fs-01
session: s-042
quest: q-01
---

# Post-shakeout orchestrator landscape

Survivors cluster on three defensible positions; everything else consolidated
into the model vendors' first-party surfaces. Claims below; review pending.

- Nine orchestrators survive H1 2026 as standalone products; four are free and
  cross-vendor [S-010] [S-013] [S-014].
- Ona's team and technology joined OpenAI's Codex group [S-009].
- Vibe Kanban shut down in March 2026 [S-012].
- Sculptor's differentiation is container isolation with Pairing Mode [S-010].
- Surviving differentiation clusters: isolation, attention routing,
  cross-vendor neutrality [S-010] [S-013] [S-014].

Contradiction x-02 (Vibe Kanban dates) is open against claim three.
`
  vfs.write(`world/docs/findings/${SLUG}.md`, doc, { author: 'companion', op: 'findings file' })
  const nav = vfs.readJSON('world/docs/nav.json')
  nav.entries.push({ path: `world/docs/findings/${SLUG}.md`, title: 'Post-shakeout orchestrator landscape', kind: 'findings', quest: 'q-01' })
  vfs.writeJSON('world/docs/nav.json', nav, { author: 'companion', op: 'nav entry' })
  writeClaims(SLUG, {
    doc: `world/docs/findings/${SLUG}.md`,
    quest: 'q-01',
    claims: [
      { id: 'c1', text: 'Nine orchestrators survive H1 2026 as standalone products; four are free and cross-vendor.', citations: ['S-010', 'S-013', 'S-014'], verdict: null },
      { id: 'c2', text: "Ona's team and technology joined OpenAI's Codex group.", citations: ['S-009'], verdict: null },
      { id: 'c3', text: 'Vibe Kanban shut down in March 2026.', citations: ['S-012'], verdict: null, flag: 'single secondary source · contradiction x-02 open' },
      { id: 'c4', text: "Sculptor's differentiation is container isolation with Pairing Mode.", citations: ['S-010'], verdict: null },
      { id: 'c5', text: 'Surviving differentiation clusters: isolation, attention routing, cross-vendor neutrality.', citations: ['S-010', 'S-013', 'S-014'], verdict: null },
    ],
  })
}

// ---- claim challenge → revision (comment-steer in the review grammar) ----
async function runChallenge(claimId, comment) {
  S().patchSession({ status: 'working' })
  S().addTurn({ kind: 'steer', text: `challenge ${claimId}: ${comment}`, done: true })
  await think('Fair challenge — c3 cites press only while the repo banner in the save says April 14. The read of it: the product wind-down and the repo archive are two events, like Terragon all over again.')
  await tool('web_browse', 'github.com/BloopAI/vibe-kanban (re-check banner)', 'Banner confirmed: "archived by the owner on Apr 14, 2026"', 1000)
  const data = readClaimsToStore()
  const c = data.claims.find((x) => x.id === claimId)
  c.text = 'Vibe Kanban wound down as a product in March per press [S-012]; the repository was archived 2026-04-14 [S-008]. Two events — the press "shutdown" and the repo archive differ by weeks.'
  c.citations = ['S-008', 'S-012']
  c.verdict = null
  c.flag = null
  c.revised = true
  writeClaims(SLUG, data)
  // resolve the contradiction
  const cx = vfs.readJSON('world/state/contradictions.json')
  const x = cx.items.find((i) => i.id === 'x-02')
  x.status = 'resolved'
  x.resolution = 'March = product wind-down (press), Apr 14 = repo archive (banner). Both correct; different events.'
  x.resolvedAt = new Date().toISOString().slice(0, 10)
  vfs.writeJSON('world/state/contradictions.json', cx, { author: 'companion', op: 'contradiction resolve' })
  // patch the findings doc line to match
  const docPath = `world/docs/findings/${SLUG}.md`
  const doc = vfs
    .read(docPath)
    .replace('- Vibe Kanban shut down in March 2026 [S-012].', '- Vibe Kanban wound down in March (press) and its repo was archived 2026-04-14\n  (banner) — two events [S-008] [S-012].')
    .replace('Contradiction x-02 (Vibe Kanban dates) is open against claim three.', 'Contradiction x-02 resolved: product wind-down vs repo archive.')
  vfs.write(docPath, doc, { author: 'companion', op: 'findings revise' })
  await say('Claim three revised with both dates and both sources; contradiction x-02 resolved rather than averaged. Back to you for the verdict.')
  S().patchSession({ status: 'claims', claims: readClaimsToStore() })
}

// ---- finalize: quest done → skill staging → checkpoint → panel proposal ----
async function runFinalize() {
  const st = S()
  st.patchSession({ status: 'working' })
  completeQuest('q-01', { session: SESSION })
  sessions.appendMessage(SESSION, 'assistant', 'Quest q-01 closed. All five claims confirmed.')
  sessions.endSession(SESSION)
  note('Quest q-01 → done. Ledger entry written.', 'event')

  // Documented trigger: complex task (5+ tool calls) → skill auto-creation, staged under write_approval.
  await think(`That sweep took ${S().session.toolCount} tool calls and one correction. The press-vs-repo-date procedure generalizes — drafting it as a skill. write_approval is on, so it stages for review.`)
  skills.stagePendingSkill({
    id: 'pk-0501',
    action: 'create',
    target: 'home/skills/research/shutdown-date-verification/SKILL.md',
    content: NEW_SKILL,
    reason: 'Generalized from the c3 correction: press shutdown months vs repo archive banners',
    origin: 'auto-creation after complex task (9 tool calls)',
    session: SESSION,
  })
  st.pushReview({
    kind: 'skill',
    hermes: true,
    title: 'New skill: shutdown-date-verification',
    subtitle: 'Staged under home/pending/skills/pk-0501 — documented Hermes write-approval flow',
    pendingId: 'pk-0501',
  })
  st.toast('Skill staged for review: shutdown-date-verification', 'hermes')
  note('skill_manage create → staged at home/pending/skills/pk-0501/ (write_approval on). Review queue updated.', 'event')

  // Forge-layer autosave at the quest boundary.
  await sleep(600)
  const cp = runCheckpoint({ trigger: 'quest q-01 completion', session: SESSION })
  st.pulseCheckpoint()
  st.toast(cp.clean ? 'Checkpoint clean — manifest updated' : `Checkpoint: ${cp.fails.length} discrepancies`, cp.clean ? 'ok' : 'warn')
  note(`Autosave: checkpoint ran at the quest boundary (${cp.clean ? 'clean' : cp.fails.length + ' discrepancies'}, ${cp.results.filter((r) => r.status === 'warn').length} warnings). Manifest rewritten — watch it in the Save Inspector.`, 'event')

  // The Loom moment: proposal from observed pain.
  await sleep(800)
  await say('One more thing. Your challenge on c3 was the second time a press-only citation slipped to review. I drafted a panel that watches citation strength across all findings so weak cites surface in the base, before review. Code\'s in the review queue — sandboxed, read-only query API, propose-only like every panel.')
  st.pushReview({
    kind: 'panel',
    hermes: false,
    title: 'Panel proposal: Citation strength',
    subtitle: 'Companion-proposed from observed pain (2 press-only citations reached review). Forge-layer: world state, sandboxed iframe.',
    panel: {
      name: 'citation-strength',
      title: 'Citation strength',
      origin: 'companion-proposed',
      proposedFrom: 'Observed pain: press-only citations reached claim review twice (q-02, q-01/c3)',
      html: PANEL_CITATION_STRENGTH,
    },
  })
  st.toast('Panel proposed: Citation strength — review its code in the queue', 'ok')
  st.patchSession({ status: 'done' })
}

// ---- Loom: player asks for a panel in one sentence ----
async function runPanelRequest(text) {
  const st = S()
  st.patchLoom({ composerBusy: true })
  await sleep(2200)
  st.pushReview({
    kind: 'panel',
    hermes: false,
    title: 'Panel proposal: Ledger pulse',
    subtitle: `Player-requested: “${text}”. Forge-layer: world state, sandboxed iframe, read-only query API.`,
    panel: {
      name: 'ledger-pulse',
      title: 'Ledger pulse',
      origin: 'player-requested',
      proposedFrom: `Player: "${text}"`,
      html: PANEL_LEDGER_PULSE,
    },
  })
  st.patchLoom({ composerBusy: false, requested: true })
  st.toast('Panel proposed: Ledger pulse — code in the review queue', 'ok')
}

// ---- Loom: element-picker revision on the freshness radar ----
async function runPanelRevision(name, selector, comment) {
  const st = S()
  st.patchLoom({ composerBusy: true })
  await sleep(1800)
  st.pushReview({
    kind: 'panel-rev',
    hermes: false,
    title: 'Panel revision: Source freshness radar → v2',
    subtitle: `Picker on ${selector}: “${comment}”`,
    panel: { name: 'freshness-radar', html: PANEL_FRESHNESS_V2, revisionNote: comment },
  })
  st.patchLoom({ composerBusy: false })
  st.toast('Revision diff ready in the review queue', 'ok')
}

// ---- review-queue resolution handlers (called by the ReviewDialog) ----
export function applyPanelInstall(item) {
  installPanel({ ...item.panel, session: SESSION })
}
export function applyPanelRevision(item) {
  revisePanel({ name: item.panel.name, html: item.panel.html, revisionNote: item.panel.revisionNote, session: SESSION })
}
export function claimVerdict(claimId, verdict, comment) {
  const data = setVerdict(SLUG, claimId, verdict, comment)
  S().patchSession({ claims: data })
}

// =====================================================================
// Templates
// =====================================================================
const NEW_SKILL = `---
name: shutdown-date-verification
description: Reconcile press shutdown months with repo/banner dates
version: 1.0.0
metadata:
  hermes:
    tags: [research, contradictions]
    category: research
---

# Shutdown date verification

## When to Use
Any claim that a product or service "shut down" in a given month.

## Procedure
1. Treat the press month as the product wind-down, not the whole story.
2. Pull the repo archive banner and any status/changelog page; both carry
   their own dates.
3. File each date as its own claim; if they differ, log a contradiction and
   resolve it as distinct events rather than choosing a winner.

## Pitfalls
- Terragon and Vibe Kanban both looked like conflicts and were both
  two-event timelines. The pattern repeats; the average is always wrong.

## Verification
Every shutdown claim names its event (wind-down, read-only, archive) and
cites a source for that specific event.
`

const PANEL_CITATION_STRENGTH = `<style>
  body { margin:0; font:11.5px "Segoe UI",system-ui,sans-serif; color:#d6d0c6; background:transparent; }
  .row { display:flex; gap:8px; align-items:baseline; padding:5px 8px; border-bottom:1px solid #221e19; }
  .row:last-child { border-bottom:0; }
  .cid { font-family:ui-monospace,Consolas,monospace; font-size:10px; color:#6f675c; flex:none; width:56px; }
  .t { flex:1; min-width:0; overflow:hidden; text-overflow:ellipsis; white-space:nowrap; }
  .s { font-family:ui-monospace,Consolas,monospace; font-size:9.5px; flex:none; }
  .strong { color:#5cd6a7; } .weak { color:#f5b23b; } .single { color:#f37272; }
  .sum { font-family:ui-monospace,Consolas,monospace; font-size:10px; color:#857c6e; padding:5px 8px; }
</style>
<div id="sum" class="sum">loading…</div>
<div id="list"></div>
<script>
  function strength(citations) {
    if (citations.length >= 2) return ['strong', citations.length + ' sources'];
    return citations.length === 1 ? ['single', '1 source'] : ['single', 'uncited'];
  }
  function render(groups) {
    var list = document.getElementById('list'), sum = document.getElementById('sum');
    list.innerHTML = '';
    var weak = 0, total = 0;
    groups.forEach(function(g) {
      g.claims.forEach(function(c) {
        total++;
        var st = strength(c.citations);
        if (st[0] !== 'strong') weak++;
        var row = document.createElement('div');
        row.className = 'row';
        row.innerHTML = '<span class="cid">' + g.slug.slice(0, 6) + '/' + c.id + '</span><span class="t">' + c.text + '</span><span class="s ' + st[0] + '">' + st[1] + '</span>';
        list.appendChild(row);
      });
    });
    sum.textContent = total + ' claims · ' + weak + ' below two sources';
  }
  save.query('claims').then(render);
  save.subscribe('claims', render);
</script>`

const PANEL_LEDGER_PULSE = `<style>
  body { margin:0; font:11.5px "Segoe UI",system-ui,sans-serif; color:#d6d0c6; background:transparent; }
  .bars { display:flex; gap:6px; padding:8px; align-items:flex-end; height:56px; }
  .b { flex:1; display:flex; flex-direction:column; align-items:center; gap:3px; }
  .b i { display:block; width:100%; border-radius:3px 3px 0 0; background:#b45309; }
  .b span { font-family:ui-monospace,Consolas,monospace; font-size:9px; color:#857c6e; }
  .e { padding:4px 8px; border-top:1px solid #221e19; font-size:10.5px; color:#a89f92; display:flex; gap:8px; }
  .e .id { font-family:ui-monospace,Consolas,monospace; color:#6f675c; flex:none; }
</style>
<div id="bars" class="bars"></div>
<div id="tail"></div>
<script>
  function render(entries) {
    var byType = {};
    entries.forEach(function(e) { byType[e.type] = (byType[e.type] || 0) + 1; });
    var bars = document.getElementById('bars');
    bars.innerHTML = '';
    var max = Math.max.apply(null, Object.values(byType));
    Object.keys(byType).sort().forEach(function(t) {
      var b = document.createElement('div');
      b.className = 'b';
      b.innerHTML = '<i style="height:' + Math.max(6, (byType[t] / max) * 40) + 'px"></i><span>' + t.slice(0, 6) + ' ' + byType[t] + '</span>';
      bars.appendChild(b);
    });
    var tail = document.getElementById('tail');
    tail.innerHTML = '';
    entries.slice(-4).reverse().forEach(function(e) {
      var d = document.createElement('div');
      d.className = 'e';
      d.innerHTML = '<span class="id">' + e.id + '</span><span>' + e.summary + '</span>';
      tail.appendChild(d);
    });
  }
  save.query('ledger').then(render);
  save.subscribe('ledger', render);
</script>`

const PANEL_FRESHNESS_V2 = `<style>
  body { margin:0; font:11.5px "Segoe UI",system-ui,sans-serif; color:#d6d0c6; background:transparent; }
  .row { display:flex; align-items:center; gap:8px; padding:5px 6px; border-bottom:1px solid #221e19; }
  .row:last-child { border-bottom:0; }
  .age { font-family:ui-monospace,Consolas,monospace; font-size:10px; width:44px; text-align:right; color:#857c6e; flex:none; }
  .t { flex:1; min-width:0; white-space:nowrap; overflow:hidden; text-overflow:ellipsis; }
  .id { font-family:ui-monospace,Consolas,monospace; font-size:9.5px; color:#6f675c; flex:none; }
  .stale .age { color:#f5b23b; }
  .verystale .age { color:#f37272; }
  button { font:10px "Segoe UI",sans-serif; padding:2px 8px; border-radius:5px; border:1px solid rgba(245,158,11,.5); background:rgba(245,158,11,.08); color:#f5b23b; cursor:pointer; flex:none; }
  .sum { font-family:ui-monospace,Consolas,monospace; font-size:10px; color:#857c6e; padding:4px 6px 6px; }
</style>
<div id="sum" class="sum">loading…</div>
<div id="list"></div>
<script>
  var STALE_DAYS = 14; // v2: tightened from 30 per picker feedback
  function render(sources) {
    var now = Date.now(), list = document.getElementById('list'), sum = document.getElementById('sum');
    list.innerHTML = '';
    var stale = 0;
    sources
      .map(function(s) { return { s: s, days: Math.floor((now - new Date(s.retrievedAt).getTime()) / 86400000) }; })
      .sort(function(a, b) { return b.days - a.days; }) // v2: stalest first
      .forEach(function(x) {
        var s = x.s, days = x.days;
        var row = document.createElement('div');
        row.className = 'row' + (days > STALE_DAYS * 2 ? ' verystale' : days > STALE_DAYS ? ' stale' : '');
        var isStale = days > STALE_DAYS;
        if (isStale) stale++;
        row.innerHTML = '<span class="age">' + days + 'd</span><span class="t">' + s.title + '</span><span class="id">' + s.id + '</span>';
        if (isStale) {
          var b = document.createElement('button');
          b.textContent = 're-fetch';
          b.onclick = function() { save.propose({ kind: 'refetch-source', title: 'Re-fetch stale source ' + s.id, detail: s.url + ' — retrieved ' + s.retrievedAt + ' (' + days + ' days old)' }); b.textContent = 'proposed'; b.disabled = true; };
          row.appendChild(b);
        }
        list.appendChild(row);
      });
    sum.textContent = sources.length + ' sources · ' + stale + ' stale (>' + STALE_DAYS + 'd) · stalest first';
  }
  save.query('sources').then(render);
  save.subscribe('sources', render);
</script>`
