# Cross-Computer Session Enablement

Date: 2026-07-11

## Purpose

Investigate how Forge can show Claude Code and Codex conversations from multiple computers and let a single user continue work on another machine.

This document separates two problems that look similar in the UI but have different persistence requirements:

1. Sync Forge's project and workspace metadata.
2. Discover, inspect, and resume provider conversations created on other machines.

## Executive recommendation

Build a Forge-owned session catalog backed by immutable transcript snapshots. Use a pluggable directory transport first, pointed at OneDrive, Dropbox, Syncthing, or a network share. Do not synchronize all of `~/.claude`, all of `~/.codex`, or Forge's live configuration file.

The first useful version should:

- scan local Claude Code and Codex transcripts read-only;
- extract a small, provider-neutral metadata record;
- publish immutable snapshots and a per-device manifest to a shared directory;
- merge all device manifests into one Forge conversation list;
- support `Open on this computer` by materializing the selected transcript into the provider's expected local location;
- launch the provider's native resume or fork command in the correct repository;
- default cross-device continuation to a fork, avoiding concurrent writers on the same provider session ID;
- keep credentials, provider configuration, SQLite databases, logs, and caches local.

This fits Forge's current PTY-first model and is small enough for one user. The storage transport can later become S3, a tiny Forge sync service, or provider-managed storage without changing the catalog UI.

## What exists today

### Forge

Forge saves its configuration at `~/.forge/config.json`. The configuration contains groups, absolute workspace paths, display settings, and project preferences.

Forge intentionally does not restore terminal tabs. A PTY belongs to the current Forge process and is gone after the app exits, so restoring the old tab would create a dead shell. Cross-computer work therefore cannot be implemented by copying Forge's current config alone.

The useful Forge state to sync is project identity and preferences, not PTY process state. Absolute paths also need a device mapping because the same repository may be checked out at different paths.

### Claude Code

Claude Code writes plaintext JSONL transcripts below:

```text
~/.claude/projects/<encoded-cwd>/<session-id>.jsonl
```

The session is tied to its working directory. Claude's official cross-host guidance says that a transcript can be moved to another host and resumed when it is restored under the matching encoded working directory. The installed CLI supports:

```text
claude --resume <session-id-or-name>
claude --resume <session-id> --fork-session
```

Claude also exposes higher-level options:

- Remote Control lets another browser or computer steer a process that remains running on the original machine.
- The Agent SDK exposes session enumeration and a `SessionStore` interface that can mirror entries to S3, Redis, Postgres, or another backend.

Those options are valuable, but neither is transparent to Forge's current ordinary Claude PTY. Remote Control requires the original process and machine to stay available. `SessionStore` requires launching Claude through an SDK-managed integration rather than merely observing a normal terminal process.

### Codex

Codex writes rollout JSONL below:

```text
~/.codex/sessions/YYYY/MM/DD/rollout-<timestamp>-<session-id>.jsonl
```

The installed CLI supports:

```text
codex resume <session-id-or-name>
codex resume --last
codex resume --all
codex fork <session-id>
```

Current Codex state is more complicated than the rollout folder. The local installation also contains `state_5.sqlite`, `logs_2.sqlite`, other databases, and active SQLite WAL/SHM files. Recent Codex versions use database and index metadata alongside rollout paths. Copying only a rollout is much safer than synchronizing those live databases, but imported rollout discovery and reindex behavior must be tested against the exact supported Codex versions.

Codex also supports connecting its TUI to a remote app-server endpoint with `--remote`. That can enable centralized execution, but it is a different product model from moving a local conversation between two local repository clones.

## Local evidence

On the development machine used for this investigation:

| Provider | Installed version | Transcript count | Transcript bytes |
| --- | ---: | ---: | ---: |
| Codex | 0.144.1 | 46 | 55,982,659 |
| Claude Code | 2.1.202 | 26 | 17,738,393 |

Codex rollout records begin with `session_meta` containing fields such as session ID, timestamp, cwd, originator, CLI version, source, and model provider. Claude records include session ID and cwd on normal conversation entries. Both are sufficient to build a useful catalog without indexing every tool result into Forge's main database.

## Why whole-directory sync is the wrong v0

Synchronizing `~/.claude` or `~/.codex` directly through a cloud drive is attractive but has several failure modes:

- Codex has live SQLite WAL/SHM files. File-oriented sync does not provide SQLite transaction semantics across machines.
- Both directories contain authentication material and provider configuration that should not be copied as conversation data.
- Caches, logs, plugins, memories, and version-specific migrations create unnecessary churn and compatibility risk.
- Absolute repository paths differ across devices.
- A live JSONL transcript is append-only. Two computers resuming the same session can independently append to the same logical conversation, creating a conflict that neither provider understands.
- Deleting or renaming local provider files can interact poorly with provider cleanup and indexing behavior.

The shared storage should contain Forge-owned copies, never be the provider's active home directory.

## Recommended v0 architecture

### 1. Local provider adapters

Add a Rust adapter for each provider:

```text
SessionProvider
  scan_local() -> SessionSummary[]
  snapshot(session_id) -> SnapshotArtifact
  materialize(artifact, local_workspace) -> LocalSession
  launch_resume(local_session, mode) -> LaunchCommand
```

Provider adapters own path discovery and parsing. The React UI should never know Claude or Codex file layouts.

Parse JSONL incrementally. Read enough records to obtain metadata and a useful first/last user prompt, then cache the result. Do not parse tens of megabytes on every render.

### 2. Provider-neutral catalog

Store a local Forge catalog in a new SQLite database, separate from provider state:

```text
session_id
provider
source_device_id
source_path
workspace_identity
recorded_cwd
title
preview
created_at
updated_at
provider_version
artifact_hash
artifact_revision
artifact_size
sync_state
active_lease
```

`workspace_identity` should prefer a normalized Git remote plus repository-relative identity. Fall back to an explicit user-created mapping. Do not use an absolute path as the cross-device identity.

### 3. Shared directory transport

Start with a user-selected directory. Forge does not need cloud APIs in v0; the user's existing file-sync software transports the artifacts.

Suggested layout:

```text
forge-sync/
  devices/<device-id>/manifest.json
  artifacts/claude/<session-id>/<revision>.jsonl
  artifacts/codex/<session-id>/<revision>.jsonl
  sidecars/claude/<session-id>/<revision>/...
  leases/<provider>/<session-id>.json
```

Each artifact revision is immutable and content-addressed. A device writes a new file and atomically replaces only its own manifest. Devices never rewrite another device's manifest.

For a live transcript, snapshot only complete newline-terminated records. Publish a new revision after the file has been stable for a short interval or when Forge observes the provider process exit. A later revision supersedes an earlier one without mutating it.

### 4. Aggregated conversation list

Add a session browser scoped to the selected Forge project, with an optional all-project view. Each row should show:

- provider;
- title or first meaningful prompt;
- source computer;
- repository and branch when known;
- last activity;
- local, remote-only, syncing, conflicted, or unavailable state.

Expected actions:

- `Continue here`: download/materialize and fork on this computer;
- `Resume same session`: advanced action requiring an uncontested lease;
- `View transcript`: read-only rendering from the Forge snapshot;
- `Open source project`: switch to the matching Forge group;
- `Copy session ID` and `Show source file`: diagnostic actions.

### 5. Cross-device write policy

The default should be fork-on-handoff:

1. Snapshot session A on the desktop.
2. Materialize A on the laptop.
3. Run the provider's fork operation, creating session B on the laptop.
4. Record `parent_session_id: A` in Forge's catalog.

This preserves continuity without making two append-only files compete for the same session ID. The UI can display A and B as a conversation lineage.

An advanced `Move session here` operation can retain the same ID, but only with a best-effort lease containing device ID, acquisition time, expiry time, and last artifact hash. Because a cloud directory cannot provide a strong distributed lock, Forge must still warn when it detects divergent revisions.

## Provider-specific materialization

### Claude

For matching paths, restore the main transcript under the destination machine's encoded cwd and launch `claude --resume <id>` or `claude --resume <id> --fork-session`.

Subagent transcripts and relevant sidecars should be included when present. Claude's SDK documentation explicitly models these as subpaths. File-history checkpoints are separate and should not be promised in v0; conversation continuity is the supported goal.

Path mapping is required when the repository has a different absolute path. Forge already knows the local group root, so it can compute the destination encoded cwd instead of reproducing the source directory name.

### Codex

Restore the immutable rollout into the local sessions date hierarchy, then invoke a direct ID operation rather than relying on the picker:

```text
codex fork <id>
codex resume <id>
```

Do not copy `state_5.sqlite`, its WAL/SHM files, logs databases, `auth.json`, or `config.toml`.

This path needs a black-box compatibility test. If the current Codex version cannot discover an imported rollout without its database row, Forge should not edit Codex SQLite directly. The safer fallbacks are:

1. use a supported app-server import/resume path if one becomes available;
2. launch a Forge-managed Codex mode with its own controlled `CODEX_HOME`;
3. offer `Continue from transcript`, starting a fresh Codex session with a generated handoff summary, while retaining the original read-only transcript.

## Alternative approaches

| Approach | Benefit | Main limitation | Recommendation |
| --- | --- | --- | --- |
| Sync whole provider homes | Very little Forge code | Database corruption, secrets, path conflicts, version churn | Reject |
| Sync transcript folders directly | Quick experiment | Live-file conflicts and provider cleanup/index behavior | Prototype only, never the default |
| Forge artifact catalog over a shared directory | Unified UI, provider homes remain local, backend-agnostic | Requires adapters and materialization tests | Recommended v0 |
| Tiny hosted Forge sync API | Cleaner atomicity and device state | Hosting, auth, and operations before product fit is known | Later transport |
| Claude Agent SDK `SessionStore` | Official multi-host storage contract | Requires a managed Claude runtime, not ordinary PTY observation | Strong future Claude mode |
| Provider remote control/app-server | No transcript transfer; original environment remains authoritative | Original host and process must remain available | Complementary feature |
| Remote shell into one always-on workstation | Simplest source of truth | Not truly local on both machines; availability and latency | Good immediate personal workaround |
| Git repository for transcripts | History and transport are familiar | Large sensitive JSONL, merge conflicts, accidental publication | Avoid |

## Immediate workaround

Before Forge implements sync, the lowest-risk workflow is:

- Claude: use `claude --remote-control` for conversations that must remain accessible while the source machine is online. For an offline handoff, copy the single project session JSONL to the matching destination project directory and resume by ID.
- Codex: use a remote app-server or remote shell when the source machine can stay online. Treat manual rollout copying as experimental and back up both provider homes first.
- Do not point either provider home directly at OneDrive, Dropbox, or a Syncthing directory.

## Validation spike

Before implementing UI, build a command-line-only Tauri spike with disposable provider homes and fixture repositories.

1. Enumerate Claude and Codex sessions and produce normalized summaries.
2. Copy a completed Claude session to a second encoded cwd and confirm direct resume and fork.
3. Copy a completed Codex rollout into a clean local session hierarchy and confirm direct resume and fork on the installed Codex version.
4. Repeat Codex validation across one older supported version and the current version.
5. Snapshot a file while it is growing and prove only complete JSONL records are published.
6. Create divergent revisions on two simulated devices and verify Forge reports a conflict rather than merging transcript lines.
7. Verify no credential, environment, tool output attachment, or provider database is copied outside the explicitly selected artifact set.
8. Measure catalog scan time against at least 1,000 sessions and several 20 MB transcripts.

The spike should decide one question before product UI work begins: can a copied Codex rollout be safely registered through supported behavior, or does Codex require a Forge-managed runtime for reliable cross-host resume?

## Delivery sequence

### Phase 0: prove provider behavior

- Add read-only scanners and fixture tests.
- Complete the materialization spike.
- Document the supported provider version range.

### Phase 1: local session browser

- Add the Forge catalog database.
- Show an aggregated local Claude/Codex list by project.
- Launch native resume and fork commands.

This phase is useful even without cross-computer transport.

### Phase 2: directory sync

- Add device identity, manifests, immutable snapshots, and a selectable shared directory.
- Add workspace path mapping and remote-only states.
- Implement fork-on-handoff.

### Phase 3: durability and live handoff

- Add revision leases, conflict detection, retention, encryption options, and sync diagnostics.
- Evaluate S3 or a small hosted transport.
- Consider managed Claude/Codex modes only where provider-native APIs materially improve reliability.

## Security and privacy

Conversation transcripts can contain source code, shell output, environment values, private URLs, prompts, and pasted secrets. The feature should therefore:

- be opt-in and disabled by default;
- show the selected storage location clearly;
- never include auth files or general provider logs;
- support per-project exclusion;
- allow retention and delete-from-shared-storage operations;
- use hashes for integrity, not as a claim that content is anonymous;
- avoid generating cloud previews or search indexes outside the selected storage backend;
- eventually support client-side encryption before a hosted Forge transport is considered production-ready.

## Sources

- Anthropic, [How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works)
- Anthropic, [Work with sessions](https://code.claude.com/docs/en/agent-sdk/sessions)
- Anthropic, [Persist sessions to external storage](https://code.claude.com/docs/en/agent-sdk/session-storage)
- Anthropic, [Remote Control](https://code.claude.com/docs/en/remote-control)
- Anthropic, [CLI reference](https://code.claude.com/docs/en/cli-usage)
- OpenAI, [Codex developer commands](https://developers.openai.com/codex/cli/reference/)
- OpenAI Codex repository, [app-server README](https://github.com/openai/codex/blob/main/codex-rs/app-server/README.md)

