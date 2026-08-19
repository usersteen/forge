import { useMemo } from "react";
import useForgeStore from "../store/useForgeStore";
import ForgeWordmark from "./ForgeWordmark";
import ParticleLayer from "./ParticleLayer";
import { getThemeHeatColor, getThemeTokens } from "../utils/themes";

/**
 * Heat-glow brand band: wordmark + particles at a fixed heat stage.
 * Shared by the Welcome modal and the Guide's About page.
 */
export default function BrandHeader({ heat = 3, version = null, right = null, className = "" }) {
  const theme = useForgeStore((state) => state.theme);

  const { logoFill, headerVars } = useMemo(() => {
    const tokens = getThemeTokens(theme, heat);
    return {
      logoFill: getThemeHeatColor(theme, heat),
      headerVars: {
        "--heat-current": tokens["--heat-current"],
        "--heat-current-rgb": tokens["--heat-current-rgb"],
        "--heat-3-rgb": tokens["--heat-3-rgb"],
        "--heat-4-rgb": tokens["--heat-4-rgb"],
        "--heat-5-rgb": tokens["--heat-5-rgb"],
        "--header-glow-opacity": tokens["--header-glow-opacity"],
        "--header-glow-shadow": tokens["--header-glow-shadow"],
        "--header-glow-border": tokens["--header-glow-border"],
        "--header-bloom": tokens["--header-bloom"],
        "--header-bloom-opacity": tokens["--header-bloom-opacity"],
        "--header-bloom-blur": tokens["--header-bloom-blur"],
        "--logo-glow-filter": tokens["--logo-glow-filter"],
      },
    };
  }, [theme, heat]);

  return (
    <div className={`welcome-header${className ? ` ${className}` : ""}`} style={headerVars}>
      <ParticleLayer location="header" heatOverride={heat} />
      <div className="welcome-wordmark">
        <ForgeWordmark fill={logoFill} />
        {version ? <span className="welcome-version">v{version}</span> : null}
      </div>
      {right}
    </div>
  );
}
