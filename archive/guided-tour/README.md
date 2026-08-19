# Guided Tour (archived)

The overlay guided tour was retired when the Guide's About page became the primary
"what is this" surface. It lives here, outside `src/`, so Vite/Tauri never bundle it,
but it is intact and can be wired back in.

## What was moved here
- `GuidedTour.jsx` — the overlay component (from `src/components/`)
- `tourSteps.js` — the 12 step definitions (from `src/data/`)
- `useTourDemoContent.js` — status-cycle / heat-ramp / theme-cycle demo driver (from `src/hooks/`)
- `tour.css` — everything under `/* ── Guided Tour ── */` cut from `src/styles/global.css`
  (`.tour-overlay`, `.tour-glow-ring`, `.tour-tooltip*`, `.tour-elevated-panel`, `.tour-mock-doc-*`).
- The mock document viewer JSX from `src/components/TerminalArea.jsx` (below).

## What is still live in `src/` (inert while `tourActive === false`)
- Store slice + actions in `src/store/useForgeStore.js`: `tourActive`, `tourStep`,
  `tourExpandedPanel`, `tourSavedState`, `tourOriginalTheme`, `startTour()`, `endTour()`,
  `setTourStep()`, `setTourExpandedPanel()`.
- `data-tour="…"` attributes on Sidebar / TabBar / ProjectExplorer / TerminalArea elements.
- `tourExpandedPanel` watchers in Sidebar, TabBar, ProjectExplorer, NewTabMenu, NewProjectMenu.
- `tourActive` guards in `useTabIdleTick`, `DemoStrip`, `showcaseScenes`, and the
  `tour-elevated-panel` wrapper classes around Settings/Info in Sidebar.

## To re-enable
1. Move the three JS files back to their original folders.
2. Paste `tour.css` back into `global.css` (and add `.tour-glow-ring` to the
   `prefers-reduced-motion` list).
3. In `Sidebar.jsx`: `import GuidedTour`, read `startTour`/`endTour` from the store,
   render `{tourActive && <GuidedTour onClose={endTour} />}`, and add an entry button
   (previously in the Welcome modal and the Guide's About footer).
4. Restore the mock doc viewer in `TerminalArea.jsx` (shown when
   `tourExpandedPanel === "doc-viewer-mock"`, terminal wrapper width 60%):

```jsx
function MockDocViewer() {
  return (
    <div className="tour-mock-doc-viewer">
      <div className="tour-mock-doc-toolbar">
        <span className="tour-mock-doc-title">README.md</span>
        <div className="tour-mock-doc-actions">
          <button type="button" className="tour-mock-doc-btn">Save</button>
          <button type="button" className="tour-mock-doc-btn">Revert</button>
        </div>
      </div>
      <div className="tour-mock-doc-content">
        <div className="tour-mock-doc-line"># Project Name</div>
        <div className="tour-mock-doc-line tour-mock-doc-line-muted"> </div>
        <div className="tour-mock-doc-line">A terminal manager for running multiple</div>
        <div className="tour-mock-doc-line">Claude Code and Codex sessions.</div>
        <div className="tour-mock-doc-line tour-mock-doc-line-muted"> </div>
        <div className="tour-mock-doc-line">## Getting Started</div>
        <div className="tour-mock-doc-line tour-mock-doc-line-muted"> </div>
        <div className="tour-mock-doc-line">Clone the repo and run `npm install`.</div>
      </div>
    </div>
  );
}
```
