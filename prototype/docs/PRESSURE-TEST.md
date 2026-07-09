# Pressure Test: "One Save File — Forge × Hermes II"

**Status:** Adversarial review, pre-prototype. Hostile stance: every claim assumed wrong until re-verified against primary sources.
**Scope:** New app in this repo (not a Forge-Tauri retrofit) · full prototype with mock data · mock companion's domain is **research, not coding** · **generative UI (the Loom) is the main product** · zero tolerance for LARPing Hermes mechanics.
**Reviewed:** the artifact at `scratchpad/one-save-file.html` (published as "One Save File — Forge × Hermes II") plus all Hermes claims inherited from document I.

---

## Verdict

**The thesis survives; the metaphor and two load-bearing claims do not survive unmodified.**

1. **"One save file" is factually false as stated.** Primary docs confirm the companion's state *cannot* live in the repo: `SOUL.md` loads only from `HERMES_HOME` ("Hermes does not look in the current working directory for SOUL.md"), memory lives in `~/.hermes/memories/`, sessions and the kanban board in `~/.hermes/*.db`. There are **two volumes with different lifecycles** (world = repo, versioned, syncable; companion = profile home, machine-local, mutated by every session in every world). The save-slot metaphor survives only as a **pairing**: slot = (world volume, companion profile), with the world-side manifest recording companion fingerprints. Spec change required (Attack C1).
2. **The artifact over-attributes approval machinery to Hermes.** Only **skills** have a documented write-approval flow (`skills.write_approval` → staging → `/skills diff|approve`). Memory writes are immediate (scanned, but never staged). Soul edits have **no** documented gate, no versioning, no documented self-editing at all. "Mind Diffs as a renderer over Hermes's existing machinery" is true for skills and **our invention for everything else**. The prototype must draw this line in the architecture, not in a comment.
3. **`/journey` appears in no primary source.** It came in through document I and survived into the conversation unchallenged. Treat as invented until proven; it must not appear in the mock as a Hermes feature.
4. **ACP is real, shipped, and Hermes is the server** — better than hoped — but it is editor-shaped: it intentionally excludes messaging/cron, does **not** carry the skills-approval flow, and approvals reset per restart except `allow_always`. The honest seam is **two channels**: ACP for sessions/streaming/permissions + the documented file surfaces (`~/.hermes/**`) for skills/memory/soul. Single-channel "just speak ACP" was wishful.
5. **Hermes already has a task board** (`~/.hermes/kanban.db`, shared across profiles, with heartbeats and zombie detection — verified, with exact timeouts). Our repo-side `state/tasks.json` is therefore a **Forge-layer world log, not a Hermes mirror**, and the eventual integration path is the documented `hermes project … bind-board`. The prototype must not present a file-based task board as how Hermes works.

Everything else held up under re-verification — memory caps, frozen snapshot, overflow-errors, injection scanning, SKILL.md format, progressive disclosure, `skill_manage`, `.bundled_manifest`, profiles, kanban mechanics, SOUL.md as literal "slot #1." The three rules survive with one amendment to Rule 3 for generative panels (Attack C2). The game frame survives; the research domain actually fits bake-offs *better* than code did (Attack C4).

---

## Part A — Hermes Fidelity Table

Every claim made by the artifact or inherited from the conversation, re-verified this review against primary sources. **Legend:** VERIFIED = confirmed in primary docs at the cited URL · PARTIAL = true with material caveats · UNVERIFIED = no primary source found · INVENTED = our design's addition, not a Hermes feature.

### Memory

| # | Claim | Status | Evidence |
|---|-------|--------|----------|
| A1 | `MEMORY.md` (~2,200-char cap, ~800 tokens) and `USER.md` (~1,375-char cap, ~500 tokens) in `~/.hermes/memories/` | **VERIFIED** | [Memory docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/memory) |
| A2 | Frozen snapshot: memory injected into system prompt once at session start; mid-session writes persist to disk but do not enter context until next session | **VERIFIED** — "captured once at session start and never changes mid-session" | [Memory docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/memory) |
| A3 | Overflow → the `memory` tool returns an **error** rather than silently dropping; agent must consolidate/remove then retry | **VERIFIED** | [Memory docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/memory) |
| A4 | Memory ops are `add` / `replace` / `remove` (substring matching); duplicate entries rejected | **VERIFIED** | [Memory docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/memory) |
| A5 | Memory entries scanned for injection/exfiltration patterns before acceptance | **VERIFIED** | [Memory docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/memory) |
| A6 | `session_search` over SQLite `~/.hermes/state.db` with FTS5; returns raw messages, no summarization | **VERIFIED** | [Memory docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/memory) |
| A7 | Memory writes have an approval/staging gate | **INVENTED** — writes are immediate; only scanning exists. Mind-Diffs-for-memory is a Forge feature. | Absence in [Memory docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/memory) |

### Skills

| # | Claim | Status | Evidence |
|---|-------|--------|----------|
| A8 | `SKILL.md` YAML frontmatter: `name`, `description` (≤60 chars), `version`, `platforms`, `metadata.hermes` (tags, category, `requires_toolsets`, config keys) | **VERIFIED** | [Skills docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills) |
| A9 | Progressive disclosure: L0 `skills_list()` (~3k tokens), L1 `skill_view(name)`, L2 `skill_view(name, path)` | **VERIFIED** | [Skills docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills) |
| A10 | `skill_manage` actions: `create`, `patch`, `edit`, `delete`, `write_file`, `remove_file` | **VERIFIED** | [Skills docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills) |
| A11 | Auto skill creation after complex tasks (5+ tool calls), corrected approaches, non-trivial workflows | **VERIFIED** | [Skills docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills), [GitHub README](https://github.com/NousResearch/hermes-agent) |
| A12 | `skills.write_approval: true` → writes staged under `~/.hermes/pending/skills/`; reviewed via `/skills pending`, `/skills diff <id>`, `/skills approve <id>`; applies to foreground and background self-improvement | **VERIFIED** | [Skills docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills) |
| A13 | `~/.hermes/skills/.bundled_manifest` origin hashes; user-modified skills protected from upstream sync; `hermes skills reset [--restore]` | **VERIFIED** | [Skills docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills) |
| A14 | `/learn` flow: agent sources material and composes the skill; same across CLI/gateway/TUI/dashboard | **VERIFIED** | [Skills docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills) |
| A15 | Hub security scanning (exfiltration, injection, destructive commands); trust tiers builtin/official/trusted/community | **VERIFIED** | [Skills docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/skills) |

### Identity & personality

| # | Claim | Status | Evidence |
|---|-------|--------|----------|
| A16 | `SOUL.md` is "slot #1 of the system prompt," replacing the hardcoded default identity, no wrapper language added | **VERIFIED** verbatim | [Personality docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/personality) |
| A17 | `SOUL.md` lives only in `HERMES_HOME` (`~/.hermes/SOUL.md`); **never loaded from the current working directory** | **VERIFIED** — kills any "soul in the repo" design | [Personality docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/personality) |
| A18 | `/personality` = session-level overlay; built-ins plus custom under `agent.personalities` in config | **VERIFIED** (overlays are session-scoped, not "hot-swappable soul files") | [Personality docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/personality) |
| A19 | Soul versioning, soul edit approval, agent self-editing of SOUL.md | **INVENTED** — "no mention of versioning systems, approval gates, or the agent's ability to modify its own SOUL.md" | Absence in [Personality docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/personality) |
| A20 | `/journey` editable learning timeline | **UNVERIFIED / presumed INVENTED** — absent from docs nav, CLI reference, and README | [Docs index](https://hermes-agent.nousresearch.com/docs/), [CLI reference](https://hermes-agent.nousresearch.com/docs/reference/cli-commands) |

### Sessions, tasks, orchestration

| # | Claim | Status | Evidence |
|---|-------|--------|----------|
| A21 | Sessions in SQLite with parent/child lineage across compressions, atomic writes, per-profile isolation | **VERIFIED** | [Architecture docs](https://hermes-agent.nousresearch.com/docs/developer-guide/architecture) |
| A22 | Profiles: "multiple isolated Hermes instances, each with its own config, sessions, skills, and home directory" (`hermes profile list/use/create/export/import…`) | **VERIFIED** | [CLI reference](https://hermes-agent.nousresearch.com/docs/reference/cli-commands) |
| A23 | Kanban task board: durable, **shared across profiles**, at `~/.hermes/kanban.db`; agent-facing `kanban_*` toolset (`kanban_create/show/list/complete/block/heartbeat/comment/link/unblock`); tasks carry assignee profile, dependency links, workspace kind (`scratch` / `worktree` / `dir:<path>`), tenant namespace | **VERIFIED** | [Kanban docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/kanban) |
| A24 | Heartbeats + zombie detection: worker calls `kanban_heartbeat` ≥ once/hour; zombie = runtime > `kanban.dispatch_stale_timeout_seconds` (default 4h) AND no heartbeat in last hour → SIGTERM + reset to ready; plus circuit breaker after N consecutive failures and crash detection on dead worker PIDs | **VERIFIED** | [Kanban docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/kanban), [worker lanes](https://hermes-agent.nousresearch.com/docs/user-guide/features/kanban-worker-lanes) |
| A25 | Dispatcher spawns workers as full OS processes: `hermes -p <assignee> chat -q <prompt>` | **VERIFIED** | [Kanban docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/kanban) |
| A26 | Subagent delegation (`delegate_task`) for parallel workstreams | **VERIFIED** | [GitHub README](https://github.com/NousResearch/hermes-agent), [ACP docs toolset list](https://hermes-agent.nousresearch.com/docs/user-guide/features/acp) |
| A27 | Cron scheduler with delivery to any platform (`hermes cron list/create/…/tick`) | **VERIFIED** | [CLI reference](https://hermes-agent.nousresearch.com/docs/reference/cli-commands), [README](https://github.com/NousResearch/hermes-agent) |
| A28 | Trajectory logging: "batch trajectory generation, trajectory compression for training" | **VERIFIED** (feature-list level; no schema details) | [GitHub README](https://github.com/NousResearch/hermes-agent) |
| A29 | `hermes project` — workspaces spanning multiple folders, `bind-board` to attach a kanban board | **VERIFIED** — this is the documented world↔board binding path | [CLI reference](https://hermes-agent.nousresearch.com/docs/reference/cli-commands) |

### ACP (the integration seam)

| # | Claim | Status | Evidence |
|---|-------|--------|----------|
| A30 | ACP integration is shipped; **Hermes is the ACP server** over stdio JSON-RPC; VS Code / Zed / JetBrains clients | **VERIFIED** | [ACP docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/acp) |
| A31 | Exposes session new/load/resume/fork; streams thinking/response chunks, tool activity, file diffs; terminal approval prompts | **VERIFIED** | [ACP docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/acp) |
| A32 | Internals: callbacks (`tool_progress_callback`, `thinking_callback`, `step_callback`) → ACP `session_update` events; permission bridge maps `allow_once`→`once`, `allow_always`→`always`, reject→`deny`; **timeouts/bridge failures deny by default**; ACP sessions persisted to shared `~/.hermes/state.db`, restored across restarts | **VERIFIED** | [ACP internals](https://hermes-agent.nousresearch.com/docs/developer-guide/acp-internals) |
| A33 | "Forge can drive Hermes through ACP" | **PARTIAL** — protocol is generic stdio/JSON-RPC and nothing forbids a non-editor client, but docs frame it as "editor-native coding agent"; third-party desktop clients are undocumented. ACP mode **intentionally excludes messaging delivery and cron management**; skills-approval flow is **not** carried over ACP; approvals reset on restart except `allow_always`. Needs a spike; design the seam as ours (Part B §3). | [ACP docs](https://hermes-agent.nousresearch.com/docs/user-guide/features/acp) |
| A34 | Hermes as ACP *client* (driving other agents) | **UNVERIFIED / open feature request** — do not design against it | [Issue #36057](https://github.com/NousResearch/hermes-agent/issues/36057) |

### Market / meta claims

| # | Claim | Status | Evidence |
|---|-------|--------|----------|
| A35 | ~224B tokens/day, #1 OpenRouter across categories (May 2026) | **PARTIAL** — secondary sources only; fine for narrative, keep out of product copy | [MarkTechPost](https://www.marktechpost.com/2026/05/10/openclaw-vs-hermes-agent-why-nous-researchs-self-improving-agent-now-leads-openrouters-global-rankings/) |
| A36 | Released Feb 25 2026, MIT | **PARTIAL** — MIT verified on GitHub; the Feb date is from secondary sources (repo shows v0.18.0, July 1 2026) | [GitHub](https://github.com/NousResearch/hermes-agent) |
| A37 | Honcho dialectic user modeling | **VERIFIED** (named in official feature summary; internals undocumented — do not mock its internals) | [Docs index](https://hermes-agent.nousresearch.com/docs/), [README](https://github.com/NousResearch/hermes-agent) |

### Forge-layer inventions (correct to build, forbidden to attribute to Hermes)

| # | Our addition | Presented as |
|---|--------------|--------------|
| F1 | World volume: `state/tasks.json` quest log, `ledger/*.jsonl`, tagged `docs/**`, `nav.json`, `state/manifest.json`, checkpoint/boot scripts | **Forge world-state.** Hermes's own task store is `kanban.db`; integration path is `hermes project bind-board`, not file mirroring. |
| F2 | Trust ledger (`state/trust.json`, per-category autonomy grants with history, unlock prompts) | **Forge.** Hermes permissions are per-request `allow_once`/`allow_always` only. |
| F3 | Soul versioning, Soul Room edit/approve flow | **Forge.** (A19) |
| F4 | Mind Diffs for memory and soul writes | **Forge.** Real only for skills (A12). |
| F5 | Bake-off briefings, judge annotations, ranked Hearth queue, diegetic progression, clean-checkpoint chain | **Forge.** |
| F6 | Boot-time validation manifest / load-with-verify | **Forge.** Hermes's boot loads a frozen memory snapshot (A2) but verifies nothing repo-side. |

---

## Part B — The Fidelity Contract

The anti-LARP deliverable. The mock is split into two packages with a hard import boundary:

```
prototype/
  mock-hermes/     # implements ONLY rows marked VERIFIED above; every module
                   # cites its doc URL in a header comment; nothing else allowed
  forge-layer/     # our inventions (F1–F6); may call mock-hermes only through
                   # the CompanionPort seam (§3)
  world/           # the world volume (mock repo state the app renders)
```

A CI-style lint (or just review discipline) rule: `mock-hermes/` may not contain any concept absent from the table above; `forge-layer/` may not write into `mock-hermes/home/`* except through documented file surfaces. *(`mock-hermes/home/` stands in for `~/.hermes/` — a **separate root** from `world/`, deliberately, because that separation is real; see Attack C1.)*

### 1. What the mock MUST implement, exactly

| Mechanic | Documented behavior the mock reproduces | Source |
|---|---|---|
| Memory files | `home/memories/MEMORY.md` (2,200-char hard cap) and `home/memories/USER.md` (1,375-char cap). Ops: `add`, `replace` (substring match), `remove` (substring match). Duplicate → reject. Overflow → **tool returns an error object**, agent must consolidate; the UI shows this error when it happens. Show a usage meter (chars used / cap) because the real prompt block shows usage %. | A1, A3, A4 |
| Frozen snapshot | Memory edits during a session write to file immediately but the companion's "context" (and any UI badge for it) updates **only at next session boot**. UI copy: "saved — takes effect next session." Do not animate memory into the live session. | A2 |
| Memory scan | On every memory add/replace, run a visible "injection scan" step (mock: regex/deny-list) that can reject an entry with a reason. | A5 |
| Session store + search | Sessions in one SQLite file (or a JSON stand-in named `state.db.json`) with parent/child lineage fields; `session_search(query)` returns **raw message excerpts**, never summaries. | A6, A21 |
| SKILL.md | Skills under `home/skills/<category>/<name>/SKILL.md` with the exact frontmatter schema (name, description ≤60 chars, version, metadata.hermes.tags/category). Auto-creation trigger: quest completed with ≥5 tool calls. | A8, A11 |
| Progressive disclosure | The companion's skill access is modeled in three levels (list → view → view file); the UI's skill browser mirrors L0 (name/description/category) before drill-in. | A9 |
| Skill write approval | `write_approval: true` in mock config. Every `skill_manage` write stages a full copy under `home/pending/skills/<id>/`; nothing lands in `home/skills/` until the user approves a rendered diff. Commands mirrored in UI: pending list, per-id diff, approve/deny. Applies to background self-improvement too. | A10, A12 |
| Bundled manifest | `home/skills/.bundled_manifest` maps skill → origin hash; the UI can show "modified from bundled" state. | A13 |
| SOUL.md | Lives at `home/SOUL.md` **only** — never in `world/`. Injected conceptually as "slot #1." `/personality` overlays are session-scoped toggles that never modify the file. **No versioning, no edit approval in the mock-hermes package** (that's forge-layer F3, wrapping file writes it performs itself). | A16–A18 |
| Kanban semantics | If the prototype shows the companion's own task queue at all, it is `home/kanban.db.json`, shared-across-profiles semantics, with `kanban_heartbeat` timestamps and zombie rules (stale > 4h AND no heartbeat in 1h → reset to ready) available to script one "zombie recovered" moment. Workspace kinds limited to `scratch` and `dir:` for research. | A23–A25 |
| Streaming shape | All live companion output is emitted as events named and shaped after ACP: `session_update` (thinking chunk / message chunk / tool_call / tool_result / plan update) and `request_permission` (options: `once` / `always` / `deny`; **timeout → deny**). Session ops: `new/load/resume/fork`. | A31, A32 |
| Research tools | The mock's tool calls are drawn from the documented toolset list (web search/browse, memory, todo, session search, skills, delegate_task) — no invented tool names. | A31 |

### 2. What the mock MUST NOT pretend

- **No `/journey`.** (A20) If a growth timeline appears, it is a Forge-layer render of the ledger and is labeled as such.
- **No memory or soul approval inside mock-hermes.** (A7, A19) Forge-layer may stage *its own* writes for review before calling the mock's memory op — the dialog is Forge UI, and the architecture makes that visible.
- **No soul versioning inside mock-hermes.** (A19)
- **No trust categories inside mock-hermes.** Its permission vocabulary is exactly `once`/`always`/`deny`. The trust ledger consumes those events; it does not exist below the seam. (F2)
- **No repo-side awareness.** mock-hermes never reads or writes `world/` except through tool calls the session makes (file tools operating on the bound cwd) — mirroring how real Hermes touches a workspace. The checkpoint/manifest never appears below the seam. (F1, F6)
- **No skills-approval over the streaming channel.** Pending-skill review is a file-surface interaction, because ACP doesn't carry it. (A33)
- **No Honcho internals, no trajectory schema** — both exist but are undocumented at the level we'd need; mock only a boolean "trajectory logging enabled" if we need it at all. (A28, A37)
- **No Hermes marketing numbers in product copy.** (A35–A36)

### 3. The seam

One TypeScript interface, owned by us, sized to what is documented — so the mock is swappable for real Hermes without UI changes:

```ts
interface CompanionPort {
  // Channel 1 — mirrors ACP (Hermes = server, we = client), stdio JSON-RPC later
  newSession(cwd: string): SessionId
  loadSession(id: SessionId): Session          // list/load/resume/fork
  prompt(id: SessionId, text: string): void
  onSessionUpdate(cb: (e: SessionUpdate) => void): void   // thinking/message/tool/plan
  onPermissionRequest(cb: (req: PermissionRequest) => void): void // once|always|deny
  cancel(id: SessionId): void

  // Channel 2 — mirrors documented file surfaces of $HERMES_HOME (watched, not RPC'd)
  home: {
    soul(): FileHandle                          // SOUL.md (read; writes are plain file writes)
    memory(): { read(): MemoryState; op(op: MemoryOp): Result }  // caps + errors per A1–A5
    skills(): SkillStore                        // list/view; pending/ diff+approve per A12
    sessionsSearch(q: string): RawExcerpt[]
  }
}
```

**Why two channels is the honest seam:** ACP verifiably carries sessions, streaming, and per-action permissions (A30–A32) but intentionally omits cron/messaging and does not carry skill approval (A33); skills/memory/soul are documented as plain files under `$HERMES_HOME` (A1, A12, A17). A real integration is therefore ACP + a home-directory watcher — which is exactly what the mock presents. **Open spike before Phase 1 of any real build:** confirm a non-editor ACP client is accepted by the adapter (nothing in the docs forbids it; nothing promises it).

---

## Part C — Design Attacks & Resolutions

### C1. "One save file" vs. two roots — the metaphor was overreaching

**Attack:** World state is repo files (versioned, cloud-synced, per-project). Companion state is `$HERMES_HOME` (machine-local, per-profile, mutated by every session in every world, explicitly never loaded from cwd — A17). Different lifecycles, different backup stories, different blast radii. "One save file" is marketing; reality is two.

**Resolution (spec change):** Rename the concept internally to **the pairing**: a save slot = (world volume, companion profile). The world-side manifest records companion **fingerprints** (soul hash, skill count/hashes, memory revision) at checkpoint; boot verifies the pairing and reports "companion changed since last save" — which is *true and useful*, because the companion really does change from sessions in other worlds. Profiles (A22) answer the one-companion-or-many question: **one profile per world/campaign is the prototype default** (isolated, cheap, `hermes profile create` is real); a shared companion across worlds is a legitimate documented pattern (kanban is shared across profiles — A23) but makes fingerprint drift constant, so it's a documented mode, not the default. The hero save-slot card stays; its two halves are now labeled honestly (world / companion) — which the artifact's card already almost does.

### C2. "The UI renders the save" vs. generative panels — Rule 3 needs an amendment

**Attack:** If panels are the main product, panel code executes; executed code with state access is a truth-maintainer waiting to happen — exactly what Rule 3 forbids. Who runs it, in what sandbox, reading what?

**Resolution (spec change — this is the product's core architecture):**
1. **Panels are world state**: source + manifest + layout live under `world/panels/<name>/` and install only through the diff-review flow. A reinstall reproduces the base from the save. (Rule 1 satisfied.)
2. **Panels execute in sandboxed iframes** (`sandbox` attr, no network) and receive exactly one capability: a **read-only Save Query API** over postMessage (`query('tasks', filter)`, `query('ledger', range)`, `subscribe(topic)`).
3. **Panels cannot write.** They may emit `propose(mutation)` — which surfaces in the same review queue as any companion-proposed change. A panel is a *lens plus a suggestion box*, never an author.
4. **Rule 3 amended:** "Every screen renders the save. Panels read it through one query API and write nothing."
This also contains the companion's documented UI weakness: a badly-built panel can render garbage but cannot corrupt state.

### C3. Checkpoint-as-autosave in an app — the manifest was circular; refound it

**Attack:** In a repo-of-agent-sessions, checkpoint verifies what *some other process* left behind. In an app, the app writes `tasks.json` itself; an app asserting hashes over files it just wrote verifies nothing.

**Resolution (reframe, not removal):** The manifest's value is **cross-author, not cross-time**. Two authors write world state: the **companion** (through its session's tool calls — findings docs, task updates, panel proposals) and the **app** (deterministic bookkeeping). Checkpoint is deterministic app code verifying **invariants over companion-written state**: every findings doc tagged and referenced from nav; every closed quest has a ledger entry and a findings artifact; every citation in a findings doc resolves to a source record; no orphan panels; pending skill queue empty or flagged. Plus companion-volume fingerprints (C1). Triggers: quest state transitions, panel installs, session end — autosave at quest boundaries, exactly as the artifact says, now with a non-circular payload. The seeded "corrupted save" demo becomes: a companion session "crashed" mid-write, leaving an untagged doc + a nav gap for boot to catch.

### C4. The research domain — better fit than code, with substitutions

**Attack:** Diff review, worktrees, evidence strips, and bake-offs were designed for code. Do they survive a research companion, or is the prototype dressing code UX in research clothes?

**Resolution (substitution table — these are honest, not cosmetic):**

| Code concept | Research equivalent | Notes |
|---|---|---|
| Diff review | **Claim review**: findings doc decomposed into claims, each carrying citations; verdicts per claim (confirm / question / reject) | Same one-review-grammar principle |
| Line-comment steering | Comment on a claim/paragraph → steers or queues to the session | Two verbs survive unchanged |
| Tests pass / evidence strip | **Citations resolve**: every claim links a source record (URL, retrieved-at, excerpt); checkpoint runs `refs_resolve` over claims | "Proof over prose" survives *mechanically* |
| Worktrees | **Cut.** Kanban workspace kind `scratch` (A23) is the research fit | Nothing to isolate; no merge problem |
| Bake-offs / best-of-N | **Stronger here than in code**: N attempts with different search strategies; judge compares source quality/coverage/contradictions; briefing = confirmed findings + dead-end sources | `delegate_task` is verified (A26) |
| Merge conflicts | **Contradiction surfacing**: two findings citing conflicting sources → a flagged pair in review | Replaces a concept that didn't transfer |
| Trust categories | auto-fetch sources / auto-file tagged docs / auto-add memory / spend-per-quest ceilings | Deploy/migration categories don't transfer |

### C5. Generative UI as THE product — the surface set must shrink

**Attack:** The artifact treats the Loom as one of six co-equal surfaces. If it's the main product, six surfaces is scope poison and buries the lede.

**Resolution (cut list):** Prototype surfaces, in order of importance:
1. **The Loom** (the product): panel proposal → code diff review → approve → mount → live save-backed render → element-picker revision → v2 diff. The full loop, at least twice (one companion-proposed panel, one user-requested).
2. **The Hearth** (home): quest log projection + companion presence strip + review queue. No ranking algorithm in v1 — a simple state-sorted list; "ranked attention" is deferred.
3. **Quest view**: live session stream (thinking folded, tool events, sources accumulating) + claim review on completion.
4. **The Save Inspector** (the thesis-proof surface): raw world/ and home/ file trees rendered live, the manifest, boot-check results, and the ledger tail. This is also the anti-LARP surface — it makes visible which files are Hermes-shaped and which are Forge-layer.
5. **Boot / load screen**: pairing check with one seeded discrepancy and a repair action.
**Demoted to cards or cut:** Soul Room → read-only character-sheet card on the Hearth (soul editing is post-prototype); Mind Diffs → not a surface, just the shared review-dialog component (used by skills staging, memory suggestions, panel installs); bake-offs → one pre-scripted instance inside a quest view, or cut if timeline is tight; terminal/PTY → cut entirely (new app; nothing to escape-hatch into).

---

## Part D — Prototype Scope

**Form:** Web app (Vite + React to match repo skills), all state as real files on disk under `prototype/world/` and `prototype/mock-hermes/home/` (two roots, deliberately), mock companion driven by scripted timelines that emit ACP-shaped events with realistic pacing. No LLM calls. No real Hermes install required.

**Fiction:** The companion is researching for the user — seed with 6–8 research quests in mixed states (e.g., "map the 2026 agent-orchestrator shakeout," "verify Psyche's Consilience run size," "survey local-model licensing"), one running live on load.

### Must demonstrate (the fair test of the thesis)

1. **Boot = load-with-verify**: pairing check runs on launch; one seeded discrepancy (untagged doc + nav gap from a "crashed" session) → corrupted-save banner → one-click repair → ledger records the discrepancy and the fix.
2. **A live quest**: streamed thinking/message chunks, tool events, sources accruing with fetch receipts; steer vs queue as distinct actions on the composer.
3. **Claim review**: completed quest → findings doc as claims with resolving citations; per-claim verdicts; one comment-steer producing a revision.
4. **Memory fidelity moment**: companion proposes memory adds; one overflow → visible tool error → consolidation; "takes effect next session" copy; usage meter. (A1–A5 played straight.)
5. **Skill fidelity moment**: a ≥5-tool-call quest triggers skill creation → staged in `pending/skills/` → diff → approve → lands in `skills/` (A11–A12 played straight).
6. **THE LOOM LOOP, twice** (the centerpiece): (a) companion proposes a "source freshness radar" panel from observed pain → code diff → approve → mounts sandboxed, rendering live save data via the query API → user invokes the element picker on it → revision diff → v2; (b) user asks for a panel in one sentence → same pipeline.
7. **Checkpoint firing** on quest completion — manifest updates visibly in the Save Inspector.
8. **One trust unlock**: "You've approved 5 source-fetch batches — auto-run next time?" → recorded in `state/trust.json` → next batch auto-runs with a ledger entry. Labeled Forge-layer in the inspector.
9. **The deletion test**: the Save Inspector proves the acceptance criterion — everything on every screen is reachable from the files alone.

### Out of scope

Real LLM/Hermes integration (the seam interface ships; a spike doc covers ACP-client feasibility) · gateway/messaging/voice/cron UI · multiple profiles/worlds · ranked-attention scoring · soul editing · full bake-off UI (one scripted instance max) · mobile · persistence beyond local files · auth.

### Definition of honest

Every mock behavior tracéable to a row in the Fidelity Table; every Forge invention visibly labeled in the Save Inspector's legend; `mock-hermes/` code comments cite doc URLs. If a reviewer can't tell from the running prototype which mechanics are Hermes and which are Forge, the prototype has failed its own brief — that legibility *is* the anti-LARP requirement.
