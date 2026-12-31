import { invoke } from "@tauri-apps/api/core";
import { useEffect, useState } from "react";
import useForgeStore from "../store/useForgeStore";
import useEscapeKey from "../hooks/useEscapeKey";
import { getThemeOptions, getThemeStatusColors } from "../utils/themes";

const IS_MACOS = navigator.platform.startsWith("Mac");

function AppearanceIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 3h-4a2 2 0 0 0-2 2v12a4 4 0 0 0 8 0V5a2 2 0 0 0-2-2z" />
      <path d="M13 7.35l-2-2a2 2 0 0 0-2.828 0L5.344 8.178a2 2 0 0 0 0 2.828l9 9" />
      <path d="M7.3 13H5a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h12" />
      <path d="M17 17h.01" />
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

function GeneralIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <line x1="4" y1="6" x2="20" y2="6" />
      <line x1="4" y1="12" x2="20" y2="12" />
      <line x1="4" y1="18" x2="20" y2="18" />
      <circle cx="9" cy="6" r="2" fill="var(--bg-sidebar)" />
      <circle cx="15" cy="12" r="2" fill="var(--bg-sidebar)" />
      <circle cx="8" cy="18" r="2" fill="var(--bg-sidebar)" />
    </svg>
  );
}

function SupportIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="10" />
      <circle cx="12" cy="12" r="4" />
      <line x1="4.93" y1="4.93" x2="9.17" y2="9.17" />
      <line x1="14.83" y1="14.83" x2="19.07" y2="19.07" />
      <line x1="14.83" y1="9.17" x2="19.07" y2="4.93" />
      <line x1="4.93" y1="19.07" x2="9.17" y2="14.83" />
    </svg>
  );
}

const CATEGORIES = [
  { id: "general", label: "General", icon: GeneralIcon, blurb: "Where your repos live, alert volume, and startup." },
  { id: "appearance", label: "Appearance", icon: AppearanceIcon, blurb: "Theme, effects, and how the sidebar reads." },
  { id: "heat", label: "Heat", icon: HeatIcon, blurb: "How fast the forge warms and cools." },
  { id: "support", label: "Support", icon: SupportIcon, blurb: "Diagnostics export and build info." },
];

const PROJECT_MENU_DETAIL_OPTIONS = [
  {
    value: "simple",
    label: "Compact",
    hint: "Dense project scan with a single dot strip.",
  },
  {
    value: "detailed",
    label: "Detailed",
    hint: "Shows named tab rows inside each project item.",
  },
];

function ProjectMenuModePreview({ mode, active }) {
  const previewTabs = [
    { label: "Server", statusClass: "server-running" },
    { label: "Plan", statusClass: "waiting waiting-hot" },
    { label: "Review", statusClass: "working" },
  ];

  return (
    <div className={`settings-project-menu-preview${active ? " settings-project-menu-preview-active" : ""}`} aria-hidden="true">
      <div className="settings-project-menu-preview-header">
        <span className="settings-project-menu-preview-title">forge</span>
      </div>
      <div className="settings-project-menu-preview-body">
        <div className="settings-project-menu-preview-project">
          <div className="settings-project-menu-preview-project-name">Forge</div>
          <div className="settings-project-menu-preview-branch">main</div>
          {mode === "detailed" ? (
            <div className="settings-project-menu-preview-tabs">
              {previewTabs.map((tab, index) => (
                <div
                  key={tab.label}
                  className={`settings-project-menu-preview-tab${index === 1 ? " settings-project-menu-preview-tab-active" : ""}`}
                >
                  <span className={`sidebar-dot settings-project-menu-preview-dot ${tab.statusClass}`} />
                  <span className="settings-project-menu-preview-tab-label">{tab.label}</span>
                </div>
              ))}
            </div>
          ) : (
            <div className="settings-project-menu-preview-dots">
              {previewTabs.map((tab) => (
                <span key={tab.label} className={`sidebar-dot settings-project-menu-preview-dot ${tab.statusClass}`} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AppearanceSection({ onClose }) {
  const theme = useForgeStore((s) => s.theme);
  const fxEnabled = useForgeStore((s) => s.fxEnabled);
  const showProviderBadge = useForgeStore((s) => s.showProviderBadge);
  const projectMenuDetail = useForgeStore((s) => s.projectMenuDetail);
  const setTheme = useForgeStore((s) => s.setTheme);
  const setFxEnabled = useForgeStore((s) => s.setFxEnabled);
  const setShowProviderBadge = useForgeStore((s) => s.setShowProviderBadge);
  const setProjectMenuDetail = useForgeStore((s) => s.setProjectMenuDetail);
  const themeOptions = getThemeOptions();

  return (
    <>
      <div className="settings-row">
        <label>Theme</label>
        <div className="settings-chip-group">
          {themeOptions.map((option) => {
            const statusColors = getThemeStatusColors(option.value);
            return (
              <button
                key={option.value}
                type="button"
                className={`settings-chip${theme === option.value ? " settings-chip-active" : ""}`}
                onClick={() => setTheme(option.value)}
              >
                <span className="settings-theme-chip-preview" aria-hidden="true">
                  <span
                    className="settings-theme-chip-dot settings-theme-chip-dot-waiting"
                    style={{ background: statusColors.waiting }}
                  />
                  <span
                    className="settings-theme-chip-dot settings-theme-chip-dot-working"
                    style={{ background: statusColors.working }}
                  />
                </span>
                <span className="settings-theme-chip-label">{option.label}</span>
              </button>
            );
          })}
        </div>
        <span className="settings-hint">
          Sets the color palette for status dots, effects, and the heat ramp.
        </span>
      </div>
      <div className="settings-row-inline">
        <div>
          <label>Effects</label>
          <span className="settings-hint">Particle effects and glow animations as the forge heats up.</span>
        </div>
        <button
          type="button"
          className={`settings-toggle${fxEnabled ? " settings-toggle-on" : ""}`}
          onClick={() => setFxEnabled(!fxEnabled)}
          aria-label={fxEnabled ? "Disable effects" : "Enable effects"}
        />
      </div>
      <div className="settings-row">
        <label>Sidebar Density</label>
        <div className="settings-project-menu-grid">
          {PROJECT_MENU_DETAIL_OPTIONS.map((option) => {
            const active = projectMenuDetail === option.value;
            return (
              <button
                key={option.value}
                type="button"
                className={`settings-project-menu-card${active ? " settings-project-menu-card-active" : ""}`}
                onClick={() => setProjectMenuDetail(option.value)}
              >
                <ProjectMenuModePreview mode={option.value} active={active} />
                <span className="settings-project-menu-card-title">{option.label}</span>
                <span className="settings-project-menu-card-hint">{option.hint}</span>
              </button>
            );
          })}
        </div>
        <span className="settings-hint">
          Compact keeps the sidebar dense. Detailed expands each project into named tab rows.
        </span>
      </div>
      <div className="settings-row-inline">
        <div>
          <label>Provider Badge</label>
          <span className="settings-hint">Show a CL / CX chip on the active tab.</span>
        </div>
        <button
          type="button"
          className={`settings-toggle${showProviderBadge ? " settings-toggle-on" : ""}`}
          onClick={() => setShowProviderBadge(!showProviderBadge)}
          aria-label={showProviderBadge ? "Hide provider badge" : "Show provider badge"}
        />
      </div>
    </>
  );
}

function GeneralSection() {
  const soundVolume = useForgeStore((s) => s.soundVolume);
  const setSoundVolume = useForgeStore((s) => s.setSoundVolume);
  const showWelcomeOnLaunch = useForgeStore((s) => s.showWelcomeOnLaunch);
  const setShowWelcomeOnLaunch = useForgeStore((s) => s.setShowWelcomeOnLaunch);

  return (
    <>
      <ReposFolderRow />

      <div className="settings-row">
        <label>Alert Volume</label>
        <div className="settings-time-row">
          <input
            type="range"
            className="settings-slider"
            min={0}
            max={100}
            value={soundVolume}
            onChange={(e) => setSoundVolume(Number(e.target.value))}
          />
          <span className="settings-time-label">{soundVolume === 0 ? "Muted" : `${soundVolume}%`}</span>
        </div>
        <span className="settings-hint">Plays a sound when a background tab starts waiting for input. Quieter for the active tab while Forge is focused.</span>
      </div>

      <div className="settings-row-inline">
        <div>
          <label>Welcome Screen</label>
          <span className="settings-hint">Show the welcome dialog when Forge launches.</span>
        </div>
        <button
          type="button"
          className={`settings-toggle${showWelcomeOnLaunch ? " settings-toggle-on" : ""}`}
          onClick={() => setShowWelcomeOnLaunch(!showWelcomeOnLaunch)}
          aria-label={showWelcomeOnLaunch ? "Hide welcome screen on launch" : "Show welcome screen on launch"}
        />
      </div>
    </>
  );
}

function HeatSection({ onClose }) {
  const setDemoHeatStage = useForgeStore((s) => s.setDemoHeatStage);
  const storeStreakTimer = useForgeStore((s) => s.streakTimer);
  const storeCooldownTimer = useForgeStore((s) => s.cooldownTimer);
  const storeTabRecency = useForgeStore((s) => s.tabRecencyMinutes);
  const setStreakTimer = useForgeStore((s) => s.setStreakTimer);
  const setCooldownTimer = useForgeStore((s) => s.setCooldownTimer);
  const setTabRecencyMinutes = useForgeStore((s) => s.setTabRecencyMinutes);

  const [localStreak, setLocalStreak] = useState(storeStreakTimer);
  const [localCooldown, setLocalCooldown] = useState(storeCooldownTimer);
  const [localRecency, setLocalRecency] = useState(storeTabRecency);

  const isDirty =
    localStreak !== storeStreakTimer ||
    localCooldown !== storeCooldownTimer ||
    localRecency !== storeTabRecency;

  const save = () => {
    setStreakTimer(localStreak);
    setCooldownTimer(localCooldown);
    setTabRecencyMinutes(localRecency);
  };

  const streakMin = Math.floor(localStreak / 60000);
  const streakSec = Math.floor((localStreak % 60000) / 1000);
  const cooldownMin = Math.floor(localCooldown / 60000);
  const cooldownSec = Math.floor((localCooldown % 60000) / 1000);

  const updateStreak = (min, sec) => setLocalStreak((min * 60 + sec) * 1000);
  const updateCooldown = (min, sec) => setLocalCooldown((min * 60 + sec) * 1000);

  const launchDemo = () => {
    setDemoHeatStage(0);
    onClose?.();
  };

  return (
    <>
      <p className="settings-description">
        Heat is momentum. Responding to waiting tabs warms the interface through six stages; step away and it cools. These windows set the pace.
      </p>
      <div className="settings-row">
        <label>Streak Timer</label>
        <div className="settings-time-row">
          <input
            type="number"
            className="settings-time-input"
            min={0}
            max={9}
            value={streakMin}
            onChange={(e) => updateStreak(Math.max(0, Number(e.target.value)), streakSec)}
          />
          <span className="settings-time-label">min</span>
          <input
            type="number"
            className="settings-time-input"
            min={0}
            max={59}
            value={streakSec}
            onChange={(e) => updateStreak(streakMin, Math.min(59, Math.max(0, Number(e.target.value))))}
          />
          <span className="settings-time-label">sec</span>
        </div>
        <span className="settings-hint">Time window to respond and gain a heat level</span>
      </div>
      <div className="settings-row">
        <label>Cooldown Timer</label>
        <div className="settings-time-row">
          <input
            type="number"
            className="settings-time-input"
            min={0}
            max={9}
            value={cooldownMin}
            onChange={(e) => updateCooldown(Math.max(0, Number(e.target.value)), cooldownSec)}
          />
          <span className="settings-time-label">min</span>
          <input
            type="number"
            className="settings-time-input"
            min={0}
            max={59}
            value={cooldownSec}
            onChange={(e) => updateCooldown(cooldownMin, Math.min(59, Math.max(0, Number(e.target.value))))}
          />
          <span className="settings-time-label">sec</span>
        </div>
        <span className="settings-hint">Idle time before losing one heat level</span>
      </div>
      <div className="settings-row">
        <label>Tab Recency</label>
        <div className="settings-time-row">
          <input
            type="number"
            className="settings-time-input"
            min={1}
            max={60}
            value={localRecency}
            onChange={(e) => setLocalRecency(Number(e.target.value))}
          />
          <span className="settings-time-label">min</span>
        </div>
        <span className="settings-hint">How long a waiting tab stays hot before cooling to the theme's cold color</span>
      </div>
      <button
        type="button"
        className="settings-path-save"
        onClick={save}
        disabled={!isDirty}
      >
        {isDirty ? "Save" : "Saved"}
      </button>

      <div className="settings-row-inline">
        <div>
          <label>Demo Mode</label>
          <span className="settings-hint">Step through every heat stage, theme, and particle style live. Press Esc to exit.</span>
        </div>
        <button
          type="button"
          className="settings-path-save"
          onClick={launchDemo}
        >
          Enter Demo
        </button>
      </div>
    </>
  );
}

function ReposFolderRow() {
  const reposRootPath = useForgeStore((s) => s.reposRootPath);
  const setReposRootPath = useForgeStore((s) => s.setReposRootPath);
  const [localPath, setLocalPath] = useState(reposRootPath || "");
  const [editing, setEditing] = useState(!reposRootPath);
  const isDirty = localPath.trim() !== (reposRootPath || "");

  const commitPath = () => {
    const trimmed = localPath.trim();
    if (trimmed) {
      setReposRootPath(trimmed);
      setEditing(false);
    } else {
      setReposRootPath(null);
    }
  };

  return (
    <>
      <div className="settings-row">
        <label>Repos Folder</label>
        {editing ? (
          <>
            <div className="settings-path-row">
              <input
                className="new-project-path-input"
                type="text"
                placeholder={IS_MACOS ? "e.g. /Users/you/GitHub" : "e.g. C:\\Users\\you\\GitHub"}
                value={localPath}
                onChange={(e) => setLocalPath(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter") commitPath(); }}
              />
              <button
                type="button"
                className="settings-path-save"
                onClick={commitPath}
                disabled={!isDirty}
              >
                {isDirty ? "Save" : "Saved"}
              </button>
            </div>
          </>
        ) : (
          <div className="welcome-repo-display">
            <span className="welcome-repo-path">{reposRootPath}</span>
            <button type="button" className="welcome-repo-change" onClick={() => setEditing(true)}>
              Change
            </button>
          </div>
        )}
        <span className="settings-hint">Parent folder containing your repos. Shown as quick picks when creating a new project.</span>
      </div>
    </>
  );
}

function SupportSection() {
  return (
    <>
      <DiagnosticsPanel />
      <div className="settings-row settings-row-build">
        <label>Build</label>
        <div className="settings-about-grid">
          <span className="settings-about-key">Version</span>
          <span className="settings-about-value">Forge v{__APP_VERSION__}</span>
          <span className="settings-about-key">Config</span>
          <span className="settings-about-value"><code>~/.forge/config.json</code></span>
        </div>
      </div>
    </>
  );
}

const SECTIONS = {
  general: GeneralSection,
  appearance: AppearanceSection,
  heat: HeatSection,
  support: SupportSection,
};

function DiagnosticsPanel() {
  const diagnosticsEntries = useForgeStore((s) => s.diagnosticsEntries);
  const diagnosticsLastExportPath = useForgeStore((s) => s.diagnosticsLastExportPath);
  const buildDiagnosticsReport = useForgeStore((s) => s.buildDiagnosticsReport);
  const markDiagnosticsExported = useForgeStore((s) => s.markDiagnosticsExported);
  const [isExporting, setIsExporting] = useState(false);
  const [exportError, setExportError] = useState("");
  const [exportResult, setExportResult] = useState(null);
  const [copied, setCopied] = useState(false);
  const exportedDirectory =
    exportResult?.directory ||
    (typeof diagnosticsLastExportPath === "string"
      ? diagnosticsLastExportPath.replace(/[\\/][^\\/]+$/, "")
      : "");

  const handleExport = async () => {
    if (isExporting) return;
    setIsExporting(true);
    setExportError("");

    try {
      const report = buildDiagnosticsReport({
        platform: navigator.platform || "unknown",
        userAgent: navigator.userAgent || "unknown",
        exportedFrom: "settings",
      });
      const result = await invoke("export_diagnostics_report", {
        reportJson: JSON.stringify(report),
      });
      markDiagnosticsExported(result.path);
      setExportResult(result);
    } catch (error) {
      setExportError(String(error));
    } finally {
      setIsExporting(false);
    }
  };

  const handleCopyPath = async () => {
    const pathToCopy = exportResult?.path || diagnosticsLastExportPath;
    if (!pathToCopy) return;
    try {
      await invoke("write_clipboard_text", { text: pathToCopy });
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch (error) {
      setExportError(String(error));
    }
  };

  const handleOpenFolder = async () => {
    const directory = exportedDirectory;
    if (!directory) return;
    try {
      await invoke("open_in_file_manager", { path: directory });
    } catch (error) {
      setExportError(String(error));
    }
  };

  return (
    <div className="settings-support-panel">
      <div className="settings-support-header">
        <div>
          <label>Diagnostics</label>
          <span className="settings-hint">
            Exports recent status transitions and tab snapshots for debugging. No terminal transcript or file contents are included.
          </span>
        </div>
        <span className="settings-support-meta">{diagnosticsEntries.length} events buffered</span>
      </div>
      <div className="settings-support-actions">
        <button
          type="button"
          className="settings-path-save"
          onClick={handleExport}
          disabled={isExporting}
        >
          {isExporting ? "Exporting..." : "Export Diagnostics"}
        </button>
        <button
          type="button"
          className="settings-path-save"
          onClick={handleOpenFolder}
          disabled={!exportedDirectory}
        >
          Open Folder
        </button>
      </div>
      {exportError ? <span className="settings-hint settings-support-error">{exportError}</span> : null}
      {exportResult?.path || diagnosticsLastExportPath ? (
        <span className="settings-hint settings-support-path">
          Saved to {exportResult?.path || diagnosticsLastExportPath}
          <button type="button" className="settings-support-copy" onClick={handleCopyPath}>
            {copied ? "Copied!" : "Copy Path"}
          </button>
        </span>
      ) : null}
    </div>
  );
}

export default function Settings({ onClose, exiting, onExited }) {
  useEscapeKey(onClose);
  const [activeCategory, setActiveCategory] = useState("general");
  const [isReady, setIsReady] = useState(false);
  const ActiveSection = SECTIONS[activeCategory];
  const activeMeta = CATEGORIES.find((cat) => cat.id === activeCategory);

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
      <div className="settings-panel surface-panel" onClick={(e) => e.stopPropagation()}>
        <div className="settings-header">
          <span>Settings</span>
          <button className="settings-close" onClick={onClose} aria-label="Close settings">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="settings-body">
          <nav className="settings-nav">
            {CATEGORIES.map((cat) => (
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
            <div className="settings-content-intro">
              <h2 className="settings-content-title">{activeMeta?.label}</h2>
              <p className="settings-content-blurb">{activeMeta?.blurb}</p>
            </div>
            <ActiveSection onClose={onClose} />
          </div>
        </div>
      </div>
    </div>
  );
}
