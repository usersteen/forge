import { useEffect, useMemo, useState } from "react";
import useForgeStore from "../store/useForgeStore";
import useEscapeKey from "../hooks/useEscapeKey";
import BrandHeader from "./BrandHeader";
import { getThemeTokens } from "../utils/themes";

const WELCOME_HEAT = 3;
const IS_MACOS = navigator.platform.startsWith("Mac");

export default function WelcomeModal({ onClose, onExited, exiting = false }) {
  useEscapeKey(onClose);
  const showWelcomeOnLaunch = useForgeStore((state) => state.showWelcomeOnLaunch);
  const setShowWelcomeOnLaunch = useForgeStore((state) => state.setShowWelcomeOnLaunch);
  const reposRootPath = useForgeStore((state) => state.reposRootPath);
  const setReposRootPath = useForgeStore((state) => state.setReposRootPath);
  const theme = useForgeStore((state) => state.theme);
  const [hideOnLaunch, setHideOnLaunch] = useState(!showWelcomeOnLaunch);
  const [localPath, setLocalPath] = useState(reposRootPath || "");
  const [editing, setEditing] = useState(!reposRootPath);
  const [isReady, setIsReady] = useState(false);

  const isDirty = localPath.trim() !== (reposRootPath || "");

  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  const modalVars = useMemo(() => {
    const tokens = getThemeTokens(theme, WELCOME_HEAT);
    return { "--welcome-border": tokens["--heat-current"] };
  }, [theme]);

  const commitPath = () => {
    const trimmed = localPath.trim();
    if (trimmed) {
      setReposRootPath(trimmed);
      setEditing(false);
    }
  };

  const handleHideChange = (event) => {
    const nextHideOnLaunch = event.target.checked;
    setHideOnLaunch(nextHideOnLaunch);
    setShowWelcomeOnLaunch(!nextHideOnLaunch);
  };

  const handleClose = () => {
    if (localPath.trim()) {
      setReposRootPath(localPath.trim());
    }
    onClose();
  };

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
      onClick={handleClose}
      onTransitionEnd={
        exiting
          ? (event) => {
              if (event.target === event.currentTarget) onExited?.();
            }
          : undefined
      }
    >
      <div
        className="welcome-modal surface-panel"
        style={modalVars}
        onClick={(event) => event.stopPropagation()}
      >
        <BrandHeader
          heat={WELCOME_HEAT}
          version={__APP_VERSION__}
          right={
            <button type="button" className="settings-close" onClick={handleClose}>
              ✕
            </button>
          }
        />

        <div className="welcome-body">
          <p className="welcome-tagline">
            A desktop workstation for parallel AI coding.
          </p>
          <p className="welcome-copy">
            Projects hold tabs. Each tab is a terminal — Claude Code, Codex, a dev server, or a shell.
            Forge shows which tab is waiting on you.
          </p>

          <div className="welcome-repos-row">
            <label className="welcome-repos-label">Repos Folder</label>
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
                <span className="welcome-repos-hint">
                  Parent folder where your repos live. Makes it quick to pick a repo when starting a new project.
                </span>
              </>
            ) : (
              <div className="welcome-repo-display">
                <span className="welcome-repo-path">{reposRootPath}</span>
                <button type="button" className="welcome-repo-change" onClick={() => setEditing(true)}>
                  Change
                </button>
              </div>
            )}
          </div>

          <div className="welcome-actions">
            <button type="button" className="welcome-action welcome-action-primary" onClick={handleClose}>
              Start Using Forge
            </button>
          </div>

          <label className="welcome-checkbox">
            <input type="checkbox" checked={hideOnLaunch} onChange={handleHideChange} />
            <span>Do not show this message again</span>
          </label>
        </div>
      </div>
    </div>
  );
}
