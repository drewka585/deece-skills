# The taste floor

The minimum a DeeCe page meets before anyone judges it on style. Apply it while writing
the CSS, not as a review afterwards, and do not narrate it in the report. Brand rules
override anything here.

## Spacing

- A 4px base. Every margin, gap and padding is on the scale (`--sc-1` to `--sc-32`).
- More space above a heading than below it, so the heading belongs to what follows.
- Section padding scales with the viewport (`--sc-section`). Cramped sections read as cheap
  faster than anything else.
- Group related items tightly and separate groups generously. Uniform spacing everywhere
  flattens the hierarchy.

## Type

- Two families at most: one display, one text. A mono only for code, data or labels.
- Tracking tightens as size grows: large display sizes go negative, small caps labels go
  positive.
- Body measure 45 to 75 characters. Line height about 1.5 to 1.7 for body, about 1 to 1.1
  for display.
- Headlines at most two lines on desktop and three on a phone. Check at 390px wide.
- `text-wrap: balance` on headings, `pretty` on paragraphs.
- Tabular numerals wherever numbers line up or count.
- Hierarchy from size and weight. Not from color alone, never from gradient text.

## Color

- Six roles: canvas, surface, ink, soft ink, accent, ink on accent. One accent, used for
  the action and very little else.
- No pure black and no pure white for large areas. Tint them toward the brand.
- Body text at 4.5:1 or better and large text at 3:1 or better, measured on the composited
  page (the harness does this).
- Name tokens by role, never by the reference site's palette name.

## Text over images and video

- The words sit where the image is quiet. Compose or crop for it.
- When contrast fails, add a scrim behind the words only (`.sc-scrim--lead`, `--bottom`,
  `--band`), never a full-frame darkening layer.
- The scrim is a sibling layer under the copy, not a background on the copy block, so it
  can extend past the text edges and fade softly.
- Check the brightest frame of a clip under each line, not the first frame.

## Depth

Depth comes from real effects: offset shadows with blur and a tinted shadow color, a thin
light edge on raised surfaces, scale and blur on receding layers, overlap between planes,
fine grain. Not from glows, neon or zero-offset colored halos.

## Cards

Cards are for things a reader compares or picks. They are not page structure. No nested
cards, no grid of identical feature cards with an icon each, no colored left border as
decoration.

## Motion

- Animate `transform`, `opacity` and `clip-path` only. Never `transition: all`, never
  width, height, top or left.
- State changes 150 to 250ms. Atmospheric reveals 0.8 to 2.5s with a soft ease out.
- The reader paces everything. No autoplay, no scroll-jacking, no content locked behind a
  scrub.
- Under reduced motion: still frames, fades instead of travel, nothing essential lost.

## States and content

- Hover, focus, active and disabled states on everything interactive. A visible focus
  ring that matches the accent.
- Tap targets at least 44 to 48px on phones.
- Real copy from the brief. Never lorem ipsum in a review build.
- Every image has a real `alt` or an empty one if decorative.

## Browser details

Selection color, caret color, focus ring, underline offset and thickness, scrollbar
treatment, favicon, page title and meta description. Small, cheap, and the clearest sign a
page was made rather than assembled.

## The refuse list

Defaults to avoid unless the brief's own words ask for them.

**Frame**
- Dark aurora or gradient-mesh backgrounds, AI purple, glows behind things.
- Rounded cards with soft shadows as the page structure, numbered circle badges as step
  markers, checkmark badges beside every benefit, gradient pill buttons.
- Glass and blur as decoration.
- Custom cursors. Emoji used as icons.

**Structure**
- Three equal feature columns, identical card grids, the big-number hero with small stat
  tiles.
- More than two zigzag image and text sections in a row.
- The same layout twice on one page.
- More than four text elements in the hero, or a hero taller than the viewport.

**Labels**
- An eyebrow above every heading (one per three sections at most).
- `01 / 06` style section numbers, unless the sequence is information.
- Scroll prompts, arrows and mouse icons.
- Decorative text strips, fake version stamps, pills laid over photographs.

**Content**
- Em dashes in visible copy.
- Fake screenshots built from divs, fake terminals, fake dashboards.
- Words baked into images.
- Inflated verbs (elevate, unleash, supercharge, seamless). Run copy through `no-ai-slop`.
- Invented numbers, testimonials or logos.

## The squint test

Blur the page until the detail goes. You should still be able to point to the most
important element, the second most important, and the main groups, in that order. If it
all turns into one even gray field, the problem is hierarchy, and no shadow, gradient or
animation will fix it.
