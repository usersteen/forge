// Only startup announcements qualify: an address by itself is not evidence of a server.
const ADDRESS = /(?:https?:\/\/)?(localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|::1|(?:\d{1,3}\.){3}\d{1,3}):(\d{1,5})(?=[/\s),;]|$)/gi;
const FAILURE = /\b(?:error|failed|failure|cannot|unable|refused|EADDRINUSE|not listening)\b/i;
const STARTUP = /^(?:local\s*:|(?:[\w.-]+\s+){0,5}(?:studio|server|app)\s*:|(?:(?:[\w.-]+\s+){0,5}(?:server|app)\s+)?(?:listening|ready|started|running|available|serving)\b)/i;
const MAX_LINE = 4096;

export function detectServerName(line) {
  const text = line.trim().replace(/^(?:➜|➔|→|✓|✔|[-*])\s*/, "");
  if (FAILURE.test(text) || !STARTUP.test(text)) return "";
  const candidates = [...text.matchAll(ADDRESS)].filter((match) =>
    Number(match[2]) > 0 && Number(match[2]) <= 65535
  ).map((match) => {
    const host = /^(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1\]|::1)$/i.test(match[1])
      ? "localhost" : match[1];
    return { host, name: `${host}:${match[2]}` };
  });
  return (candidates.find(({ host }) => host === "localhost") || candidates[0])?.name || "";
}

// A streaming line reader keeps ANSI/OSC fragments out of the text even when an
// escape sequence crosses PTY events. Never consult xterm's historical buffer.
export function createServerOutputDetector() {
  let enabled = true;
  let line = "";
  let overflow = false;
  let escape = "";
  const clear = () => { line = ""; overflow = false; escape = ""; };
  return {
    reset() { enabled = false; clear(); },
    submit(command = "") {
      clear();
      // A printed example can be indistinguishable from a startup announcement.
      enabled = !/(?:^|[;&|]\s*)(?:echo|printf|write-output|write-host|cat|type|get-content)\b/i.test(command.trim());
    },
    push(data, { provider = "unknown", allowed = true } = {}) {
      if (!enabled || !allowed || provider !== "unknown") { clear(); return ""; }
      let detected = "";
      const finishLine = () => {
        if (!overflow) detected = detectServerName(line) || detected;
        line = "";
        overflow = false;
      };
      for (const char of data) {
        if (escape === "osc" || escape === "osc-end") {
          if (char === "\x07" || (escape === "osc-end" && char === "\\")) escape = "";
          else escape = char === "\x1b" ? "osc-end" : "osc";
          continue;
        }
        if (escape === "csi") {
          if (char >= "@" && char <= "~") {
            // ConPTY can move to the next row instead of emitting a newline.
            if (/[ABEFHfd]/.test(char)) finishLine();
            if (/[JK]/.test(char)) { line = ""; overflow = false; }
            escape = "";
          }
          continue;
        }
        if (escape === "esc") {
          escape = char === "[" ? "csi" : char === "]" ? "osc" : "";
          continue;
        }
        if (char === "\x1b") { escape = "esc"; continue; }
        if (char === "\r" || char === "\n") {
          finishLine();
        } else if (char === "\b") {
          line = line.slice(0, -1);
        } else if (char >= " " || char === "\t") {
          if (line.length < MAX_LINE) line += char;
          else overflow = true;
        }
      }
      return detected;
    },
  };
}

export function applyServerDetection(tab, name) {
  if (!name || tab.type === "preview" || tab.provider !== "unknown" ||
      (tab.typeManuallySet && tab.type !== "server")) return tab;
  return {
    ...tab,
    autoServerPrevious: tab.type === "server" ? tab.autoServerPrevious : { type: tab.type, name: tab.name },
    type: "server",
    suggestedServerName: name,
    name: tab.manuallyRenamed ? tab.name : name,
  };
}

export function resetServerTab(tab) {
  const previous = tab.autoServerPrevious;
  return {
    ...tab,
    type: previous?.type ?? tab.type,
    name: tab.manuallyRenamed ? tab.name : previous?.name ?? (tab.type === "server" ? "Server" : tab.name),
    suggestedServerName: "",
    autoServerPrevious: null,
  };
}

export function manuallySetTabType(tab, type) {
  const restored = tab.autoServerPrevious && type !== "server" ? resetServerTab(tab) : tab;
  return {
    ...restored,
    type,
    typeManuallySet: true,
    autoServerPrevious: null,
    suggestedServerName: type === "server" ? restored.suggestedServerName : "",
    name: type === "server" && !tab.manuallyRenamed ? restored.suggestedServerName || "Server" : restored.name,
  };
}
