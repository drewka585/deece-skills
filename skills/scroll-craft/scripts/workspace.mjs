#!/usr/bin/env node
// Print the scroll-craft workspace: where builds and the fingerprint registry live.
//
//   node workspace.mjs            print the resolved path
//   node workspace.mjs --ensure   also create it and seed FINGERPRINTS.md if missing
//   node workspace.mjs --json     {workspace, registry, source}
//
// First match wins:
//   1. SCROLLCRAFT_HOME
//   2. the closest .scrollcraft.json above the current folder: {"workspace": "relative/or/absolute"}
//   3. <git root>/scrollcraft, or ./scrollcraft outside a repo
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));

export function resolveWorkspace(start = process.cwd()) {
  if (process.env.SCROLLCRAFT_HOME) return { workspace: path.resolve(process.env.SCROLLCRAFT_HOME), source: "SCROLLCRAFT_HOME" };
  let dir = path.resolve(start), gitRoot = null;
  for (;;) {
    const pin = path.join(dir, ".scrollcraft.json");
    if (fs.existsSync(pin)) {
      const cfg = JSON.parse(fs.readFileSync(pin, "utf8"));
      if (cfg.workspace) return { workspace: path.resolve(dir, cfg.workspace), source: pin };
    }
    if (!gitRoot && fs.existsSync(path.join(dir, ".git"))) gitRoot = dir;
    const up = path.dirname(dir);
    if (up === dir) break;
    dir = up;
  }
  return { workspace: path.join(gitRoot || path.resolve(start), "scrollcraft"), source: gitRoot ? "git root" : "current folder" };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { workspace, source } = resolveWorkspace();
  const registry = path.join(workspace, "FINGERPRINTS.md");
  if (process.argv.includes("--ensure")) {
    fs.mkdirSync(path.join(workspace, "builds"), { recursive: true });
    if (!fs.existsSync(registry)) fs.copyFileSync(path.join(HERE, "..", "templates", "FINGERPRINTS.md"), registry);
  }
  if (process.argv.includes("--json")) console.log(JSON.stringify({ workspace, registry, source }));
  else console.log(`${workspace}\n  registry ${registry}${fs.existsSync(registry) ? "" : " (missing, run with --ensure)"}\n  from ${source}`);
}
