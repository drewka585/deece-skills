---
name: scroll-craft
description: >
  DeeCe's method for scroll-driven landing pages, for any kind of business: a
  service firm, a product, a restaurant, a drinks brand. The reader's scroll drives
  the page like a playhead. Clips scrub under the wheel, stages hold while their
  copy advances, rails travel sideways, headings build line by line, the background
  color changes between chapters and some things answer the pointer. It interviews
  the owner first, chooses one of eight page grammars plus a one-off signature
  interaction so builds never share a skeleton, sources assets from the owner's own
  footage or the generate skill, writes semantic HTML on a small attribute-driven
  engine, and proves the result with a scroll harness that photographs every act.
  Use for "scrollytelling", "scroll animation site", "a site where scrolling plays
  a video", "Apple-style landing page", "3D scroll world", "interactive landing
  page", "make my brand a scroll experience", "make it feel different", "this looks
  like a template", "a unique scroll site", or any page that should feel like an
  experience rather than a document.
allowed-tools: Bash, Read, Write, Edit, Glob, Grep, AskUserQuestion
---

# scroll-craft

A scroll page is a short film the reader directs with one finger. Every act gets a
different behavior, one moment is built to be remembered, and the words stay real,
selectable HTML on top of the picture. This skill is how DeeCe plans, builds and checks
those pages. It sits after `premium-web` (references and tokens) and before
`test-improve` (the visual gate), and it works on its own as well.

**A run leaves behind:** `BRIEF.md` (interview, journey, feeling curve, peak), a chosen
page grammar with the reasons the others lost, a signature interaction, a fingerprint check
against earlier builds, a score of devices per act, the assets, one HTML page on the
engine, a harness report with contact sheets, and a new row in the fingerprint registry.

```
SKILL.md                    this method
engine/scrollcraft.js|css   the runtime, copied into each build and never edited there
references/grammars.md      the eight page grammars, signature moves, the fingerprint gate
references/feeling.md       the feeling curve, the peak, the feel check
references/devices.md       every data-sc-* device, cue rules, composing acts, worldflight
references/assets.md        art direction, footage, generation, encoding, phone variants
references/taste.md         the design floor and the refuse list
references/verify.md        the harness, the manual passes, phones
scripts/doctor.mjs          preflight
scripts/workspace.mjs       where builds and the registry live
scripts/serve.mjs           local server with byte ranges (video seeking needs them)
scripts/shoot.mjs           the scroll harness
scripts/encode.sh           scrub-ready video encodes
templates/page.html         starter page wired to the engine
templates/FINGERPRINTS.md   empty registry for a new workspace
templates/phone-check.html  on-device diagnostic for phone-only bugs
```

## Five convictions

1. **Each act does something different.** Four or more device families per page, never
   the same one twice in a row. Five sections with the same behavior are one idea
   repeated, and readers stop scrolling when they can predict the next screen.
2. **Photographic unless the brand is drawn.** Clay dioramas and soft low-poly worlds are
   the fastest way to look generated. Use them only when the brand itself lives there.
3. **Structure is chosen, not inherited.** Color and imagery change between builds
   easily. Navigation, hero, act order and ending do not, unless someone decides them.
   `references/grammars.md` makes that decision explicit and checks it.
4. **Feeling before devices.** Write what the reader should feel act by act and pick the
   single moment they will describe to a friend. Devices are chosen to cause those
   feelings, not the other way round.
5. **Nothing is done until it has been scrolled.** A scroll page has a different frame
   at every position. The harness walks them all and a person reads the sheets.

## Step 0: Interview the owner

Ask before planning or generating anything. A page built from guesses comes back looking
like the previous page built from guesses. Ask these in one message, in plain words:

1. Describe the feel in three to five words, and name up to three references from
   anywhere except websites: a film, a record sleeve, a shop interior, a magazine, a game.
2. Walk me through the page as you imagine scrolling it. What comes first, what next,
   what last?
3. Where should it feel calm and where should it feel loud?
4. What should a visitor feel at each stage, and what is the one moment they should
   remember afterwards?
5. What should this page do that you have not seen another site do?
6. How far from clean and minimal are you willing to go? (Offer the range in
   `references/grammars.md`: dense, editorial, playful, retro, brutal, maximal, quiet.)
7. Should the page feel like one continuous place the camera travels through, or like a
   set of separate scenes?
8. What do you already have? Footage, photos, product shots, a brand kit, clips of
   yourself. "Nothing" is a fine answer.

Write the answers into `<workspace>/builds/<name>/BRIEF.md` in their words. BRIEF.md also
gets, from Steps 1 and 2: the journey, the feeling curve, the peak, the sentence "it's
the site where ___" filled with an experience rather than a device name, and any stretch
of deliberate stillness (so the harness result can be read correctly).

If the owner cannot be reached and the run is unattended, answer the eight questions in
the brand's voice, put `Self-authored, not interviewed` at the top of BRIEF.md and say so
in the report. That is a fallback, not a shortcut.

## Setup

```bash
node <skill>/scripts/doctor.mjs              # node, full ffmpeg, Chrome, playwright-core, workspace
node <skill>/scripts/workspace.mjs --ensure  # resolve the workspace, seed FINGERPRINTS.md
```

The workspace is resolved from `SCROLLCRAFT_HOME`, then the nearest `.scrollcraft.json`
(`{"workspace": "path"}`), then `<git root>/scrollcraft`. Builds go in
`<workspace>/builds/<name>/`, the registry is `<workspace>/FINGERPRINTS.md`.

Copy `engine/scrollcraft.js` and `engine/scrollcraft.css` into the build. Theme with
tokens in the page's own stylesheet. If a build needs behavior the engine lacks, write it
in the page and drive it from `--sc-p` or the engine events. Never fork the engine.

If the brand has a folder in the project (logo, palette, fonts, product shots, hard rules
such as "no invented numbers"), read it now. Its rules beat anything in this skill.

## Step 1: The brief and the journey

The interview covered feel and sequence. Now settle the content. Ask only what is still
missing:

1. What is this and who is it for, in one or two sentences?
2. The one belief the reader should hold by the end. If there are three, ask which wins.
3. The one action. One label for it, used everywhere.
4. Art direction: offer the looks in `references/assets.md` and say they can bring their own.

Never offer a menu of invented industries or audiences. Let them describe the business.

Then write the journey: four to seven beats, each a shift in what the reader knows or
feels. For example:

```
1  Recognition   they see their own Tuesday
2  Cost          what it is costing them, said plainly
3  Turn          what changes
4  Proof         why it holds up
5  Choice        what they can pick
6  Action        the one thing to do next
```

Every section must serve a beat. A beautiful shot with no beat gets cut. Agree the
journey with the owner before spending anything on assets.

## Step 2: Grammar, gate, curve, score

In this order. Detail in `references/grammars.md` and `references/feeling.md`.

1. **Pick one page grammar** from the eight. Each forbids things another needs, so they do
   not blend. Write one line per rejected grammar saying why it lost. Navigation, hero
   and close follow from the choice.
2. **Invent the signature interaction.** Something only this site does, built in the page
   script. Interview answer 5 is the seed. A recoloured spotlight or a retuned tilt does
   not count.
3. **Run the fingerprint gate.** The plan must differ from every row of the registry on
   four of six dimensions (grammar, nav, hero device, act shape, close, signature). Fail
   means change the plan. Never edit a row.
4. **Write the feeling curve,** one line per act: the emotion and what on screen causes it.
   Mark the peak. Adjacent acts with the same feeling means one of them goes.
5. **Score it,** one row per beat:

| Beat | Device | Feeling it causes | Why this device |
|---|---|---|---|
| Recognition | `scrub` | "that's me" | their own morning moving under their hand |
| Cost | `pin` + `kinetic` | unease | the frame stops, the sentence assembles |
| Turn | `reveal` | relief | a wipe is a change of state |

Check the score before building:

- The grammar's bans hold, even where a banned device would have been nice.
- Four or more device families, none twice in a row, at most two `scrub` acts.
- The peak has the largest span and the act before it is quieter.
- Total length 8 to 14 viewport heights. Longer reads as slower, not deeper.
- Act count and length are not the band the registry says earlier builds keep landing in.

## Step 3: Assets

Full method in `references/assets.md`. The short version:

- **Owned material first.** The owner's footage and photos are cheaper and more
  convincing than anything generated. Grade and encode them.
- **Generated material through the `generate` skill,** which picks the model, quotes the
  cost before any paid video and logs every output. One shared style block, pasted
  unchanged into every prompt, keeps separate images looking like one shoot.
- **Open every asset and look at it** before it goes on the page. Rerolling is cheap.
- **Encode for scrubbing:** `bash <skill>/scripts/encode.sh in.mp4 assets/01.mp4` and
  `... assets/01-m.mp4 mobile`. Ordinary web encodes play fine and scrub badly.
- **Build depth with layers.** A scene split into planes that move at slightly different
  rates, with the product between the middle and front planes, is the cheapest premium
  signal there is.
- **Phones get their own crops,** portrait clips and stills, not the desktop frame
  squeezed.

## Step 4: Build

Start from `templates/page.html`. Write real `<h1>`, `<p>`, `<a>` and `<button>` in
reading order and mark them with `data-sc-*` attributes. The engine reads them and never
generates markup, which is what keeps every build different. Device reference:
`references/devices.md`. Read `references/taste.md` before writing CSS and apply it
without narrating it.

Theme with tokens:

```css
:root {
  --sc-canvas: #0e0d0c;  --sc-surface: #191715;
  --sc-ink: #f3eee7;     --sc-ink-soft: #a89f95;
  --sc-accent: #e4572e;  --sc-accent-ink: #140f0c;
  --sc-font-display: "Fraunces", Georgia, serif;
  --sc-font-text: "Inter", system-ui, sans-serif;
}
```

**Footage underneath, code on top.** The strongest builds put generated or filmed video
as the base layer and draw live elements over it in code: a path that traces as you
scroll, an object that follows the pointer, labels that point at things, numbers that
count. Footage gives realism, code gives response. Rules for the code layer:

- Every moving element has a job: it points at something, explains something or answers
  the reader. Pure decoration comes out.
- One render function per section, a pure function of time or `--sc-p`, so it can be
  seeked, reduced and tested alone.
- Loops close exactly: the last frame equals the first. The same goes for any looping
  generated clip (give it matching start and end frames).

**Mark provenance.** Put `data-sc-src="video|still|real|code"` on every visual layer.
`?xray` in the URL or the `x` key tints and labels each layer by source. Use it in Step 5
to check that the asset budget went to the peak, and to show a client what was built for
them. It is invisible until asked for, so it ships.

## Step 5: Verify by scrolling

Procedure and failure catalogue: `references/verify.md`.

```bash
cd <build>   # playwright-core must resolve from here: npm i playwright-core
node <skill>/scripts/serve.mjs --root . --port 4500 &
node <skill>/scripts/shoot.mjs --url http://localhost:4500 --out lab/desktop
node <skill>/scripts/shoot.mjs --url http://localhost:4500 --out lab/phone --width 390 --height 844
node <skill>/scripts/shoot.mjs --url http://localhost:4500 --out lab/reduced --reduced-motion
```

The harness samples every act, every cue's plateau and the gaps between, waits for clips
and transitions to settle, and reports dead scroll, frozen clips, cues that never reach
full opacity, composited text contrast, sideways overflow and console errors. Then:

1. **Read every contact sheet.** The harness proves frames change and text is legible. It
   cannot judge composition, smoothness or meaning.
2. **Tab through the page** for focus order and visible focus.
3. **Run the feel check** (`references/feeling.md`): scroll cold, write one word per act,
   then compare with the curve in BRIEF.md. Where they disagree, change the page.
4. **Say what was not covered.** Headless Chrome is not a phone. Name it in the report,
   and when a phone bug is reported, deploy `templates/phone-check.html` beside the site
   in the first round and let the device answer.

Fix, re-shoot, repeat until clean or until each remaining finding is explained.

## Ship blockers

| Never | Do this |
|---|---|
| Build or generate before the interview | Step 0, or a brief marked self-authored |
| A clay or low-poly world by default | Photographic, unless the brand is drawn |
| A "scroll" prompt, arrow or mouse icon | Nothing. The reader is already looking at the hero |
| `01 / 06` section counters or an eyebrow on every heading | Delete them. At most one eyebrow per three sections |
| Em dashes in visible copy | Period, comma, colon or parentheses |
| Every act centered | Vary the anchor: lead, trail, center, split |
| The same device twice in a row | Re-score Step 2 |
| No peak, or three competing ones | One peak with the most room, the best assets and quiet before it |
| An ending that fades into a footer | A close that resolves and holds |
| No signature interaction, or a retuned stock device | Invent one in the page script |
| Failing the fingerprint gate | Change the plan, never the registry |
| Defaulting to the filmic grammar | Pick from all eight and say why seven lost |
| Editing the engine | Page script driven by `--sc-p` and events |
| A full-frame dark overlay for contrast | A scrim only behind the words |
| Words baked into an image | Real markup |
| A counter with an invented number | Only supplied, checked numbers |
| `transition: all` or animating width, height, top or left | `transform`, `opacity`, `clip-path` |
| Gradient text, neon glow, zero-offset colored halos | Weight and size for emphasis, real offset shadows |
| Audio on a scrub clip | `encode.sh` strips it |
| A moving element with no job, or a loop with a visible seam | Cut it, or close the loop |
| Layers without `data-sc-src` | Mark every layer |
| Shipping without Step 5 | Run Step 5 |

## Report

Keep it short; the page is the deliverable. Include: the grammar and why each other
grammar lost, the signature interaction, the gate result against each registry row,
the journey, the feeling curve and peak, the feel-check comparison and what changed
because of it, the score table, the assets (owned, generated, cost), what the harness
and the sheets showed, what was not verified, whether the brief was self-authored, and
the local URL.

Then append the build's row to `<workspace>/FINGERPRINTS.md`.
