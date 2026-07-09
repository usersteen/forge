# Prototype spec — surfaces, seams, and what this build proves

**Authority chain:** `PRESSURE-TEST.md` (fidelity contract + spec changes) >
this document > the "One Save File" artifact. Where the artifact said
something the pressure test corrected, this build follows the correction.

---

## 1. Architecture

```
┌─ surfaces (React) ──────────────────────────────────────────┐
│  Boot · Hearth · Quest · Loom · Save Inspector              │
│  render ONLY from the VFS (the save) + ephemeral UI store   │
└──────────────┬───────────────────────────┬──────────────────┘
               │ CompanionPort (the seam)  │ forge-layer APIs
┌──────────────┴────────────┐   ┌──────────┴──────────────────┐
│ companion/ (scripted mock)│   │ forge-layer/                │
│  emits ACP-shaped events  │   │  checkpoint · boot · trust  │
│  behind the port          │   │  ledger · claims · panels   │
└──────────────┬────────────┘   └──────────┬──────────────────┘
┌──────────────┴────────────┐              │
│ mock-hermes/ (documented  │              │
│  mechanics only, doc-cited)│             │
└──────────────┬────────────┘              │
┌──────────────┴───────────────────────────┴──────────────────┐
│ vfs.js — the disk. Two roots, deliberately:                 │
│   world/  (repo volume)      home/  ($HERMES_HOME)          │
└─────────────────────────────────────────────────────────────┘
```

Hard boundary (the anti-LARP enforcement): `mock-hermes/` contains nothing
absent from the Fidelity Table; `forge-layer/` never presents its inventions
as Hermes features; the registry (`registry.js`) badges every path with its
provenance, and the Save Inspector renders that line at runtime.

## 2. The save is a pairing, not one file

Per pressure-test C1: a save slot = (world volume, companion profile).
`world/state/manifest.json` records companion **fingerprints** (soul lines,
memory chars, skill count) at checkpoint; boot verifies the pairing and
reports drift as **info** ("companion changed since last save") — true and
useful, because memory writes are immediate in Hermes and skills grow from
approvals at any time. Soul drift without a version record is a **fail**.

## 3. CompanionPort

```ts
interface CompanionPort {
  // Channel 1 — ACP-shaped (Hermes = server, we = client)
  prompt(sessionId, text, mode?): void          // steer | queue
  cancel(sessionId): void
  onSessionUpdate(cb): unsubscribe               // thinking/message chunks, tool_call/result, plan
  onPermissionRequest(cb): unsubscribe           // options: once | always | deny; timeout → deny

  // Channel 2 — documented $HERMES_HOME file surfaces (watched, not RPC'd)
  home: {
    soul(): string
    memory: { read(): usage; op(MemoryOp): Result }   // caps + overflow errors
    skills: { list; view; pending; diff; approve; deny; bundledManifest }
    sessionsSearch(q): RawExcerpt[]                   // raw excerpts, never summaries
  }
}
```

Everything the player does routes through `prompt()` (resume, steer, queue,
`challenge <id>: …`, `finalize`, `panel request: …`, `panel revise <name>
[selector]: …`) — the same single entry point a real ACP client gets. Skill
approval deliberately does NOT ride channel 1 (ACP doesn't carry it); it is a
file-surface interaction on channel 2.

## 4. Panel capability model (Rule 3 as amended)

- Panels are **world state**: `world/panels/<name>/{panel.json, panel.html}`
  plus `layout.json`. Install/revise happens only through the diff-review
  queue. Reinstalling the app reproduces the base from the save.
- Panels execute in `sandbox="allow-scripts"` iframes (no same-origin, no
  network) and receive exactly one capability, postMessaged in:
  `save.query(topic)`, `save.subscribe(topic, cb)`, `save.propose(mutation)`.
- Topics: tasks · sources · ledger (tail) · claims · contradictions · trust ·
  manifest. All read-only projections of the VFS.
- **Panels cannot write.** `propose()` lands in the same review queue as
  companion proposals. A panel is a lens plus a suggestion box, never an
  author. A badly-built panel can render garbage; it cannot corrupt the save.
- The element picker runs inside the panel (injected with the bridge) and
  reports a selector + text out; the revision arrives as a code diff → v2.

## 5. Checkpoint & boot (cross-author verification)

Two authors write world state: the **companion** (via session tool calls:
findings, sources, nav entries, contradictions) and the **app** (bookkeeping).
Checkpoint is deterministic forge-layer code verifying invariants over
companion-written state, then re-stamping the manifest:

| Invariant | On violation |
|---|---|
| tasks.json parses; open-quest count matches | fail |
| manifest's checkpoint entry exists in ledger | fail (missing) / warn (un-checkpointed entries after it) |
| nav refs resolve; every doc in nav; no untagged docs | fail |
| every `[S-###]` citation resolves to a source record | fail |
| panel layout ↔ panel dirs consistent | fail |
| pending skill writes unreviewed | warn |
| pairing fingerprints (soul / memory / skills) | fail (soul) / info (memory, skills drift) |

Triggers: quest completion, boot repair, session close. Boot = the same
battery + the corrupted-save banner + repair (which itself ends in a
checkpoint, because repair mutates the world).

## 6. What this prototype proves / doesn't

**Proves:** the three rules survive contact with a working app — durable state
as files, sessions as load-verify/play/save, every screen a projection (the
Save Inspector is the standing deletion-test); the documented Hermes
mechanics are enough to build the companion half against without inventing
behavior; claim review is a workable research-domain review grammar; and the
Loom loop (propose → diff → approve → mount → point → revise) runs end-to-end
twice, with the capability model holding.

**Doesn't prove:** that a non-editor ACP client can drive real Hermes (quest
q-05 — the spike this prototype's seam is designed around); real streaming
latency/pacing; multi-world / multi-profile pairing; long-horizon behavior of
the trust ledger; or any generative quality of real panel code (the mock's
panels are hand-written to the standard the companion would be held to).

**Scripted, and labeled as such in-app:** the companion's dialogue and the
panel code it "writes" are a fixed timeline (`src/companion/script.js`). The
mechanics around them — caps, staging, permissions, checkpoints, sandboxing —
are live code paths exercised for real (see `/?demo=auto`).
