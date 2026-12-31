# Forge

**A desktop command workstation for parallel AI coding.**

Run Claude Code, Codex, servers, and plain terminals across projects. Forge keeps the work organized, shows what needs your attention, and adds a little atmosphere while you stay in flow.

[Download the latest preview](https://github.com/usersteen/forge/releases/latest) · [View the source](https://github.com/usersteen/forge)

## Parallel agents, clear status

Run agents, servers, and plain terminals side by side. Forge keeps their status visible across tabs and projects, so the work that needs you can surface without interrupting everything else.

![Forge command surface showing several projects, agent tabs, terminal status, and a document pane.](public/landing-v7/command-surface.png)

*A project, its active work, and the status that matters in one frame.*

## Repository context, beside the terminal

Browse the bound repository, open files beside the terminal, and edit markdown without rebuilding the same context across windows.

![Forge with a repository explorer, terminal, server command, and markdown document open together.](public/landing-v7/repo-explorer.png)

*The repository explorer and document pane stay attached to the work.*

## Local preview to agent handoff

Design tabs are embedded localhost browsers with navigation and reload. Click an element, leave a note, and send that exact context to Claude Code or Codex in the same project.

![Forge Design mode with an element selected in a local preview and a comment being sent to Codex.](public/landing-v7/design-handoff.png)

*A local preview, an exact visual note, and the next agent prompt in one place.*

## Heat that rewards momentum

Heat is ambient feedback, not a score: as you stay engaged, the workstation gains color, glow, and presence. Themes, alerts, shortcuts, favorites, and persisted sessions support that flow without turning Forge into a full IDE or generic agent dashboard.

## Quick start

1. [Download the latest preview](https://github.com/usersteen/forge/releases/latest) for Windows or macOS.
   - **macOS:** After dragging Forge to **Applications**, if macOS says *"Forge" is damaged and can't be opened*, open Terminal and run `xattr -cr /Applications/Forge.app`, then open Forge normally.
2. In Forge, set **Settings → General → Repos Folder**.
3. Click **+** in the sidebar to add a project from that folder.
4. Click **+** in the tab bar to open a Claude Code or Codex tab.

The in-app **Guide** (bottom-left) is the compact reference for the operating model, tab types, status colors, heat, and shortcuts.

## Current limitations

- Forge is a focused workstation, not a full IDE.
- Onboarding and first-run flow are still being refined.
- This is an early preview; rough edges are expected.

## For builders

Forge uses Tauri v2, React, Vite, xterm.js, Zustand, and `portable-pty`. It supports Windows and macOS. Configuration lives at `~/.forge/config.json`; the shell is detected per platform (PowerShell on Windows, `$SHELL` or `/bin/zsh` on macOS).

### Build from source

Requires Node.js, Rust, and platform build tools (MSVC on Windows, Xcode Command Line Tools on macOS).

```bash
npm install

# development
dev.bat        # Windows
./dev.sh       # macOS

# release
release.bat    # Windows
./release.sh   # macOS
```

### Docs and feedback

- [Product source of truth](docs/product/source-of-truth.md) — positioning, naming, and copy rules
- [Showcase staging guide](docs/showcase-staging-guide.md) — capture-ready scenes for screenshots and demos
- [Retired guided tour](archive/guided-tour/README.md) — preserved with re-enable steps

If you are testing the preview, the most useful feedback is install friction, first-run clarity, terminal reliability, and session recovery. [Open an issue](https://github.com/usersteen/forge/issues) or reach out directly.
