import { useEffect, useState } from "react";
import useForgeStore from "../store/useForgeStore";
import useEscapeKey from "../hooks/useEscapeKey";
import { HEAT_LABELS } from "../utils/heat";
import { getThemeHeatColors, getThemeOptions } from "../utils/themes";
import BrandHeader from "./BrandHeader";

/* ---------- Nav icons ---------- */

function OverviewIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <line x1="12" y1="16" x2="12" y2="12" />
      <line x1="12" y1="8" x2="12.01" y2="8" />
    </svg>
  );
}

function ProjectsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="3" width="7" height="7" />
      <rect x="14" y="3" width="7" height="7" />
      <rect x="3" y="14" width="7" height="7" />
      <rect x="14" y="14" width="7" height="7" />
    </svg>
  );
}

function StatusIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="4" fill="currentColor" stroke="none" />
    </svg>
  );
}

function HeatIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 10.941C14.333 7.633 12.167 3.118 11 2c0 3.395-2.235 5.299-3.667 6.706C5.903 10.114 5 12 5 14.294 5 17.998 8.134 21 12 21s7-3.002 7-6.706c0-1.712-1.232-4.403-2.333-5.588-2.084 3.353-3.257 3.353-4.667 2.235z" />
    </svg>
  );
}

function ShortcutsIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="2" y="4" width="20" height="16" rx="2" />
      <path d="M6 8h1" /><path d="M10 8h1" /><path d="M14 8h1" /><path d="M18 8h1" />
      <path d="M6 12h1" /><path d="M18 12h1" />
      <path d="M9 16h6" />
    </svg>
  );
}

const INFO_CATEGORIES = [
  { id: "overview", label: "Overview", icon: OverviewIcon },
  { id: "projects", label: "Projects & Tabs", icon: ProjectsIcon },
  { id: "status", label: "Status & Alerts", icon: StatusIcon },
  { id: "heat", label: "Heat & Themes", icon: HeatIcon },
  { id: "shortcuts", label: "Shortcuts", icon: ShortcutsIcon },
];

/* ---------- Shared bits ---------- */

function KeyValueList({ rows }) {
  return (
    <dl className="info-kv">
      {rows.map(([key, value]) => (
        <div className="info-kv-row" key={key}>
          <dt>{key}</dt>
          <dd>{value}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ---------- Overview ---------- */

const FIRST_STEPS = [
  { title: "Set a Repos Folder", body: "Settings › General. Every repo inside becomes a quick pick." },
  { title: "Add a project", body: "Click + at the bottom of the sidebar and choose a repo." },
  { title: "Open a tab", body: "Click + in the tab bar. Claude Code and Codex launch on their own." },
];

function OverviewSection() {
  return (
    <>
      <BrandHeader className="info-brand-header" version={__APP_VERSION__} />

      <p className="info-lede">
        A desktop workstation for parallel AI coding. Run Claude Code, Codex, server processes,
        and plain terminals across projects, and see which one is waiting on you.
      </p>

      <h2>The model</h2>
      <KeyValueList
        rows={[
          ["Project", "A group in the sidebar, usually bound to one repo. It holds tabs and remembers its layout."],
          ["Tab", "One terminal. Claude Code, Codex, Dev (server), Design (preview), or Blank."],
          ["Status", "Every tab has a dot: idle, working, or waiting. The sidebar rolls them up per project."],
          ["Heat", "Momentum. Responding to waiting tabs warms the interface through six stages; it cools when you step away."],
        ]}
      />

      <h2>First steps</h2>
      <ol className="info-steps">
        {FIRST_STEPS.map((step, i) => (
          <li className="info-step" key={step.title}>
            <span className="info-step-n">{i + 1}</span>
            <span className="info-step-title">{step.title}</span>
            <span className="info-step-body">{step.body}</span>
          </li>
        ))}
      </ol>

      <p className="info-footnote">
        Projects, tabs, names, and window position persist in <code>~/.forge/config.json</code>.
      </p>
    </>
  );
}

/* ---------- Projects & Tabs ---------- */

const TAB_TYPES = [
  { id: "claude", label: "Claude Code", dot: "status-dot waiting waiting-hot", desc: "Launches the agent" },
  { id: "codex", label: "Codex", dot: "status-dot waiting waiting-hot", desc: "Launches the agent" },
  { id: "server", label: "Dev", dot: "status-dot server-running", desc: "Servers and watchers" },
  { id: "preview", label: "Design", dot: "status-dot preview-running", desc: "Localhost preview" },
  { id: "blank", label: "Blank", dot: "status-dot", desc: "Plain shell" },
];

function TabTypeStrip() {
  return (
    <div className="info-tab-types">
      {TAB_TYPES.map((t) => (
        <div className="info-tab-type" key={t.id}>
          <span className={`quick-tab-option-icon quick-tab-option-icon-${t.id}`} aria-hidden="true">
            <span className={t.dot} />
          </span>
          <div className="info-tab-type-copy">
            <span className="info-tab-type-label">{t.label}</span>
            <span className="info-tab-type-desc">{t.desc}</span>
          </div>
        </div>
      ))}
    </div>
  );
}

function ProjectsSection() {
  return (
    <>
      <h2>Projects</h2>
      <KeyValueList
        rows={[
          ["Create", <>Click <strong>+</strong> in the sidebar. Pick a starred repo, a repo from your Repos Folder, or paste a path.</>],
          ["Rename", "Double-click, or right-click → Rename."],
          ["Reorder", "Drag up or down."],
          ["Close", "Right-click → Close Project."],
          ["Worktrees", "Right-click a git project → Add Worktree. Worktrees nest under the parent; right-click one to remove it."],
        ]}
      />

      <h2>Tabs</h2>
      <TabTypeStrip />
      <KeyValueList
        rows={[
          ["Open", <>Click <strong>+</strong> in the tab bar and pick a type. Dev suggests a start command from <code>package.json</code>.</>],
          ["Rename", "Double-click, or right-click → Rename."],
          ["Reorder", "Drag left or right."],
          ["Convert", "Right-click → Set as Server Terminal (or back to AI Terminal)."],
        ]}
      />

      <h2>Explorer &amp; Documents</h2>
      <KeyValueList
        rows={[
          ["Browse", "The explorer button at the left of the tab bar opens the active project's file tree."],
          ["Open", "Click a file to view it beside the terminal — markdown, text, code, images."],
          ["Edit", "Markdown files are editable in place. Save or Revert from the toolbar."],
          ["Star", "Star a repo in the explorer to pin it as a quick pick when creating projects."],
          ["Resize", "Drag the divider between the terminal and the document pane."],
        ]}
      />

      <h2>Design Tabs</h2>
      <KeyValueList
        rows={[
          ["Preview", "Loads a localhost URL in an embedded browser with back, forward, and reload."],
          ["Comment", <>Toggle comment mode (<kbd>Ctrl+Shift+C</kbd>), click an element, write a note, and choose Claude or Codex.</>],
          ["Handoff", "Forge opens a new tab in the same project with the comment pre-filled as the prompt."],
        ]}
      />
    </>
  );
}

/* ---------- Status & Alerts ---------- */

const STATUS_LEGEND = [
  { dot: "info-dot", label: "Idle", desc: "Nothing running" },
  { dot: "info-dot working", label: "Working", desc: "Agent is busy" },
  { dot: "info-dot waiting", label: "Waiting", desc: "Needs your input" },
  { dot: "info-dot server-running", label: "Server", desc: "Process running" },
  { dot: "info-dot preview-running", label: "Design", desc: "Preview attached" },
];

function StatusSection() {
  return (
    <>
      <h2>Status</h2>
      <div className="info-status-legend">
        {STATUS_LEGEND.map((s) => (
          <div className="info-status-card" key={s.label}>
            <span className={s.dot} />
            <span className="info-status-label">{s.label}</span>
            <span className="info-status-desc">{s.desc}</span>
          </div>
        ))}
      </div>
      <KeyValueList
        rows={[
          ["Detection", "Read from terminal output. No hooks, no setup. Works for Claude Code and Codex."],
          ["Sidebar", "Each project shows a dot summary; the project border takes the most urgent color."],
          ["Colors", "Status colors follow the active theme."],
        ]}
      />

      <h2>Alerts</h2>
      <KeyValueList
        rows={[
          ["When", "A background tab starts waiting."],
          ["What", "A native notification and a short sound. Quieter for the active tab while Forge is focused."],
          ["Volume", "Settings › General › Alert Volume. Zero mutes."],
        ]}
      />
    </>
  );
}

/* ---------- Heat & Themes ---------- */

function HeatInfoSection() {
  const theme = useForgeStore((s) => s.theme);
  const themeVariant = useForgeStore((s) => s.themeVariant);
  const heatColors = getThemeHeatColors(theme, themeVariant);
  const themeOptions = getThemeOptions();

  return (
    <>
      <h2>Heat</h2>
      <p>
        Heat is momentum. Responding to waiting tabs warms the interface through six stages —
        the header glows, borders warm, embers rise. Step away and it cools on its own. There is no score.
      </p>
      <div className="info-heat-preview">
        {heatColors.map((color, i) => (
          <div className="info-heat-stage" key={i}>
            <div
              className="info-heat-swatch"
              style={{
                background: color,
                boxShadow: i >= 3 ? `0 0 ${6 + (i - 2) * 4}px ${color}` : "none",
              }}
            />
            <span className="info-heat-label">{HEAT_LABELS[i]}</span>
          </div>
        ))}
      </div>
      <KeyValueList
        rows={[
          ["Streak", "Answer a waiting tab within the streak window to gain a stage."],
          ["Cooldown", "Idle past the cooldown window to lose one."],
          ["Tune", "Settings › Heat sets both windows. Demo Mode there previews every stage."],
        ]}
      />

      <h2>Themes</h2>
      <div className="info-theme-list">
        {themeOptions.map((opt) => {
          const ramp = getThemeHeatColors(opt.value, opt.value === theme ? themeVariant : null);
          return (
            <div className={`info-theme-row${opt.value === theme ? " info-theme-row-active" : ""}`} key={opt.value}>
              <span className="info-theme-name">{opt.label}</span>
              <span className="info-theme-ramp" aria-hidden="true">
                {ramp.map((c, i) => <i key={i} style={{ background: c }} />)}
              </span>
              {opt.value === theme && <span className="info-theme-current">Current</span>}
            </div>
          );
        })}
      </div>
      <KeyValueList
        rows={[
          ["Switch", "Settings › Appearance › Theme."],
          ["Effects", "Particles and glow can be turned off in Settings › Appearance."],
        ]}
      />
    </>
  );
}

/* ---------- Shortcuts ---------- */

const SHORTCUT_GROUPS = [
  {
    title: "Navigate",
    keys: [
      ["Ctrl+Tab", "Next tab"],
      ["Ctrl+Shift+Tab", "Previous tab"],
      ["Ctrl+1–9", "Tab 1–9"],
      ["Ctrl+PageDown", "Next project"],
      ["Ctrl+PageUp", "Previous project"],
    ],
  },
  {
    title: "Terminal",
    keys: [
      ["Ctrl+C", "Interrupt (never copies)"],
      ["Ctrl+Shift+C", "Copy selection"],
      ["Ctrl+V / Ctrl+Shift+V", "Paste"],
      ["Ctrl+Enter", "Newline without running"],
      ["Esc", "Close menus and panels"],
    ],
  },
];

function ShortcutsSection() {
  return (
    <>
      <h2>Keyboard</h2>
      <div className="info-shortcut-groups">
        {SHORTCUT_GROUPS.map((group) => (
          <div className="info-shortcut-group" key={group.title}>
            <h3>{group.title}</h3>
            <div className="info-shortcuts">
              {group.keys.map(([k, v]) => (
                <div className="info-shortcut-row" key={k}>
                  <kbd>{k}</kbd>
                  <span>{v}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      <h2>Mouse</h2>
      <KeyValueList
        rows={[
          ["Double-click", "Rename a project or tab"],
          ["Right-click", "Actions for projects, tabs, and open documents"],
          ["Drag", "Reorder projects and tabs; resize the document pane"],
        ]}
      />
    </>
  );
}

const INFO_SECTIONS = {
  overview: OverviewSection,
  projects: ProjectsSection,
  status: StatusSection,
  heat: HeatInfoSection,
  shortcuts: ShortcutsSection,
};

export default function InfoPanel({ onClose, exiting, onExited }) {
  useEscapeKey(onClose);
  const [activeCategory, setActiveCategory] = useState("overview");
  const [isReady, setIsReady] = useState(false);
  const ActiveSection = INFO_SECTIONS[activeCategory];

  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const overlayClassName = [
    "settings-overlay",
    "surface-overlay",
    isReady && !exiting && "modal-open",
    exiting && "modal-exiting",
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div
      className={overlayClassName}
      onClick={onClose}
      onTransitionEnd={
        exiting
          ? (event) => {
              if (event.target === event.currentTarget) onExited?.();
            }
          : undefined
      }
    >
      <div className="settings-panel info-panel surface-panel" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <span>Guide</span>
          <button className="settings-close" onClick={onClose} aria-label="Close guide">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="settings-body">
          <nav className="settings-nav">
            {INFO_CATEGORIES.map((cat) => (
              <button
                key={cat.id}
                type="button"
                className={`settings-nav-btn${activeCategory === cat.id ? " settings-nav-btn-active" : ""}`}
                onClick={() => setActiveCategory(cat.id)}
              >
                <span className="settings-nav-icon" aria-hidden="true">
                  <cat.icon />
                </span>
                <span>{cat.label}</span>
              </button>
            ))}
          </nav>
          <div className="settings-content" key={activeCategory}>
            <ActiveSection />
          </div>
        </div>
      </div>
    </div>
  );
}
