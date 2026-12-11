#!/usr/bin/env node
// Walk a scroll page frame by frame and report what a person would see go wrong.
//
//   node shoot.mjs --url http://localhost:4500 --out lab/desktop
//   node shoot.mjs --url http://localhost:4500 --out lab/phone --width 390 --height 844
//   node shoot.mjs --url http://localhost:4500 --out lab/reduced --reduced-motion
//
// Options: --per-act N (alias --steps, default 6 samples per act), --gap 0.75 (viewport
// heights between samples outside acts), --max 160 (sample cap), --settle 1800 (ms to wait
// for clips and transitions per sample).
//
// Writes <out>/frames/NNN.png, <out>/sheet.png (more sheets if needed), report.json and
// report.md. Exits 1 when any check fails.
//
// Checks:
//   dead-scroll    the picture stops changing for 0.75 viewport heights or more of scrolling.
//                  Mark deliberate stillness with data-sc-silence on the act. A page-owned fixed
//                  layer the engine does not drive can publish data-sc-verify-state="<compact
//                  summary of what it paints>" so its changes count.
//   frozen-clip    a scrub clip is on screen while the page scrolls and its time does not move.
//   clip-missing   a scrub clip never loaded (skipped under reduced motion, where that is intended).
//   cue-never-full a cue or copy block never reaches full opacity at any sample.
//   contrast       text against the composited pixels behind it, measured with the text hidden
//                  so scrims, video frames and gradients all count. 4.5:1 body, 3:1 large text.
//   overflow-x     the page scrolls sideways.
//   console        errors in the console, uncaught exceptions, failed requests.
import fs from "node:fs";
import path from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const argv = process.argv.slice(2);
const opt = (n, d) => { const i = argv.indexOf(n); return i >= 0 && argv[i + 1] && !argv[i + 1].startsWith("--") ? argv[i + 1] : d; };
const flag = (n) => argv.includes(n);
const URL_ = opt("--url", "http://localhost:4500");
const OUT = path.resolve(opt("--out", "lab/shots"));
const W = Number(opt("--width", "1440"));
const H = Number(opt("--height", "900"));
const PER_ACT = Number(opt("--per-act", opt("--steps", "6")));
const GAP = Number(opt("--gap", "0.75"));
const MAX = Number(opt("--max", "160"));
const SETTLE = Number(opt("--settle", "1800"));
const REDUCED = flag("--reduced-motion");
const PHONE = W <= 600;

function loadPlaywright() {
  const here = path.dirname(fileURLToPath(import.meta.url));
  for (const base of [process.cwd(), here]) {
    try { return createRequire(path.join(base, "noop.js"))("playwright-core"); } catch { /* next */ }
  }
  console.error("playwright-core not found. In the build folder run: npm i playwright-core");
  process.exit(2);
}

function findChrome() {
  return [
    process.env.CHROME_PATH,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome", "/usr/bin/google-chrome-stable", "/opt/google/chrome/chrome",
    "C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe",
    "C:\\Program Files (x86)\\Google\\Chrome\\Application\\chrome.exe",
  ].filter(Boolean).find((p) => fs.existsSync(p)) || null;
}

// ---- in-page probes ---------------------------------------------------------------------
const PROBE = () => {
  const vh = innerHeight, vw = innerWidth;
  const eff = (el) => {
    let o = 1;
    for (let e = el; e && e.nodeType === 1; e = e.parentElement) {
      const cs = getComputedStyle(e);
      if (cs.display === "none" || cs.visibility === "hidden") return 0;
      o *= parseFloat(cs.opacity);
    }
    return o;
  };
  const label = (el) => {
    const t = (el.getAttribute("aria-label") || el.textContent || "").replace(/\s+/g, " ").trim().slice(0, 48);
    const cls = typeof el.className === "string" && el.className ? "." + el.className.trim().split(/\s+/)[0] : "";
    return `${el.tagName.toLowerCase()}${el.id ? "#" + el.id : ""}${cls} "${t}"`;
  };
  // cues: kinetic cues carry their real opacity on the split units, so read the weakest unit
  const cues = [...document.querySelectorAll("[data-sc-cue], [data-sc-copy]")].map((el) => {
    const r = el.getBoundingClientRect();
    const units = el.querySelectorAll(".sc-split__i");
    let o = eff(el);
    if (units.length) o *= Math.min(...[...units].map((u) => parseFloat(getComputedStyle(u).opacity)));
    return { key: label(el), o, onscreen: r.bottom > 0 && r.top < vh && r.width > 0 };
  });
  // text lines on screen and fully visible
  const lines = [];
  const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let n = walker.nextNode(); n && lines.length < 120; n = walker.nextNode()) {
    if (!n.nodeValue.trim() || n.nodeValue.trim().length < 2) continue;
    const el = n.parentElement;
    if (!el || el.closest("script,style,noscript,svg,[aria-hidden='true']:not(.sc-split)") && !el.closest(".sc-split")) continue;
    const o = eff(el);
    if (o < 0.95) continue;
    const cs = getComputedStyle(el);
    const range = document.createRange();
    range.selectNodeContents(n);
    for (const r of range.getClientRects()) {
      const x0 = Math.max(0, r.left), y0 = Math.max(0, r.top), x1 = Math.min(vw, r.right), y1 = Math.min(vh, r.bottom);
      if (x1 - x0 < 6 || y1 - y0 < 6) continue;
      const size = parseFloat(cs.fontSize), weight = parseInt(cs.fontWeight, 10) || 400;
      lines.push({ key: label(el), color: cs.color, x: x0, y: y0, w: x1 - x0, h: y1 - y0,
        large: size >= 24 || (size >= 18.6 && weight >= 700) });
    }
  }
  const fixed = [...document.querySelectorAll("[data-sc-verify-state]")].map((e) => e.getAttribute("data-sc-verify-state")).join("|");
  const sc = window.ScrollCraft && window.ScrollCraft.instances.length ? window.ScrollCraft.state()[0] : null;
  return { y: scrollY, cues, lines, fixed, sc, overflow: document.scrollingElement.scrollWidth > vw + 1 };
};

// ---- analysis page: pixels -----------------------------------------------------------------
const ANALYSE = async ({ frame, bg, lines, thumbW }) => {
  const load = (src) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  const lum = (r, g, b) => {
    const f = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  };
  const a = await load(frame), b = await load(bg);
  const cv = document.createElement("canvas");
  cv.width = 48; cv.height = 30;
  let cx = cv.getContext("2d", { willReadFrequently: true });
  cx.drawImage(a, 0, 0, 48, 30);
  const sd = cx.getImageData(0, 0, 48, 30).data, sig = [];
  for (let i = 0; i < sd.length; i += 4) sig.push(Math.round(0.299 * sd[i] + 0.587 * sd[i + 1] + 0.114 * sd[i + 2]));
  const th = document.createElement("canvas");
  th.width = thumbW; th.height = Math.round((a.height / a.width) * thumbW);
  th.getContext("2d").drawImage(a, 0, 0, th.width, th.height);
  const thumb = th.toDataURL("image/jpeg", 0.82);
  const full = document.createElement("canvas");
  full.width = b.width; full.height = b.height;
  cx = full.getContext("2d", { willReadFrequently: true });
  cx.drawImage(b, 0, 0);
  const results = lines.map((l) => {
    const d = cx.getImageData(Math.floor(l.x), Math.floor(l.y), Math.max(1, Math.floor(l.w)), Math.max(1, Math.floor(l.h))).data;
    const ls = [];
    for (let i = 0; i < d.length; i += 8) ls.push(lum(d[i], d[i + 1], d[i + 2]));
    ls.sort((p, q) => p - q);
    const pick = (q) => ls[Math.min(ls.length - 1, Math.floor(q * ls.length))];
    const m = /([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?/.exec(l.color) || [0, 0, 0, 0, 1];
    let rgb = [+m[1], +m[2], +m[3]];
    if (/color\(srgb/.test(l.color)) rgb = rgb.map((v) => v * 255);
    const alpha = m[4] === undefined ? 1 : +m[4];
    const mean = ls.reduce((s, v) => s + v, 0) / ls.length;
    let ink = lum(...rgb);
    ink = alpha * ink + (1 - alpha) * mean;
    // grade against the worst patch on the ink's own side: light ink fails on bright patches
    const worst = ink > mean ? pick(0.95) : pick(0.05);
    const hi = Math.max(ink, worst), lo = Math.min(ink, worst);
    return { ratio: (hi + 0.05) / (lo + 0.05), need: l.large ? 3 : 4.5 };
  });
  return { sig, thumb, results };
};

const SHEET = async ({ thumbs, labels, cols, thumbW, thumbH }) => {
  const rows = Math.ceil(thumbs.length / cols), pad = 6, lab = 18;
  const cv = document.createElement("canvas");
  cv.width = cols * (thumbW + pad) + pad;
  cv.height = rows * (thumbH + lab + pad) + pad;
  const cx = cv.getContext("2d");
  cx.fillStyle = "#111"; cx.fillRect(0, 0, cv.width, cv.height);
  for (let i = 0; i < thumbs.length; i++) {
    const img = await new Promise((ok) => { const m = new Image(); m.onload = () => ok(m); m.src = thumbs[i]; });
    const x = pad + (i % cols) * (thumbW + pad), y = pad + Math.floor(i / cols) * (thumbH + lab + pad);
    cx.drawImage(img, x, y + lab, thumbW, thumbH);
    cx.fillStyle = "#ddd"; cx.font = "12px monospace"; cx.fillText(labels[i], x + 2, y + 13);
  }
  return cv.toDataURL("image/png");
};

// ---- main ------------------------------------------------------------------------------------
const { chromium } = loadPlaywright();
const chrome = findChrome();
const browser = await chromium.launch(chrome ? { executablePath: chrome, headless: true } : { channel: "chrome", headless: true });
const ctx = await browser.newContext({
  viewport: { width: W, height: H }, deviceScaleFactor: 1, isMobile: PHONE, hasTouch: PHONE,
  reducedMotion: REDUCED ? "reduce" : "no-preference",
});
const page = await ctx.newPage();
const errors = [];
const noise = (t) => /favicon\.ico/.test(t);
page.on("console", (m) => { if (m.type() === "error" && !noise(m.text() + (m.location().url || ""))) errors.push(`console: ${m.text().slice(0, 200)}`); });
page.on("pageerror", (e) => errors.push(`exception: ${String(e).slice(0, 200)}`));
page.on("response", (r) => { if (r.status() >= 400 && !noise(r.url())) errors.push(`HTTP ${r.status()} ${r.url().slice(0, 160)}`); });

await page.goto(URL_, { waitUntil: "load", timeout: 60000 });
await page.evaluate(() => document.fonts && document.fonts.ready);
const hasEngine = await page.evaluate(() => !!(window.ScrollCraft && window.ScrollCraft.instances.length));
// give clips a chance to load before judging them
await page.waitForFunction(() => {
  const s = window.ScrollCraft && window.ScrollCraft.instances.length ? window.ScrollCraft.state()[0] : null;
  return !s || s.clips.every((c) => c.ready);
}, null, { timeout: 15000 }).catch(() => {});

const doc = await page.evaluate(() => ({ height: document.scrollingElement.scrollHeight, vh: innerHeight, title: document.title }));
const maxY = Math.max(0, doc.height - doc.vh);
const state0 = hasEngine ? await page.evaluate(() => window.ScrollCraft.state()[0]) : { acts: [], clips: [] };

// sample positions: N per act across the part of it a reader sees, then fill the gaps
let ys = [0, maxY];
const covered = [];
state0.acts.forEach((a) => {
  const from = a.pinned ? a.top - 0.6 * doc.vh : a.top - 0.5 * doc.vh;
  const to = a.pinned ? a.top + a.height - 0.4 * doc.vh : a.top + a.height - 0.5 * doc.vh;
  for (let i = 0; i < PER_ACT; i++) ys.push(from + ((to - from) * i) / Math.max(1, PER_ACT - 1));
  covered.push([from, to]);
  // one sample on every cue's plateau, so a short window cannot slip between samples
  (a.cues || []).forEach(([f, t, rin, rout]) => {
    const len = t - f, mid = ((f + len * rin) + (t - len * rout)) / 2;
    ys.push(a.pinned ? a.top + mid * (a.height - doc.vh) : a.top - doc.vh + mid * (a.height + doc.vh));
  });
});
for (let y = 0; y <= maxY; y += GAP * doc.vh) if (!covered.some(([a, b]) => y >= a && y <= b)) ys.push(y);
ys = [...new Set(ys.map((y) => Math.round(Math.min(maxY, Math.max(0, y)))))].sort((a, b) => a - b)
  .filter((y, i, arr) => i === 0 || y - arr[i - 1] >= 8);
if (ys.length > MAX) ys = ys.filter((_, i) => i % Math.ceil(ys.length / MAX) === 0);

fs.rmSync(path.join(OUT, "frames"), { recursive: true, force: true });
fs.mkdirSync(path.join(OUT, "frames"), { recursive: true });
const tool = await ctx.newPage();
await tool.setContent("<html><body></body></html>");

const samples = [];
const cueMax = new Map();
const contrastFails = new Map();
const thumbW = 240;

for (let i = 0; i < ys.length; i++) {
  await page.evaluate((y) => window.scrollTo({ top: y, behavior: "instant" }), ys[i]);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await page.waitForFunction(() => {
    const busy = document.getAnimations().some((a) => a.playState === "running" && a.effect && a.effect.getComputedTiming().iterations !== Infinity);
    const idle = !window.ScrollCraft || !window.ScrollCraft.instances.length || window.ScrollCraft.idle();
    return idle && !busy;
  }, null, { timeout: SETTLE, polling: 50 }).catch(() => {});
  const probe = await page.evaluate(PROBE);
  const frame = await page.screenshot({ type: "png" });
  fs.writeFileSync(path.join(OUT, "frames", `${String(i).padStart(3, "0")}.png`), frame);
  const hide = await page.addStyleTag({ content: "*,*::before,*::after{color:transparent!important;text-shadow:none!important;-webkit-text-stroke:0!important;transition:none!important}" });
  const bg = await page.screenshot({ type: "png" });
  await hide.evaluate((el) => el.remove());

  const res = await tool.evaluate(ANALYSE, {
    frame: "data:image/png;base64," + frame.toString("base64"),
    bg: "data:image/png;base64," + bg.toString("base64"), lines: probe.lines, thumbW,
  });
  probe.cues.forEach((c) => cueMax.set(c.key, Math.max(cueMax.get(c.key) || 0, c.o)));
  res.results.forEach((r, k) => {
    if (r.ratio + 1e-6 >= r.need) return;
    const key = probe.lines[k].key;
    const prev = contrastFails.get(key);
    if (!prev || r.ratio < prev.ratio) contrastFails.set(key, { ratio: +r.ratio.toFixed(2), need: r.need, sample: i, y: probe.y });
  });
  const act = probe.sc ? probe.sc.acts.findIndex((a) => probe.y + doc.vh / 2 >= a.top && probe.y + doc.vh / 2 < a.top + a.height) : -1;
  samples.push({ i, y: probe.y, act, p: act >= 0 ? +probe.sc.acts[act].p.toFixed(3) : null, sig: res.sig, thumb: res.thumb,
    fixed: probe.fixed, clips: probe.sc ? probe.sc.clips : [], acts: probe.sc ? probe.sc.acts : [], overflow: probe.overflow });
  process.stdout.write(`\rsample ${i + 1}/${ys.length}`);
}
process.stdout.write("\n");

// ---- findings --------------------------------------------------------------------------------
const findings = [];
const fail = (check, detail) => findings.push({ check, detail });

// dead scroll: runs of near-identical frames
let runStart = 0;
const silent = (s) => s.act >= 0 && s.acts[s.act] && s.acts[s.act].silence;
for (let i = 1; i <= samples.length; i++) {
  const a = samples[i - 1], b = samples[i];
  let same = false;
  if (b) {
    const diff = a.sig.reduce((s, v, k) => s + Math.abs(v - b.sig[k]), 0) / a.sig.length;
    same = diff < 0.6 && a.fixed === b.fixed && !silent(b);
  }
  if (!same) {
    const span = samples[i - 1].y - samples[runStart].y;
    if (span >= 0.75 * doc.vh) fail("dead-scroll", `nothing changes from y=${samples[runStart].y} to y=${samples[i - 1].y} (${(span / doc.vh).toFixed(2)} viewports, samples ${runStart} to ${i - 1})`);
    runStart = i;
  }
}

// clips
if (!REDUCED) {
  state0.clips.forEach((_, ci) => {
    const seen = samples.filter((s) => s.clips[ci]);
    if (seen.length && !seen.some((s) => s.clips[ci].ready)) { fail("clip-missing", `scrub clip ${ci} never loaded, the poster stood in all the way`); return; }
    const actIndex = state0.clips[ci].act;
    const inView = seen.filter((s) => {
      const a = s.acts[actIndex];
      return a && s.y + doc.vh > a.top && s.y < a.top + a.height;
    });
    for (let k = 2; k < inView.length; k++) {
      const t = [inView[k - 2], inView[k - 1], inView[k]].map((s) => s.clips[ci].time);
      const moved = inView[k].y - inView[k - 2].y;
      if (moved > 0.3 * doc.vh && Math.max(...t) - Math.min(...t) < 0.02) {
        fail("frozen-clip", `clip ${ci} holds at ${t[0].toFixed(2)}s from y=${inView[k - 2].y} to y=${inView[k].y} while its stage is on screen`);
        break;
      }
    }
  });
}

for (const [key, o] of cueMax) if (o < 0.98) fail("cue-never-full", `${key} peaks at opacity ${o.toFixed(2)}`);
for (const [key, f] of contrastFails) fail("contrast", `${key} ${f.ratio}:1 (needs ${f.need}) at sample ${f.sample}, y=${f.y}`);
if (samples.some((s) => s.overflow)) fail("overflow-x", "the page scrolls sideways at this width");
[...new Set(errors)].forEach((e) => fail("console", e));

// ---- sheets and reports -----------------------------------------------------------------------
const thumbH = Math.round((H / W) * thumbW), perSheet = 48, sheets = [];
for (let s = 0; s * perSheet < samples.length; s++) {
  const part = samples.slice(s * perSheet, (s + 1) * perSheet);
  const url = await tool.evaluate(SHEET, {
    thumbs: part.map((x) => x.thumb), cols: PHONE ? 8 : 6, thumbW, thumbH,
    labels: part.map((x) => `${x.i} y${x.y}${x.act >= 0 ? ` a${x.act} p${x.p}` : ""}`),
  });
  const name = s === 0 ? "sheet.png" : `sheet-${s + 1}.png`;
  fs.writeFileSync(path.join(OUT, name), Buffer.from(url.split(",")[1], "base64"));
  sheets.push(name);
}
await browser.close();

const summary = {
  url: URL_, viewport: `${W}x${H}`, reducedMotion: REDUCED, engine: hasEngine, pageHeightViewports: +(doc.height / doc.vh).toFixed(2),
  acts: state0.acts.length, samples: samples.length, sheets, findings,
};
fs.writeFileSync(path.join(OUT, "report.json"), JSON.stringify({ ...summary, samples: samples.map(({ sig, thumb, ...rest }) => rest) }, null, 2));
const md = [`# scroll check: ${URL_}`, "", `${W}x${H}${REDUCED ? ", reduced motion" : ""}, ${samples.length} samples, ${state0.acts.length} acts, page ${summary.pageHeightViewports} viewports tall.`, "",
  findings.length ? findings.map((f) => `- **${f.check}** ${f.detail}`).join("\n") : "No findings.", "",
  `Read ${sheets.join(", ")} before calling this done. A clean report proves frames changed and text was legible, not that the page is good.`].join("\n");
fs.writeFileSync(path.join(OUT, "report.md"), md + "\n");
console.log(md);
process.exit(findings.length ? 1 : 0);
