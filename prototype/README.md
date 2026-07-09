# Forge Habitat — prototype

A working prototype of the new app: a co-op game-framed habitat where a player
and a Hermes companion do **research** together, built on the save-file
architecture ("One Save File — Forge × Hermes II"), with **generative UI (the
Loom) as the main product**. Everything is mock data and a scripted companion —
no LLM calls, no Hermes install required.

This is a **new standalone app**, not a feature of the Forge Tauri app at the
repo root. Its spec authority is `docs/PRESSURE-TEST.md` (the fidelity
contract) and `docs/SPEC.md` (the surfaces and seams).

## Run

```bash
cd prototype
npm install
npm run dev        # http://localhost:5199
```

Self-driving check: open `http://localhost:5199/?demo=auto` — the whole demo
path executes itself and prints PASS/FAIL assertions (also used headlessly in
CI-style verification). Screenshots: `node scripts/capture.mjs png|jpeg` drives
the live app through the demo path via system Edge and captures the 13
canonical moments into `docs/img/` (see `docs/img/manifest.json`).

## The demo path

1. **Boot** — the save-slot pairing card (world volume ↔ companion profile
   fingerprints). Run the integrity check: two seeded failures (a session
   "crashed" two nights ago leaving an untagged, unfiled doc) → corrupted-save
   banner → **Repair now** (or proceed flagged; both are ledgered). Repair
   re-stamps the save with a checkpoint.
2. **Hearth** — the quest log (pure projection of `world/state/tasks.json`),
   the review queue (a pending skill write was left unreviewed — boot flagged
   it), the companion card (memory meters at their documented caps), the trust
   ledger, and diegetic progression (skills / clean-checkpoint chain / quests).
   Open the character sheet for SOUL.md + Forge's version history.
3. **Quest** — click the running quest, hit **Resume sweep**. Watch: streamed
   thinking (folded) and messages, tool calls, an ACP-shaped permission ask
   (once / always / deny, 60s timeout → deny), the **trust unlock at 5/5**
   approvals, a **genuine memory overflow** → tool error → consolidation →
   retry (the caps are real), and a contradiction flagged mid-draft.
4. **Claim review** — findings arrive as five claims with citations. Confirm
   four; **challenge c3** (it cites press only) — the challenge steers the
   session, the claim comes back revised with both sources and the
   contradiction resolved. **Finalize** → quest closes → a skill is staged
   under `pending/` (documented write_approval flow) → **checkpoint fires** —
   watch the manifest rewrite in the Save Inspector.
5. **Loom** (the product) — three panels already installed, live against the
   save through the read-only query API. The companion has just **proposed a
   fourth** from observed pain: review its code as a diff, approve, it mounts.
   Ask for a fifth in one sentence via the composer. Hit **revise** on the
   freshness radar, click an element, say what should change → revision diff →
   v2 mounts. Panels can *propose* actions (try a stale source's re-fetch
   button) but can never write.
6. **Save Inspector** — the anti-LARP surface. Both roots (`world/`,
   `home/` = `$HERMES_HOME`) as live trees, every file readable, every mutation
   flashing, every path badged **documented-Hermes** (hover for the doc URL) or
   **Forge layer**, plus authors (seed/companion/forge/player), the mutation
   log, and `session_search` over raw session excerpts. The deletion test:
   every screen must be reconstructable from these files alone.

## What's real Hermes vs Forge layer

**`src/mock-hermes/`** implements only documented Hermes Agent mechanics, each
module citing its doc URL: memory caps (2,200 / 1,375 chars) with overflow
errors, duplicate rejection and injection scanning, frozen snapshot at session
start; SKILL.md frontmatter + progressive disclosure + `skill_manage` staging
under `pending/skills/` with diff/approve; `.bundled_manifest` origin hashes;
SOUL.md as system-prompt slot #1 loaded only from home; sessions with lineage +
raw-excerpt search; ACP event shapes with timeout→deny permissions.

**`src/forge-layer/`** is ours and presented as ours: the world volume
(tasks/ledger/docs/nav/manifest), checkpoint & boot (load-with-verify), the
trust ledger, soul versioning, claim review, and the Loom panel system
(world-state panels, sandboxed iframes, read-only Save Query API,
propose-only writes).

**The seam** is `src/companion/port.js` (`CompanionPort`): ACP-shaped session
channel + watched home-file surfaces. The scripted mock sits behind it; a real
integration replaces the mock with a stdio JSON-RPC client + a `$HERMES_HOME`
watcher — pending the non-editor ACP client spike (quest q-05 in the demo
world, deliberately).

## Layout

```
prototype/
  world/            the world volume (seeded save: quests, ledger, docs, sources, panels, trust, manifest)
  home/             the companion profile ($HERMES_HOME stand-in: SOUL.md, memories/, skills/, pending/, state.db)
  src/
    vfs.js          the "disk" — every read/write goes through here
    registry.js     path → documented-Hermes / Forge-layer provenance (the badge source)
    mock-hermes/    documented mechanics only (doc URLs in headers)
    forge-layer/    our inventions (checkpoint, boot, trust, ledger, panels, claims)
    companion/      CompanionPort (the seam) + the scripted session
    surfaces/       Boot, Hearth, Quest, Loom, Save Inspector
  docs/
    PRESSURE-TEST.md  the adversarial review this build obeys
    SPEC.md           surfaces, CompanionPort, panel capability model
```
