import ReactDOM from "react-dom/client";
import { getThemeTokens } from "../utils/themes";
import LandingV7 from "./LandingV7";
import "../styles/global.css";
import "./landing-v7.css";

const initialTokens = getThemeTokens("forge", 1);
for (const [name, value] of Object.entries(initialTokens)) {
  document.documentElement.style.setProperty(name, value);
}

ReactDOM.createRoot(document.getElementById("landing-v7-root")).render(<LandingV7 />);
