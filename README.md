# Forge

**A desktop workstation for parallel AI coding.**

Run 5, 10, 20 Claude Code or Codex terminals at once, organized by project. Forge tells you which one is waiting on you — live status detection, audio cues, and a heat system that warms the interface as you stay in flow.

Windows + macOS. Early preview.

## Install

[Download the latest release](https://github.com/dillionverma/forge-v2/releases) — `.exe` for Windows, `.dmg` for macOS.

## Features

**Live status detection** — Forge reads each terminal's state in real time. Working, waiting, idle — always visible.

**Heat streak** — Respond fast and the UI comes alive. Color shifts, glowing borders, rising embers. Six stages from Cold to Meltdown. Fully configurable.

**Project groups** — Organize terminals by repo or workstream. Context-switch without losing state.

**Five tab types** — Claude Code and Codex launch their agents on open. Dev tabs hold servers and watchers (with a suggested start command from `package.json`). Design tabs embed a localhost preview. Blank is a plain shell.

**Repo context + markdown editor** — Bind a repo, browse files, and edit markdown side-by-side with your terminal.

**Design previews with element comments** — Click any element in a Design tab, write a note, and Forge opens a Claude or Codex tab with the comment pre-filled as the prompt.

**Themes** — Forge, Frost, Void, Spore — each with its own heat ramp, glow, and particle style.

**Audio + visual alerts** — Sound and notification cues the moment an agent needs input.

**Session state** — Tabs, groups, layout, and window position persist across restarts.

## Quick Start

1. Point Forge at your repos: Settings › General › Repos Folder.
2. Click **+** in the sidebar to add a project from that folder.
3. Click **+** in the tab bar to open a Claude Code or Codex tab. Forge handles the rest — status, alerts, and session state.

The in-app **Guide** (ⓘ, bottom-left) is the compact reference: the operating model, tab types, status colors, heat, and shortcuts.

## Limitations

- Lightweight repo browsing, not a full IDE
- Onboarding still being refined
- Preview build — rough edges expected

## Build From Source

Requires Node.js, Rust, and platform build tools (MSVC on Windows, Xcode CLT on macOS).

```bash
npm install

# dev
dev.bat        # Windows
./dev.sh       # macOS

# release
release.bat    # Windows
./release.sh   # macOS
```

## Tech

Tauri v2 · React · Vite · xterm.js · Zustand · PTY via `portable-pty`

Config lives at `~/.forge/config.json`. Shell is detected per platform (PowerShell on Windows, `$SHELL` or `/bin/zsh` on macOS).

## Feedback

Testing the preview? The most useful feedback right now: install friction, first-run clarity, terminal reliability, and session recovery. Open an issue or reach out directly.

## Docs

- [`docs/product/source-of-truth.md`](docs/product/source-of-truth.md) - positioning, naming canon, and per-surface copy rules
- [`docs/showcase-staging-guide.md`](docs/showcase-staging-guide.md) - how to stage real Forge scenes for screenshots and demo videos
- [`archive/guided-tour/`](archive/guided-tour/README.md) - the retired overlay tour, kept intact with re-enable steps
