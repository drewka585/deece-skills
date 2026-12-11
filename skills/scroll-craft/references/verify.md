# Verify: scroll it, read it, then test what the harness cannot

Scrolling changes the picture continuously, so looking at two or three positions proves
little. Defects hide in the stretches nobody stopped on. The harness walks the page first,
then a person reads what it photographed.

## Run the harness

```bash
cd <build>
npm i playwright-core                     # once, if it does not already resolve here
node <skill>/scripts/serve.mjs --root . --port 4500 &
node <skill>/scripts/shoot.mjs --url http://localhost:4500 --out lab/desktop
node <skill>/scripts/shoot.mjs --url http://localhost:4500 --out lab/phone --width 390 --height 844
node <skill>/scripts/shoot.mjs --url http://localhost:4500 --out lab/reduced --reduced-motion
```

Setup facts that waste a round if missed:

- **Serve it.** Opening the file directly blocks the clip fetch and the page falls back to
  posters, so the run proves nothing about the clips.
- **Use installed Chrome.** The open-source Chromium build lacks the h264 decoder and every
  clip fails to paint. The harness finds Chrome itself, or set `CHROME_PATH`.
- **Check you are shooting the right page.** If another server already holds the port, the
  harness photographs that site. Check the first frame and the page title in `report.md`,
  and pick a free port when in doubt.

Each run writes `frames/`, `sheet.png` (more sheets for long pages), `report.json` and
`report.md`, and exits 1 on any finding.

## What it checks and how to fix it

**dead-scroll:** the picture barely changes for 0.75 viewport heights or more of
scrolling. The reader is turning the wheel and getting nothing. Shorten the act, add a cue,
or let the clip span more of the act. Deliberate stillness: put `data-sc-silence` on the act
and list it in BRIEF.md. A fixed layer the page draws itself (a canvas, a split divider) can
publish `data-sc-verify-state` with a short summary of what it paints, rounded, so its real
changes count. Never publish raw scroll progress there just to pass the check.

**frozen-clip:** a scrub clip is on screen while the page scrolls and its time stands
still. This is the worst-looking failure the kit can produce: a photograph sliding up the
page. Usually the act opted into `data-sc-clip-map="travel"`, the clip is shorter than the
act needs, or the build carries an old engine copy.

**clip-missing:** a scrub clip never loaded and the poster stood in throughout. Check the
path, the encode and the console. Skipped under reduced motion, where no clip loads on
purpose.

**cue-never-full:** a cue or copy block never reaches full opacity at any sample, even
though the harness samples every cue's plateau. The window is too narrow for its ramps.
Widen it or set explicit ramps. Kinetic headings are judged by their weakest line.

**contrast:** each visible line of text against the real pixels behind it. The harness
hides the text, takes the same frame again and samples the background under each line, so
video frames, scrims and gradients all count. Light text is graded against the brightest
patch under it, dark text against the darkest. Body text needs 4.5:1, large text 3:1. Fix
with a local scrim, a different crop, a heavier weight or an ink change, never a
full-frame overlay. Known limits: text under a fixed header is graded against the header
when it passes beneath it (fine if transient, a defect if text rests there), and text
inside a canvas or an image is invisible to it.

**overflow-x:** the page scrolls sideways at this width. Usually a rail outside a pan act,
a 100vw element next to a scrollbar, or an unwrapped long word.

**console:** errors, uncaught exceptions and failed requests. Fix all of them.

## Read the sheets

The harness proves that frames change and that text is legible. It cannot tell you the
composition is good, the motion feels right, or the page means anything. Open every sheet
and read it left to right, top to bottom, like a storyboard. Look for:

- an empty stage while a pinned act slides in (ground or greet),
- copy colliding with the fixed header or the next section,
- the peak not being the biggest visual change,
- an ending that fades rather than resolves,
- phone frames where a headline wraps past three lines or the action is off screen.

## Manual passes

1. **Keyboard:** tab from the top. Focus order follows reading order, focus is always
   visible, nothing focusable hides under a pinned stage.
2. **Hard jumps:** press End, then Home. Clips and stages must recover at both ends.
3. **Feel check:** `feeling.md` section 6.
4. **X-ray:** load with `?xray` and confirm the asset budget sits at the peak.

## Phones are different machines

Headless Chrome at 390px is a layout check, not a phone. Real devices differ in video
decoding, autoplay policy, battery-saver modes, memory limits and touch scrolling, and a
page can pass every harness round while the hero clip sits frozen on an actual phone.
Always say this in the report.

When a phone-only defect is reported:

1. Deploy `templates/phone-check.html` beside the site in the first round, pointed at the
   page's own clip (`phone-check.html?clip=assets/01-m.mp4`).
2. Ask the reporter to open it and send a screenshot. It reports the browser, viewport,
   reduced-motion and data-saver settings, pointer type, whether the clip loads, decodes
   and seeks, and how long each step took.
3. Fix what the device reports. Do not theorize from a laptop that cannot reproduce it.

Common phone causes: a clip too large for the device's memory (re-encode smaller), a
battery-saver mode blocking video decode (the poster must carry the act), toolbar resizing
changing the viewport height (the engine uses viewport units for act heights so this
should not move layouts, but page CSS using pixel heights from scripts will), and tap
targets under 44px.

## Report honestly

List what was verified (harness runs and their findings, sheets read, manual passes) and
what was not (real phones, other browsers, slow networks). A green harness run is evidence
about frames, not proof the page is good.
