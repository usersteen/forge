import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import ForgeWordmark from "../components/ForgeWordmark";
import { getThemeHeatColors, getThemeOptions, getThemeTokens } from "../utils/themes";

const GITHUB_URL = "https://github.com/usersteen/forge";
const RELEASE_URL = `${GITHUB_URL}/releases/latest`;

const STORY = [
  {
    key: "contain",
    number: "01",
    label: "Contain the parallel work",
    title: "Give the chaos a shape.",
    body: "Projects hold the work. Tabs hold each agent. Status stays at the edges, so you can find the one that needs you and let everything else recede.",
    note: "Projects / tabs / status",
    image: "/landing-v7/command-surface.png",
    alt: "Forge organizing multiple AI coding terminals into project and tab groups.",
  },
  {
    key: "attach",
    number: "02",
    label: "Keep context attached",
    title: "Stay inside the work.",
    body: "Browse the repo, read a file, edit the markdown, run the server, and inspect the result without rebuilding the same context across windows.",
    note: "Repo / files / markdown / preview",
    image: "/landing-v7/repo-explorer.png",
    alt: "Forge with its repository explorer, terminal, and markdown document open together.",
  },
  {
    key: "return",
    number: "03",
    label: "Return the work directly",
    title: "Point at it. Send it back.",
    body: "Comment on an element in Design, hand that exact note to Claude Code or Codex, and keep the response in the project where it belongs.",
    note: "Design / comment / agent",
    image: "/landing-v7/design-handoff.png",
    alt: "Forge Design mode sending an element-level comment to Codex.",
  },
];

function Wordmark({ className = "" }) {
  return (
    <span className={`v7-wordmark ${className}`.trim()} aria-label="Forge">
      <ForgeWordmark fill="var(--heat-current)" />
    </span>
  );
}

function ArrowIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8h9" />
      <path d="m9 4 4 4-4 4" />
    </svg>
  );
}

function ExternalIcon() {
  return (
    <svg viewBox="0 0 16 16" aria-hidden="true">
      <path d="M6 3h7v7" />
      <path d="m13 3-8 8" />
      <path d="M11 9v4H3V5h4" />
    </svg>
  );
}

function ActionLink({ href, children, primary = false, compact = false, external = false }) {
  return (
    <a
      className={`v7-action${primary ? " v7-action-primary" : ""}${compact ? " v7-action-compact" : ""}`}
      href={href}
    >
      <span>{children}</span>
      {external ? <ExternalIcon /> : <ArrowIcon />}
    </a>
  );
}

function useMediaQuery(queryText) {
  const [matches, setMatches] = useState(() => window.matchMedia(queryText).matches);

  useEffect(() => {
    const query = window.matchMedia(queryText);
    const handleChange = () => setMatches(query.matches);
    query.addEventListener("change", handleChange);
    return () => query.removeEventListener("change", handleChange);
  }, [queryText]);

  return matches;
}

function useReducedMotion() {
  return useMediaQuery("(prefers-reduced-motion: reduce)");
}

function StoryMedia({ item, active = true, reducedMotion, className = "" }) {
  const useMotion = item.motion && !reducedMotion;

  return (
    <div
      className={`v7-story-media${active ? " is-active" : ""}${className ? ` ${className}` : ""}`}
      role="img"
      aria-label={item.alt}
      aria-hidden={!active}
    >
      {useMotion ? (
        <video autoPlay loop muted playsInline preload="metadata" poster={item.image} aria-hidden="true">
          <source src={item.motion} type="video/webm" />
        </video>
      ) : (
        <img src={item.image} alt="" loading={item.key === "contain" ? "eager" : "lazy"} decoding="async" />
      )}
    </div>
  );
}

function StoryFrame({ activeStory, reducedMotion }) {
  return (
    <div className="v7-story-stage" aria-live="polite">
      <div className="v7-story-screen">
        {STORY.map((item, index) => (
          <StoryMedia
            key={item.key}
            item={item}
            active={activeStory === index}
            reducedMotion={reducedMotion}
          />
        ))}
      </div>
      <div className="v7-story-stage-caption">
        <span>{STORY[activeStory].note}</span>
        <span>{String(activeStory + 1).padStart(2, "0")} / 03</span>
      </div>
    </div>
  );
}

function ThemePicker({ themes, selectedTheme, onThemeChange }) {
  return (
    <div className="v7-theme-picker" role="radiogroup" aria-label="Preview a Forge theme">
      {themes.map((theme) => {
        const colors = getThemeHeatColors(theme.value);
        const selected = theme.value === selectedTheme;
        return (
          <button
            key={theme.value}
            type="button"
            role="radio"
            aria-checked={selected}
            className={selected ? "is-selected" : ""}
            onClick={() => onThemeChange(theme.value)}
          >
            <span className="v7-theme-pip" style={{ background: colors[5] }} aria-hidden="true" />
            <span>{theme.label}</span>
          </button>
        );
      })}
    </div>
  );
}

function useLandingStory(storyRef, heatRef) {
  const [activeStory, setActiveStory] = useState(0);
  const [heatStage, setHeatStage] = useState(1);

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const story = storyRef.current;
      const heat = heatRef.current;
      if (!story || !heat) return;

      const viewportHeight = window.innerHeight;
      const focusLine = viewportHeight * 0.48;
      const chapters = Array.from(story.querySelectorAll("[data-story-step]"));
      let nextActive = 0;
      let nearest = Number.POSITIVE_INFINITY;

      chapters.forEach((chapter, index) => {
        const rect = chapter.getBoundingClientRect();
        const distance = Math.abs(rect.top + rect.height * 0.5 - focusLine);
        if (distance < nearest) {
          nearest = distance;
          nextActive = index;
        }
      });

      setActiveStory((current) => (current === nextActive ? current : nextActive));

      const storyRect = story.getBoundingClientRect();
      const heatRect = heat.getBoundingClientRect();
      let nextHeat = 1;

      if (heatRect.top <= viewportHeight * 0.72) {
        nextHeat = 5;
      } else if (storyRect.top <= viewportHeight * 0.72) {
        const distance = viewportHeight * 0.72 - storyRect.top;
        const travel = Math.max(1, storyRect.height - viewportHeight * 0.45);
        const progress = Math.min(1, Math.max(0, distance / travel));
        nextHeat = Math.min(4, 1 + Math.floor(progress * 4));
      }

      setHeatStage((current) => (current === nextHeat ? current : nextHeat));
    };

    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [heatRef, storyRef]);

  return { activeStory, heatStage };
}

function useInitialHashTarget() {
  useEffect(() => {
    const targetId = window.location.hash.slice(1);
    if (!targetId) return;
    const timer = window.setTimeout(() => {
      document.getElementById(targetId)?.scrollIntoView({ block: "start" });
    }, 120);
    return () => window.clearTimeout(timer);
  }, []);
}

export default function LandingV7() {
  const storyRef = useRef(null);
  const heatRef = useRef(null);
  const [theme, setTheme] = useState("forge");
  const reducedMotion = useReducedMotion();
  const compactStory = useMediaQuery("(max-width: 760px)");
  const staticStoryMedia = reducedMotion || compactStory;
  const themes = useMemo(() => getThemeOptions(), []);
  const { activeStory, heatStage } = useLandingStory(storyRef, heatRef);

  useInitialHashTarget();

  useLayoutEffect(() => {
    const root = document.documentElement;
    const tokens = getThemeTokens(theme, heatStage);
    for (const [name, value] of Object.entries(tokens)) root.style.setProperty(name, value);
    root.dataset.theme = theme;
    root.dataset.heat = String(heatStage);
    root.dataset.fx = "on";
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", tokens["--bg-deep"]);
  }, [heatStage, theme]);

  return (
    <div className="v7-page">
      <a className="v7-skip-link" href="#main-content">Skip to main content</a>
      <div className="v7-heat-edge" aria-hidden="true" />
      <div className="v7-atmosphere" aria-hidden="true"><span /><span /></div>

      <header className="v7-nav">
        <a className="v7-nav-brand" href="#top" aria-label="Forge home"><Wordmark /></a>
        <nav aria-label="Primary navigation">
          <a href="#work">The work</a>
          <a href="#heat">Heat</a>
        </nav>
        <div className="v7-nav-actions">
          <a className="v7-github-link" href={GITHUB_URL}>GitHub</a>
          <ActionLink href={RELEASE_URL} primary compact>Download Forge</ActionLink>
        </div>
      </header>

      <main id="main-content">
        <section className="v7-hero" id="top">
          <div className="v7-hero-copy">
            <span className="v7-kicker">A command workstation for parallel AI coding</span>
            <h1>Run every agent.<br /><span>Stay with the work.</span></h1>
            <p>
              Forge brings parallel coding into one focused desktop, so more work can move without more of your
              attention being scattered across windows.
            </p>
            <div className="v7-actions">
              <ActionLink href={RELEASE_URL} primary>Download Forge</ActionLink>
              <ActionLink href={GITHUB_URL} external>View on GitHub</ActionLink>
            </div>
            <div className="v7-release"><span>v{__APP_VERSION__}</span><span>Preview</span><span>Windows + macOS</span></div>
          </div>
        </section>

        <section className="v7-story" id="work" ref={storyRef}>
          <div className="v7-story-grid">
            <div className="v7-story-copy">
              {STORY.map((item, index) => (
                <article
                  key={item.key}
                  id={`story-${item.key}`}
                  className={activeStory === index ? "is-active" : ""}
                  data-story-step={item.key}
                >
                  <div className="v7-story-index"><span>{item.number}</span><span>{item.label}</span></div>
                  <h2>{item.title}</h2>
                  <p>{item.body}</p>
                  <StoryMedia
                    item={item}
                    active
                    reducedMotion={staticStoryMedia}
                    className="v7-story-mobile-media"
                  />
                </article>
              ))}
            </div>
            <div className="v7-story-desktop-media">
              <StoryFrame activeStory={activeStory} reducedMotion={staticStoryMedia} />
            </div>
          </div>
        </section>

        <section className="v7-heat" id="heat" ref={heatRef}>
          <div className="v7-heat-copy">
            <span className="v7-kicker">Heat and themes</span>
            <h2>The tools get out of the way.<br /><span>Then Forge comes alive.</span></h2>
            <p>
              Heat is not another system to manage. As the session builds, Forge answers with color, glow, and
              motion—an atmosphere for the focus you are already creating.
            </p>
          </div>
          <div className="v7-heat-mark" aria-hidden="true"><Wordmark /></div>
          <ThemePicker themes={themes} selectedTheme={theme} onThemeChange={setTheme} />
        </section>

        <section className="v7-final" id="download">
          <Wordmark className="v7-final-wordmark" />
          <h2>Your computer is a forge.</h2>
          <p>Early preview. Free and open source. Built on Tauri.</p>
          <div className="v7-actions">
            <ActionLink href={RELEASE_URL} primary>Download Forge</ActionLink>
            <ActionLink href={GITHUB_URL} external>View on GitHub</ActionLink>
          </div>
        </section>
      </main>

      <footer className="v7-footer">
        <Wordmark />
        <span>Focused parallel AI coding.</span>
        <nav aria-label="Footer navigation"><a href={GITHUB_URL}>GitHub</a><a href={RELEASE_URL}>Releases</a></nav>
      </footer>
    </div>
  );
}
