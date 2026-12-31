# Forge explorer audit and improvement proposal

Date: September 9, 2026. Status: proposal; no product implementation.

Forge's strongest opportunity is to make inspecting repository files feel as continuous as working in its terminals. The current explorer combines setup, navigation, and server configuration in a temporary menu. That makes an everyday activity feel like repeatedly opening settings.

## Evidence and limits

Reviewed the current working tree, `.impeccable.md`, product source of truth, explorer, document reader, workspace store, scan/read/write backend, and relevant layout CSS. Inspected the real components in the local `repo-explorer` showcase, expanded folders, measured layout, inspected keyboard semantics, and selected a document.

The showcase supplies sample data and disables native file loading. Its blank server suggestion and loading document are not evidence of desktop defects. Filesystem refresh, scan limits, project switching, draft handling, and save-conflict findings below come from source inspection, not native runtime reproduction. Scores are heuristic judgments, not measured user-study results or a whole-app accessibility certification. Existing uncommitted implementation work was preserved.

## Design verdict

**Identity: pass. Workflow: needs improvement.** Forge has a deliberate visual language: sharp geometry, restrained workstation chrome, compact typography, and semantic status/heat. Its cyan, purple, dark surfaces, and glow are explicitly part of the creator's design brief; removing them to satisfy a generic aesthetic checklist would weaken the product.

What works:

- The document reader sits beside the terminal, keeping reference material near the work.
- File and folder icons, selection plates, and restrained tree motion fit the surrounding interface.
- Project binding, repository favorites, and server commands already provide useful context; their presentation needs a clearer hierarchy.

The biggest opportunity is continuity: find a file, inspect related files, return to a project, and trust that the visible content is current.

## 1. Make browsing continuous and remember each project's place

**Priority: P1. Scope: medium. Suggested passes: /arrange, /harden.**

**Observed problem:** Selecting a supported file closes the explorer. This was reproduced in the showcase. Folder expansion resets when the active project or repository root changes. Scroll position is not saved. Repeated inspection requires reopening the menu; returning to a project also requires reconstructing the folder path.

**Proposal:** Keep the explorer open while selecting files and offer a pin control that docks it into the workspace for sustained browsing. Use a dismissible overlay when unpinned and a resizable dock when pinned, with a minimum terminal width. Remember expanded folders, scroll position, selection, and panel width per project and repository root. Reveal the active document in the tree. Escape should close the temporary explorer and return focus to its trigger.

Keep the first release bounded to continuity and state restoration; pinning should not require redesigning the entire shell.

**Expected outcome:** Comparing neighboring files becomes a continuous sequence of selections. Returning to a project resumes the same location. The terminal remains usable while browsing.

**Acceptance:** Open three neighboring files with zero intervening explorer reopens. Switch A → B → A and recover A's expanded folders, selected file, and scroll position. Confirm the pinned layout leaves a usable terminal at a 1280px window width.

Evidence: `src/components/ProjectExplorer.jsx:318`, `:388`; `src/components/TabBar.jsx:270`; `src/styles/global.css:2125`.

## 2. Add a direct route to files and complete keyboard navigation

**Priority: P1. Scope: medium. Suggested passes: /harden, /clarify.**

**Observed problem:** There is no filename/path search. File rows are clickable `div` elements with no keyboard handler, role, or tab stop; the rendered DOM confirms this. Folder chevrons are buttons, but their labels do not identify the folder and do not expose expanded state. A terminal-oriented power tool requires a mouse for its file-opening task.

**Proposal:** Put “Find a file…” above the tree. Match filenames and relative paths across collapsed folders, show the containing path for duplicate names, and highlight matched text. Provide an app shortcut that does not steal an existing terminal binding. Support Up/Down to move, Left/Right to collapse/expand, Enter to open, Home/End, visible focus, and proper tree semantics. Keep focus distinct from the currently open document.

Search must report when the underlying index is incomplete; it must not treat the capped tree as a complete repository. See improvement 4.

**Expected outcome:** A known filename is reachable without knowing its directory structure. Browsing becomes possible entirely from the keyboard, benefiting both frequent terminal users and assistive-technology users.

**Acceptance:** Find and open a deeply nested file using only the keyboard, starting from collapsed folders. Distinguish two `index.ts` results by their paths. Announce folder names, expansion, selection, and result count meaningfully.

Evidence: `src/components/ProjectExplorer.jsx:219–246`; rendered row semantics.

## 3. Put files first and move configuration out of the browsing path

**Priority: P2. Scope: small. Suggested passes: /distill, /arrange, /clarify.**

**Observed problem:** The measured explorer is 500px wide, with approximately 232px above the file tree in the inspected blank-command state. That space contains repository actions, the full root path, star/clear controls, and server command configuration. After expanding the sample docs folder, the tree itself occupies approximately 184px. Setup visually outweighs browsing.

**Proposal:** Use a compact repository identity row, the file search field, and the tree. Move Change Path, Unbind Repository, favorites, and Open in Explorer/Finder into a repository actions menu. Move the command editor to the Server creation flow or a collapsed project settings section. Retain a compact contextual route to edit it. Offer the existing native folder picker alongside paste when binding an unconfigured project.

Use one consistent indentation increment: the present tree combines nested 18px margins with depth-based padding, consuming filename space faster as nesting increases. Reveal complete paths on focus/hover. Replace inert unsupported-file clicks with an explanation and an Open Externally action. Make HTML preview versus source viewing explicit.

**Expected outcome:** Files become the obvious focus on opening the explorer. More filenames fit without scrolling or truncation, and infrequent setup tasks stop competing with everyday navigation.

**Acceptance:** In the same bound-repo state, reduce the area before the first file row to roughly 80–100px, reclaiming at least four 30px file rows in a height-constrained panel. Check long paths and nesting at 1280px and 1440px window widths. Keep configuration discoverable within one menu opening.

Evidence: runtime geometry; `src/components/ProjectExplorer.jsx:404–506`; `src/styles/global.css:2413`; `src/components/ProjectExplorer.jsx:224`.

## 4. Make repository freshness and completeness trustworthy

**Priority: P1. Scope: medium to large. Suggested passes: /harden, /optimize.**

**Source finding:** Scanning runs on project/root changes and explicit Refresh. Loading replaces the previous tree. Ready documents remain cached until reloaded. The backend caps scan depth at 8, entries per directory at 200, and total nodes at 5,000. A truncated scan can be stored as `ready` with an error string that the explorer does not display in that state. A partial tree can therefore look complete.

**Proposal:** Preserve the last usable tree during background refresh. Refresh on return to the app and add debounced filesystem notifications for the active repository. Update unchanged readers automatically; mark externally modified files when a local draft exists. Show actionable partial-scan information at affected folders. Use incremental folder loading to make files beyond the initial limits reachable, retaining explicit ignore controls and performance bounds.

Implement in two steps: expose freshness/completeness and retain the current tree first; add filesystem notifications and incremental loading second. Do not remove the scan limits without replacing their performance protection.

**Expected outcome:** Files created by agents appear without a manual discovery ritual. Missing files and stale content become explainable, and refreshing does not erase the user's place.

**Acceptance:** An externally created or renamed file appears within a proposed two-second target in the active repo under normal load. Refresh keeps the current tree usable. A directory with more than 200 entries exposes a way to reach remaining files. A ready reader reflects external changes or clearly marks a conflict.

Evidence: `src/App.jsx:410–476`; `src/store/useForgeStore.js:1080–1103`; `src-tauri/src/workspace.rs:8–10`.

## 5. Protect document drafts across projects and concurrent agent edits

**Priority: P1; validate first because the potential consequence is lost work. Scope: medium. Suggested pass: /harden.**

**Source finding:** Reader drafts and editing state are keyed only by relative path, then filtered against the active project's open files. Switching between projects with different open filenames can discard a draft; projects with the same relative filename can retain the wrong project's draft. Clearing or changing a repository also clears open documents outside the reader's individual close guard. The backend writes Markdown directly without checking whether its contents changed since the read.

These are concrete code paths requiring targeted reproduction before implementation. No real document was edited or overwritten during this audit.

**Proposal:** Own drafts by project + repository root + relative path, retain them across navigation, and route close/unbind/rebind through a shared dirty-document check. Save against the file version originally read. If the disk version differs, preserve the draft and offer comparison, saving a copy, or explicit replacement. Use an atomic write strategy where supported and keep save failures recoverable.

**Expected outcome:** Switching projects cannot mix or silently lose drafts. Saving a note cannot silently overwrite a newer agent edit. Users can rely on Forge's existing Markdown editing capability while agents work in the same repo.

**Acceptance:** Edit `README.md` in two projects and verify independent drafts. Switch to a project with no documents and back without losing an edit. Modify a file externally between read and save; the original save must detect the mismatch and retain both versions. Unbind and failed-save paths preserve the user's work.

Evidence: `src/components/DocumentViewer.jsx:62–82`, `:203`; `src/store/useForgeStore.js:910`; `src-tauri/src/workspace.rs:242`.

## Optional larger direction: a Changes view beside Files

After the core browsing and trust improvements, add a read-only Changes view with Git status, modified/untracked file counts, and inline diffs. File selection would reuse the improved explorer and reader.

The useful question is “What changed while the agents were working?” Git provides evidence for the change itself; it does not establish which agent authored it. Avoid implying agent attribution without recorded evidence.

**Expected outcome:** Users can inspect the results of parallel work directly beside their terminals. This is the strongest feature expansion identified, but it depends on trustworthy refresh and document handling. Validate value by reviewing a small agent-produced change entirely in Forge before building broader Git workflows.

## Heuristic scorecard

Scoped to the explorer and adjacent document workflow. Each score is out of 4; 4 means excellent.

| Heuristic | Score | Main evidence |
|---|---:|---|
| System status | 2 | Loading/error states exist; partial scans and cached-content freshness are unclear. |
| Match to user expectations | 3 | Familiar files/folders; setup dominates the browsing surface. |
| User control | 2 | Escape and reader close/reload guards exist; selection dismisses navigation and draft lifecycle has gaps. |
| Consistency and standards | 2 | Cohesive styling, incomplete tree keyboard semantics, differing file-open outcomes. |
| Error prevention | 1 | Draft identity and concurrent-save checks are insufficient in source. |
| Recognition over recall | 2 | Visible tree and selected file; no direct file search or restored project expansion. |
| Efficiency | 1 | Manual traversal and repeated menu opening; no keyboard file activation. |
| Minimalist design | 2 | Strong visual identity; configuration overweights the explorer. |
| Error recovery | 2 | Retry and reload exist; partial scans and unsupported selections lack clear recovery. |
| Help and documentation | 3 | Guide explains browsing, editing, favorites, and reader resizing. |
| **Total** | **20/40** | **Acceptable foundation; significant workflow improvements needed.** |

Cognitive-load checklist: **4 of 8 fail** in the inspected explorer: single focus, visual hierarchy, working-memory continuity, and progressive disclosure. Grouping is reasonably clear; the raw number of file rows is not itself treated as overload.

## Persona walkthroughs

- **Power user:** Reopening navigation for each document and traversing folders by mouse interrupts terminal flow. Improvements 1–3 address this.
- **Keyboard/screen-reader user:** Folder controls can receive focus, but file rows cannot be activated through their own keyboard interaction. Improvement 2 is a functional requirement, not cosmetic polish.
- **Forge operator running many agents:** Returns to collapsed navigation and potentially stale content while agents modify files. Relative-path draft identity and unconditional saves make project switching and review risky. Improvements 1, 4, and 5 address this.

## Recommended sequence

1. Reproduce and fix the draft-isolation and save-conflict cases in improvement 5.
2. Deliver improvements 1–3 as one coherent explorer interaction pass: continuous browsing, direct file access, compact hierarchy. Start with the small hierarchy changes if a quick visible improvement is needed.
3. Deliver improvement 4 in its two bounded stages.
4. Run /polish on the completed interactions, including keyboard focus, window sizing, tree indentation, and reduced-motion behavior.
5. Evaluate the optional Changes view after the existing workflow is reliable.

All numeric outcomes above are proposed acceptance targets, not promises of measured productivity gains. No implementation approval is assumed by this proposal.
