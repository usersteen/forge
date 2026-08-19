# Forge - Terminal Multiplexer for Claude Code

## What is this?
A Windows desktop app (Tauri v2 + React) for managing multiple Claude Code terminal sessions.
Two-tier organization: project groups (sidebar) -> terminal tabs (top bar), each running a real terminal via xterm.js + ConPTY.

## Tech Stack
- **Backend:** Tauri v2 (Rust) — process/PTY management
- **Frontend:** React + Vite — UI components
- **Terminal:** xterm.js — renders terminal output
- **PTY:** Windows ConPTY via `portable-pty` crate
- **State:** Zustand
- **Persistence:** JSON config at `~/.forge/config.json`

## Project Structure
See FORGE_PLAN.md for full architecture and spec.

## Build Status

### Session 1: Scaffold + Terminal Foundation
- [x] Rust installed on machine
- [x] Tauri v2 project scaffolded with React + Vite
- [x] PTY management (spawn, write, resize, kill) in Rust
- [x] xterm.js terminal component connected to PTY
- [x] Single working terminal (type commands, see output)

### Session 2: Tabs and Groups
- [x] Zustand store for groups/tabs
- [x] Sidebar with project groups
- [x] Tab bar with terminal tabs
- [x] Tab switching (keep xterm.js instances alive)
- [x] Keyboard shortcuts (Ctrl+Tab/Shift+Tab, Ctrl+PageUp/Down)
- [x] Status bar, inline rename (double-click)

### Session 3: Status Detection + Notifications + Tab Types + DnD
- [x] Parse OSC title-change sequences from PTY output to detect Claude Code status
- [x] Two states: "working" (Claude active) and "waiting" (needs user input)
- [x] Visual status indicators (colored dots, glowing pulse for "waiting")
- [x] Native notifications + synthesized sound on "waiting" transition
- [x] Server tab type (right-click context menu to toggle, blue/red dots)
- [x] PTY exit event from Rust for server tab "exited" detection
- [x] Drag-to-reorder tabs and sidebar groups via @dnd-kit
- [x] Status summary in sidebar (waiting/working counts, priority border color)
- [x] Removed status bar (redundant with sidebar/tab indicators)

### Session 4: Persistence + Polish + Build
- [x] Config save/load (`~/.forge/config.json` via Rust commands)
- [x] Keyboard shortcuts (Ctrl+1-9 jump to tab N)
- [x] Window position/size persistence (restore on startup)
- [x] CWD persistence per tab (passed to PTY spawn)
- [x] Debounced auto-save + save on close
- [x] Build to .exe

### Session 5: Element-Comment Preview Tabs
- [x] New `preview` tab type with Tauri child webview (requires `tauri` `unstable` feature)
- [x] Toolbar with URL field, back/forward/reload, Comment-mode toggle (Ctrl+Shift+C)
- [x] Picker overlay injected into the child webview (`src-tauri/resources/picker.js`)
- [x] Local axum server at `127.0.0.1:47823` (`comment_server.rs`) receives picker submissions
- [x] Submit auto-spawns a new Claude or Codex tab in the same group, prompt prefilled from `~/.forge/comments/<id>.txt`
- [x] Provider chosen per-comment in the composer (radio segmented control)

### Session 6: Menus + Guide Refresh
- [x] Settings reorganized: General (repos folder, alert volume, welcome on launch) · Appearance (theme, effects, sidebar density, provider badge) · Heat (timers, demo mode) · Support (diagnostics, build)
- [x] Guide (ⓘ) rebuilt as the in-app reference: Overview · Projects & Tabs · Status & Alerts · Heat & Themes · Shortcuts
- [x] Shared `BrandHeader` (heat-glow wordmark band) used by the Welcome modal and the Guide overview
- [x] Guided tour retired → `archive/guided-tour/` (outside `src/`, not bundled; README has re-enable steps). Store slice + `data-tour` attributes remain as inert plumbing.

## Reference Surfaces
- **Settings** (`src/components/Settings.jsx`) and **Guide** (`src/components/InfoPanel.jsx`) share the `.settings-panel` chrome: left nav + scrollable content, sized `min(760px|860px, 100vw − 48px)`.
- Copy rules for the Guide, Welcome, and README live in `docs/product/source-of-truth.md` — the Guide is a practical reference, not a marketing surface; heat is described as momentum, never pressure.
- Naming canon in the UI: tab types are **Claude Code, Codex, Dev, Design, Blank**; themes are **Forge, Frost, Void, Spore**.

## Key Decisions
- Cross-platform (Windows + macOS), built for personal use
- Platform-aware shell: PowerShell on Windows, user's $SHELL (or /bin/zsh) on macOS
- Keep it simple — no over-engineering

## Dev Commands
```bash
# Windows
dev.bat              # Run in dev mode (sets up MSVC env)
npx tauri build      # Build .exe (run from Git Bash, no vcvarsall needed)
release.bat          # Bump version, then build reinstallable desktop artifacts

# macOS
./dev.sh             # Run in dev mode
npx tauri build      # Build .app / .dmg
./release.sh         # Bump version, then build
```

## Build Notes
- Build with `npx tauri build` directly from Git Bash — no need for `dev.bat` or Developer Command Prompt
- Build target is at `~/.forge-build/target` (moved outside OneDrive to prevent Explorer freezing)
- Installers output to `~/.forge-build/target/release/bundle/nsis/` and `.../msi/`
- `build.bat` is a clean verification build and does not change tracked version files
- `release.bat` is the reinstallable release path and auto-bumps version before building
- Vite 6 (not 7) due to Node 20 compatibility

## Release Notes
- Pushing a `v*` tag triggers `.github/workflows/release.yml`, which builds artifacts and writes the GitHub release body.
- The "What's New" section is built from `Release-Note:` trailers in commit bodies — add one concise, user-facing line per notable feature or fix:
  ```
  Fix preview flashing behind menus

  - <implementation detail bullets...>

  Release-Note: Design previews no longer flash behind dropdown menus
  ```
- Commits with no `Release-Note:` trailer are treated as polish and collapsed into a single "Plus N smaller commits" line. `Bump version` commits are excluded entirely.
- Keep `Release-Note:` lines feature/fix-focused and short; let polish summarize itself.
