# Devices: what each data-sc attribute does and how to use it well

The engine header (`engine/scrollcraft.js`) is the exact contract. This file is the
craft: when each device is right, the settings that work, and the mistakes the harness
keeps finding.

## Acts

An act is a block of scroll time. `data-sc-act` sets its type:

| Type | Pinned | Use for |
|---|---|---|
| `scrub` | yes | a clip or image sequence driven by scroll |
| `pin` | yes | a held frame while copy or a surface advances |
| `pan` | yes | sideways travel through a rail of items |
| `flow` | no | an ordinary section, revealed once on entry |

Pinned acts take `data-sc-span` (total height in viewport heights, default 1.5) and need a
`.sc-stage` or `[data-sc-stage]` child, which sticks for `span - 1` viewport heights of
travel. Every act publishes `--sc-p` (0 to 1) for CSS and page scripts.

Span guide: 1.2 to 1.6 for a beat, 2 to 3 for an argument or a clip, 3 to 4.5 only for the
peak. The whole page lands between 8 and 14 viewport heights.

## scrub: the reader moves the clip

```html
<section data-sc-act="scrub" data-sc-span="2.4" data-sc-dwell="0.25">
  <div class="sc-stage">
    <img class="sc-stage__poster" src="assets/02.webp" alt="" data-sc-src="still">
    <video data-sc-scrub data-sc-src="assets/02.mp4" data-sc-src-mobile="assets/02-m.mp4" muted playsinline></video>
    <div class="sc-scrim sc-scrim--lead"></div>
    <div class="sc-copy sc-copy--lead"> ... </div>
  </div>
</section>
```

- The poster shows until the clip can paint, and is all a reduced-motion reader sees.
  Use the clip's first frame so the swap is invisible.
- Clip time spans the stage's whole time on screen by default (slide in, pin, slide
  out). Without that the reader watches a still photo slide in and out of view. Use
  `data-sc-clip-map="travel"` only when the clip should start exactly when the pin does.
- `data-sc-dwell` (0 to 0.9) slows the clip through the middle of the act, where the copy
  sits, and speeds it up near the edges. 0.2 to 0.35 suits most acts.
- `data-sc-lerp` smooths the playhead per frame (default 0.18). Raise it for very short
  clips that lag the wheel. Trackpad events arrive unevenly and an unsmoothed playhead
  stutters.
- Clips are fetched into memory before playing, so seeking works on any host. Keep them
  small: 3 to 8 seconds, encoded with `scripts/encode.sh`.
- Two `scrub` acts per page at most. The third stops being a surprise and doubles the
  page weight.
- Image sequences (`<canvas data-sc-sequence="frames/f{i}.webp:120:1">`) are the fallback
  when a clip will not decode reliably. Heavier, but frame exact.

## pin: the frame holds, the content moves

Use it when the argument should advance while the picture stays. Put two to four cues on
the stage, each with its own window.

### Cue windows

`data-sc-cue="from [to [in [out]]]"`, all in act progress:

| Value | Behavior |
|---|---|
| `"0.2"` | appears from 0.2 on and stays until the act ends |
| `"0.1 0.6"` | in, a held plateau, out. Each ramp is 30% of the window |
| `"0 0.7 0"` | greet: already visible when the act begins, fades out later |
| `"0.1 0.9 0.15 0.4"` | quick in, long slow out |
| `"0 1 0 0"` | greet and hold: visible the whole act |

`data-sc-rise="0"` removes the upward drift (default rise 24px times the value).

Rules that keep coming up:

- **The hero greets.** The first screen every visitor sees must already show the headline.
  Use an `in` of 0.
- **Only the last act holds.** A one-value cue on a middle act stays lit while the stage
  slides away and runs into the next section and the fixed header. Every act except the
  last ends its final cue with a two-value window.
- **Ground or greet.** A pinned stage is visible for most of a viewport before its own
  progress starts. Give it something already on screen (an image, a held frame, a ground
  color doing work) or a greeting cue, or the reader scrolls through an empty stage.
- **Plateaus matter.** A window too narrow for its ramps never reaches full opacity and
  every line reads slightly faded. The harness reports it as `cue-never-full`.

## pan: sideways travel

```html
<section data-sc-act="pan" data-sc-span="3">
  <div class="sc-stage">
    <div class="rail" data-sc-pan="0.08"> <article>...</article> ... </div>
  </div>
</section>
```

The rail travels its own overflow plus `data-sc-pan` times the viewport width, so the
last item settles clear of the edge. Sideways movement reads as choice, so use it for
options, a range, a timeline. Under reduced motion the rail becomes a native horizontal
scroller and the act collapses to its natural height. Keep items readable at rest; the
reader may stop anywhere.

## reveal: a wipe is a change of state

`data-sc-reveal="up|down|left|right|iris"` with `data-sc-reveal-at="0.1 0.5"` inside an
act. Outside an act it plays once on entry. Use it for before and after, a turn in the
story, the arrival of a product. Not for every image.

## kinetic: type that builds

`data-sc-kinetic="lines|words|chars"` splits text into masked units that arrive in order.
On a cue element the units follow the cue. Elsewhere they play once on entry. The full
text stays in `aria-label` for screen readers.

- `lines` for headings, `words` for short punchy lines, `chars` only in the typographic
  poster grammar.
- One kinetic heading per act. Several at once is noise.

## parallax and layered heroes

`data-sc-parallax="-0.15"` drifts an element vertically by that share of the viewport
across the act. Keep rates between -0.3 and 0.3.

Layered scenes are where depth comes from: split a hero into background, middle and
front planes (generated separately or cut from one image), give them rates such as
0.05, -0.08 and -0.18, and park the product between the middle and front planes. Watch
for edges: a plane needs enough bleed that its edge never enters the frame at either end
of its travel.

## count: numbers that land

`data-sc-count="0 4200"` counts across its cue window, or once on entry outside an act.
`data-sc-prefix` and `data-sc-suffix` add units. Only numbers the owner supplied or that
come from checked data. No number, no counter.

## flow and in: ordinary sections done well

`data-sc-in` reveals once on entry and stays revealed. Content that hides again on
scroll-up is a defect. `data-sc-stagger="60"` on a parent staggers its children. Most of a
page's reading happens in flow sections, so give them the same type and spacing care as
the stages.

## drift: the ground changes with the chapter

`data-sc-drift="#14110f"` on an act blends the page ground (`--sc-canvas`) toward that
color as the act takes the middle of the screen. Use it for chapter changes and mood
shifts. Hard changes suit chaptered and cutlist grammars. Gradual blends suit filmic
pages.

## Pointer devices

`data-sc-tilt`, `data-sc-magnet` and `data-sc-spotlight` (writes `--sc-mx`, `--sc-my`)
run only for a fine pointer and never under reduced motion. Use them where the page has
stopped moving and wants the reader to act: the close, a product at rest, a call to
action. Touch screens never see them, so nothing important may depend on them.

## Worldflight: one continuous place

The continuous-world grammar uses a single fixed stage instead of acts. Markup is in the
engine header. Craft notes:

- **Legs:** each segment is one camera move, 4 to 8 seconds, weight `data-sc-w` 1.2 to 2.
- **Seams:** consecutive legs must share a frame. Generate leg two from the last frame of
  leg one (see `assets.md`), then the cross-fade (`data-sc-seam`, about 0.1 to 0.2) hides
  the remaining difference.
- **Pace:** slower than feels natural while building. A leg that rushes past in half a
  viewport is wasted. `data-sc-linger` (up to 0.6) holds the camera in the middle of a
  leg where its copy sits.
- **Copy windows:** `data-sc-window="hero"`, `"finale"` or `"from to [in [out]]"` as
  fractions of the whole track. Keep each window clear of seams.
- **Route rail:** the engine draws none. Listen for `sc:waypoint` and read `--sc-seg` and
  `--sc-segp` on the world element to draw your own.
- **Loading:** every clip stays mounted for the whole page. Posters show until each clip
  is ready, and reduced-motion readers get posters cross-fading through the same seams.

## Composing an act

A good act has one main device, at most one supporting device, a clear anchor for the
copy (lead, trail, center or split, and not the same as the previous act) and a scrim only
where the words sit. Check each act against the score table: what feeling, caused by what.
