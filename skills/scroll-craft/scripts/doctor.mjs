#!/usr/bin/env node
// Preflight for a scroll-craft build. Exits 1 if anything required is missing.
//
//   node doctor.mjs
//
// Required: Node 18+, an ffmpeg that has the scale filter (and ffprobe), Google Chrome or a
// CHROME_PATH, and playwright-core resolvable from the current folder for the harness.
import { execFileSync } from "node:child_process";
import { createRequire } from "node:module";
import fs from "node:fs";
import path from "node:path";
import { resolveWorkspace } from "./workspace.mjs";

const rows = [];
const check = (name, ok, detail, required = true) => rows.push({ name, ok, detail, required });
const run = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] }); } catch { return null; } };

const major = Number(process.versions.node.split(".")[0]);
check("node 18+", major >= 18, `v${process.versions.node}`);

const ffCandidates = [process.env.SCROLLCRAFT_FFMPEG, "ffmpeg", "/opt/homebrew/bin/ffmpeg", "/usr/local/bin/ffmpeg", "/usr/bin/ffmpeg"].filter(Boolean);
let ff = null;
for (const c of ffCandidates) {
  const filters = run(c, ["-hide_banner", "-filters"]);
  if (filters && / scale /.test(filters)) { ff = c; break; }
}
check("ffmpeg with scale filter", !!ff, ff || "not found, or only a cut-down build (set SCROLLCRAFT_FFMPEG)");
check("ffprobe", !!run("ffprobe", ["-version"]), run("ffprobe", ["-version"]) ? "found" : "not on PATH");

function findChrome() {
  const list = [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/opt/google/chrome/chrome",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ].filter(Boolean);
  return list.find((p) => fs.existsSync(p)) || null;
}
const chrome = findChrome();
check("Google Chrome (has the h264 decoder)", !!chrome, chrome || "not found, set CHROME_PATH");

let pw = null;
try { pw = createRequire(path.join(process.cwd(), "noop.js")).resolve("playwright-core"); } catch { /* reported below */ }
check("playwright-core (for shoot.mjs)", !!pw, pw ? path.dirname(pw) : "run: npm i playwright-core  (in the build folder)");

const ws = resolveWorkspace();
const reg = path.join(ws.workspace, "FINGERPRINTS.md");
check("workspace", true, `${ws.workspace} (${ws.source})`, false);
check("fingerprint registry", fs.existsSync(reg), fs.existsSync(reg) ? reg : "missing: node workspace.mjs --ensure", false);

let failed = 0;
for (const r of rows) {
  const mark = r.ok ? "ok  " : r.required ? "FAIL" : "warn";
  if (!r.ok && r.required) failed++;
  console.log(`${mark}  ${r.name.padEnd(38)} ${r.detail}`);
}
console.log(failed ? `\n${failed} required item(s) missing.` : "\nready.");
process.exit(failed ? 1 : 0);
