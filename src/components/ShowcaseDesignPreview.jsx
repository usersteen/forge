import { useEffect, useMemo, useState } from "react";
import useForgeStore from "../store/useForgeStore";
import "./PreviewTab.css";

function DesktopIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <rect x="2" y="3" width="12" height="8" rx="1" />
      <path d="M6 13h4M8 11v2" />
    </svg>
  );
}

function TabletIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <rect x="3.5" y="2" width="9" height="12" rx="1.2" />
      <path d="M7.5 12.5h1" />
    </svg>
  );
}

function MobileIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <rect x="5" y="2" width="6" height="12" rx="1.2" />
      <path d="M7.5 12.5h1" />
    </svg>
  );
}

function FullscreenIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 6V3h3M10 3h3v3M13 10v3h-3M6 13H3v-3" />
    </svg>
  );
}

export default function ShowcaseDesignPreview({ tabId }) {
  const screen = useForgeStore((state) => state.showcasePreviewScreensByTab?.[tabId]);
  const captureMode = useMemo(
    () => new URLSearchParams(window.location.search).get("capture") === "1",
    []
  );
  const [phase, setPhase] = useState(captureMode ? 3 : 0);

  useEffect(() => {
    if (captureMode || !screen?.scripted) return undefined;
    let cancelled = false;
    const timers = [];

    const schedule = (nextPhase, delay) => {
      timers.push(window.setTimeout(() => {
        if (!cancelled) setPhase(nextPhase);
      }, delay));
    };

    const run = () => {
      setPhase(0);
      schedule(1, 650);
      schedule(2, 1450);
      schedule(3, 2200);
      schedule(4, 4700);
      timers.push(window.setTimeout(() => {
        if (!cancelled) run();
      }, 6500));
    };

    run();
    return () => {
      cancelled = true;
      timers.forEach(window.clearTimeout);
    };
  }, [captureMode, screen?.scripted]);

  if (!screen) return null;

  const commentMode = phase >= 1;
  const selectionVisible = phase >= 2;
  const composerVisible = phase >= 3 && phase < 4;
  const sent = phase >= 4;

  return (
    <div className="preview-tab showcase-design-preview">
      <div className="preview-toolbar">
        <button type="button" className="preview-tb-btn" aria-label="Back">◀</button>
        <button type="button" className="preview-tb-btn" aria-label="Forward">▶</button>
        <button type="button" className="preview-tb-btn" aria-label="Reload">⟳</button>
        <div className="preview-tb-url">
          <input type="text" value={screen.url} readOnly aria-label="Preview URL" />
        </div>
        <button
          type="button"
          className={`preview-tb-comment${commentMode ? " on" : ""}`}
          aria-pressed={commentMode}
        >
          Comment
        </button>
        <button type="button" className="preview-tb-btn on" aria-label="Desktop view" aria-pressed="true"><DesktopIcon /></button>
        <button type="button" className="preview-tb-btn" aria-label="Tablet view"><TabletIcon /></button>
        <button type="button" className="preview-tb-btn" aria-label="Mobile view"><MobileIcon /></button>
        <button type="button" className="preview-tb-btn preview-tb-fullscreen" aria-label="Full screen preview"><FullscreenIcon /></button>
      </div>

      <div className="preview-body showcase-design-body">
        <div className="showcase-design-page">
          <header className="showcase-design-site-header">
            <span className="showcase-design-site-brand">NORTHSTAR</span>
            <nav aria-label="Preview navigation"><span>Work</span><span>Studio</span><span>Contact</span></nav>
          </header>
          <main className="showcase-design-site-main">
            <span className="showcase-design-eyebrow">Independent product studio</span>
            <h1>{screen.heading}</h1>
            <p>{screen.body}</p>
            <button type="button" className={selectionVisible ? "showcase-design-target is-selected" : "showcase-design-target"}>
              {screen.targetLabel}
            </button>
          </main>
          <footer className="showcase-design-site-footer"><span>Selected work · 2026</span><span>New York</span></footer>
        </div>

        {composerVisible ? (
          <div className="showcase-picker-composer" aria-label="Forge element comment">
            <div className="showcase-picker-target">button.hero-action</div>
            <label className="showcase-picker-field">
              <span>Tab label</span>
              <input type="text" value={screen.tabLabel} readOnly />
            </label>
            <textarea value={screen.comment} readOnly rows="3" aria-label="Comment" />
            <div className="showcase-picker-row">
              <span className="showcase-picker-label">Send to</span>
              <div className="showcase-picker-segment" role="radiogroup" aria-label="Agent">
                <button type="button" role="radio" aria-checked="false">Claude</button>
                <button type="button" className="on" role="radio" aria-checked="true">Codex</button>
              </div>
            </div>
            <div className="showcase-picker-row">
              <span className="showcase-picker-hint">Shift+Enter sends · Esc</span>
              <button type="button" className="showcase-picker-btn">Cancel</button>
              <button type="button" className="showcase-picker-btn primary">Send</button>
            </div>
          </div>
        ) : null}

        {sent ? <div className="showcase-picker-toast">Sent to Codex · opened “{screen.tabLabel}”</div> : null}
      </div>
    </div>
  );
}
