import test from "node:test";
import assert from "node:assert/strict";
import { createServerOutputDetector, applyServerDetection, resetServerTab, manuallySetTabType } from "./serverDetection.js";
import { getTabStatusSummary } from "./tabStatusSummary.js";

const shell = (extra = {}) => ({
  type: "ai", provider: "unknown", name: "Terminal 2", status: "idle",
  manuallyRenamed: false, suggestedServerName: "", typeManuallySet: false,
  autoServerPrevious: null, ...extra,
});
const studio = "Umbras Studio: http://127.0.0.1:5173\r\n";

test("Studio, Vite, Next and listening announcements identify local addresses", () => {
  for (const [text, expected] of [
    [studio, "localhost:5173"],
    ["Local Studio: http://127.0.0.1:5173\n", "localhost:5173"],
    ["  VITE v6.4.1 ready in 234 ms\r\n  ➜  Local:   http://localhost:5174/\r\n", "localhost:5174"],
    ["▲ Next.js 15\n- Local: http://localhost:3000\n✓ Ready in 1.2s\n", "localhost:3000"],
    ["ready - started server on 0.0.0.0:3001, url: http://localhost:3001\n", "localhost:3001"],
    ["Server listening on http://[::1]:8080/\n", "localhost:8080"],
    ["Listening on ::1:8080\n", "localhost:8080"],
    ["Listening on 192.168.1.2:8080\n", "192.168.1.2:8080"],
  ]) assert.equal(createServerOutputDetector().push(text), expected, text);
});

test("every possible event split, including ANSI and OSC fragments, preserves the announcement", () => {
  const text = "\x1b]0;terminal title\x07\x1b[32m  ➜  Local:\x1b[0m \x1b]8;;http://localhost:5173\x1b\\http://localhost:5173/\x1b]8;;\x1b\\\r\n";
  for (let split = 0; split <= text.length; split++) {
    const detector = createServerOutputDetector();
    const names = [detector.push(text.slice(0, split)), detector.push(text.slice(split))].filter(Boolean);
    assert.deepEqual(names, ["localhost:5173"], `split ${split}`);
  }
  const detector = createServerOutputDetector();
  assert.deepEqual([...text].map((char) => detector.push(char)).filter(Boolean), ["localhost:5173"]);
});

test("partial ports wait for a complete line and later startup lines update the port", () => {
  const detector = createServerOutputDetector();
  assert.equal(detector.push("Local: http://localhost:51"), "");
  assert.equal(detector.push("73"), "");
  assert.equal(detector.push("/\n"), "localhost:5173");
  assert.equal(detector.push("Local: http://localhost:5174/\n"), "localhost:5174");
  assert.equal(detector.push("Local: http://localhost:5175/\nLocal: http://localhost:5176/\n"), "localhost:5176");
});

test("Windows ConPTY cursor positioning separates npm output from Studio startup", () => {
  const chunks = [
    "\x1b[?25l\r\n> umbras-studio@1.0.0 studio\r\n> tsx scripts/studio.ts\x1b[6;1H\x1b[?25h",
    "\x1b[K", "\x1b]0;C:\\WINDOWS\\system32\\cmd.exe \x07",
    "Local Studio: http://127.0.0.1:43187\r\n",
  ];
  const detector = createServerOutputDetector();
  assert.deepEqual(chunks.map(chunk => detector.push(chunk)).filter(Boolean), ["localhost:43187"]);
  const cursorTerminated = createServerOutputDetector();
  assert.equal(cursorTerminated.push("Local: http://localhost:5173\x1b[8;"), "");
  assert.equal(cursorTerminated.push("1H"), "localhost:5173");
});

test("URLs, echoed commands, failures and ordinary npm output do not qualify", () => {
  for (const text of [
    "http://localhost:5173", "See http://localhost:5173 for instructions",
    "PS C:\\main> echo 'Umbras Studio: http://127.0.0.1:5173'",
    '> echo "Local: http://localhost:5173"',
    "Error: cannot connect to http://localhost:5173",
    "Server failed to listen on http://localhost:5173",
    "Server: http://localhost:5173 error EADDRINUSE",
    "Local: http://localhost:5173 is not listening",
    "> umbras-studio@1.0.0 studio", "> tsx scripts/studio.ts",
    "added 10 packages", "12 packages are looking for funding",
    "Ready in 5173ms", "Port 5173 is in use, trying another one...",
    "Local: http://localhost:99999", "Local: http://localhost:0",
  ]) assert.equal(createServerOutputDetector().push(`${text}\n`), "", text);
  for (const command of ['echo "Local: http://localhost:5173"', "Write-Output 'Server: localhost:5173'", "cat server.log"]) {
    const detector = createServerOutputDetector();
    detector.submit(command);
    assert.equal(detector.push(studio), "");
  }
});

test("agent output is ignored, including a startup example split across a provider change", () => {
  for (const provider of ["claude", "codex"]) {
    const detector = createServerOutputDetector();
    assert.equal(detector.push(studio, { provider }), "");
    detector.push("Umbras Studio: http://127.");
    assert.equal(detector.push("0.0.1:5173\n", { provider }), "");
    assert.equal(detector.push("0.0.1:5173\n"), "");
    assert.equal(applyServerDetection(shell({ provider }), "localhost:5173").type, "ai");
  }
});

test("interrupt discards pending and stale output until a new submission", () => {
  const detector = createServerOutputDetector();
  detector.push("Umbras Studio: http://127.");
  detector.reset();
  assert.equal(detector.push("0.0.1:5173\n" + studio), "");
  detector.submit("npm run studio");
  assert.equal(detector.push("0.0.1:5173\nordinary output\n"), "");
  assert.equal(detector.push(studio), "localhost:5173");
  detector.reset();
  detector.submit(""); // Enter on a shell-history command has no typed buffer.
  assert.equal(detector.push(studio), "localhost:5173");
});

test("oversized lines cannot turn their truncated tail into startup output", () => {
  const detector = createServerOutputDetector();
  assert.equal(detector.push("x".repeat(100000) + studio), "");
  assert.equal(detector.push(studio), "localhost:5173");
});

test("promotion, port updates, restoration and repeated launches preserve the original default", () => {
  const original = shell();
  let tab = applyServerDetection(original, "localhost:5173");
  assert.equal(tab.type, "server");
  assert.equal(tab.name, "localhost:5173");
  assert.deepEqual(tab.autoServerPrevious, { type: "ai", name: "Terminal 2" });
  assert.equal(getTabStatusSummary([{ ...tab, status: "working" }], 1000, 100).status, "idle");
  tab = applyServerDetection(tab, "localhost:5174");
  assert.equal(tab.name, "localhost:5174");
  assert.deepEqual(resetServerTab(tab), original);
  tab = applyServerDetection(resetServerTab(tab), "localhost:5175");
  assert.equal(tab.name, "localhost:5175");
  assert.deepEqual(resetServerTab(tab), original);
});

test("custom names survive promotion, port updates, interrupt and disconnect", () => {
  const original = shell({ name: "My Studio", manuallyRenamed: true });
  let tab = applyServerDetection(original, "localhost:5173");
  tab = applyServerDetection(tab, "localhost:5174");
  assert.equal(tab.name, "My Studio");
  assert.equal(tab.suggestedServerName, "localhost:5174");
  assert.deepEqual(resetServerTab(tab), original);
  const renamedWhileRunning = { ...applyServerDetection(shell(), "localhost:5173"), name: "New name", manuallyRenamed: true };
  assert.equal(resetServerTab(renamedWhileRunning).name, "New name");
});

test("explicit type choices take precedence for the tab lifetime", () => {
  let tab = manuallySetTabType(applyServerDetection(shell(), "localhost:5173"), "ai");
  assert.equal(tab.name, "Terminal 2");
  assert.equal(tab.suggestedServerName, "");
  assert.equal(tab.autoServerPrevious, null);
  assert.equal(applyServerDetection(tab, "localhost:5174").type, "ai");
  tab = resetServerTab(tab);
  assert.equal(applyServerDetection(tab, "localhost:5175").type, "ai");
  assert.equal(applyServerDetection(manuallySetTabType(shell(), "ai"), "localhost:5173").type, "ai");
  assert.equal(applyServerDetection(shell({ type: "preview" }), "localhost:5173").type, "preview");
});

test("manually selected Server retains its type when interrupted", () => {
  for (const initial of [shell(), applyServerDetection(shell(), "localhost:5173")]) {
    let tab = manuallySetTabType(initial, "server");
    tab = applyServerDetection(tab, "localhost:5174");
    assert.equal(tab.name, "localhost:5174");
    tab = resetServerTab(tab);
    assert.equal(tab.type, "server");
    assert.equal(tab.autoServerPrevious, null);
    assert.equal(tab.suggestedServerName, "");
    assert.equal(tab.name, "Server");
  }
});
