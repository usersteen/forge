// Sandbox entry that mounts the REAL sidebar header (ForgeWordmark +
// ParticleCanvas) at forge max heat (stage 5), squared to 1080×1080 and
// trimmed to just the F. This is what gets headless-screenshotted to
// produce src/assets/logo-mark.png.

import { useEffect } from "react";
import ReactDOM from "react-dom/client";
import ForgeWordmark from "./components/ForgeWordmark";
import ParticleCanvas from "./components/ParticleCanvas";
import useForgeStore from "./store/useForgeStore";
import { getThemeTokens, getThemeHeatColor } from "./utils/themes";

const HEAT = 5;
const THEME = "forge";

function applyThemeTokens() {
  const tokens = getThemeTokens(THEME, HEAT);
  const root = document.documentElement;
  for (const [k, v] of Object.entries(tokens)) {
    root.style.setProperty(k, String(v));
  }
}

function LogoMarkSandbox() {
  // Force the store into forge / fx on / heat 5 so ParticleCanvas and the
  // .forge-heat-5 class behave exactly like they do in the live app.
  useEffect(() => {
    applyThemeTokens();
    useForgeStore.setState({
      theme: THEME,
      fxEnabled: true,
      demoHeatStage: HEAT,
      particleVersion: null, // null = v2 canvas (production default)
    });
    // wait long enough for the emitter to reach steady-state (lifetime ~3.6s)
    setTimeout(() => { document.title = "READY"; }, 4500);
  }, []);

  const logoFill = getThemeHeatColor(THEME, HEAT);

  return (
    <div className="logo-mark-frame">
      <div
        className={`sidebar-header forge-heat-${HEAT}`}
        style={{ position: "relative" }}
      >
        {/* The header/heatBlock configs spawn at y≈1.0 with velocity/drag that
            only carries particles ~184px upward — fine in a 44px strip, but
            invisible above the lower 17% of a 1080-tall canvas. The "sidebar"
            location override spawns across y∈[0.2,1.0], so embers populate
            the whole frame around the F. Density/size scaled to read at 1080. */}
        <ParticleCanvas
          location="sidebar"
          densityMultiplier={18}
          sizeMultiplier={12}
        />
        <div className={`sidebar-logo sidebar-logo-heat-${HEAT}`}>
          <ForgeWordmark fill={logoFill} />
        </div>
      </div>
    </div>
  );
}

ReactDOM.createRoot(document.getElementById("root")).render(<LogoMarkSandbox />);
