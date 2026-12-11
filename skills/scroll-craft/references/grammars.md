# Page grammars, signature interactions and the fingerprint gate

Palette, type and imagery are easy to change between builds. The skeleton underneath (how
the page is navigated, what the hero does, the order and length of acts, how it ends) is
not, and if nobody decides it each new build quietly copies the last one. Two pages with
the same skeleton feel related however different their colors are. A page grammar is that
skeleton, chosen on purpose.

## 1. The eight grammars

Pick exactly one. Each grammar lists what it forbids, and those bans are what keep a build
from sliding back toward the filmic default halfway through. A mix of two is not a ninth
grammar. It is the weaker of the two with extra parts.

### Filmic one-shot
- **Suits:** one linear argument with one arc. Launches, consumer products, anything the
  reader should be carried through.
- **Feels like:** pushing a film forward. Acts overlap at the hand-offs.
- **Forbids:** visible sequence (numbers, an index, a progress readout), hard cuts between
  grounds, tool-like chrome, more than one way in.
- **Nav, hero, close:** a slim fixed bar with the wordmark and the one action. A full-bleed
  scrub hero with a headline already on screen. A pinned close with the action under the
  pointer.
- **Leans on:** `scrub`, `pin`, `drift`, `kinetic`.
- **Burden:** it is the default everyone drifts to. Choosing it means writing why the other
  seven did not fit the interview.

### Chaptered editorial
- **Suits:** a story with distinct parts: a firm's method, a founder's history, a long read.
- **Feels like:** turning pages in a well-made magazine.
- **Forbids:** a continuous background blend (each chapter changes ground hard), scrub
  video as the spine, a sticky marketing bar.
- **Nav, hero, close:** a running folio in the margin (chapter number and title) instead of
  a bar. A typographic opening spread. A colophon-style close with the action set like a
  byline.
- **Leans on:** `flow` with `in`, `reveal` at chapter breaks, light `parallax` on images.

### Live surface
- **Suits:** software, dashboards, tools, anything whose product is an interface.
- **Feels like:** using the product before signing up.
- **Forbids:** marketing chrome (wordmark and CTA bar), scrims, stock lifestyle imagery,
  fake screenshots built from divs that pretend to be real.
- **Nav, hero, close:** the product's own chrome (sidebar, tabs, status line) is the nav.
  The hero is the working surface. The close is a real first step inside it.
- **Leans on:** `pin` while the surface changes state, `count` on real figures, pointer
  devices.

### Continuous world
- **Suits:** places and journeys: a venue, a landscape firm, a trip, a factory floor.
- **Feels like:** travelling through one place without a cut.
- **Forbids:** section blocks of any kind, act devices, `flow`, `pan`, hard cuts, swapping
  a clip's source mid-flight.
- **Nav, hero, close:** the nav is a map or waypoint list. The hero is the first leg of the
  flight. The close is arrival.
- **Leans on:** worldflight legs with `data-sc-linger`, copy windows, a route rail drawn
  by the page from `sc:waypoint`.

### Typographic poster
- **Suits:** brands with a strong voice and little imagery: studios, events, manifestos.
- **Feels like:** a poster series that rearranges itself as you scroll.
- **Forbids:** photographic grounds, `scrub`, scrims, cards.
- **Nav, hero, close:** the wordmark is part of the composition, not a bar. The hero is
  type at full scale. The close is one last set line with the action inside it.
- **Leans on:** `kinetic` (character splitting earns its place here), `drift`, `reveal`.

### Gallery
- **Suits:** collections: products, a portfolio, a menu, properties.
- **Feels like:** browsing a well-lit room of objects.
- **Forbids:** a single hero claim, the pinned argument act, scrims over objects.
- **Nav, hero, close:** an index of the objects that jumps. The hero is the first object.
  The close is an enquiry or order form next to the last object.
- **Leans on:** `pan` as the spine, `reveal` per object, `tilt` on fine pointers.

### Split stage
- **Suits:** comparisons and transformations: before and after, two audiences, problem
  and fix.
- **Feels like:** watching two halves of one screen argue and then agree.
- **Forbids:** full-bleed anything before the resolve, centered copy, more than two
  columns.
- **Nav, hero, close:** no bar. The divider is the chrome and carries the labels. The
  close is the divider leaving the screen as the halves join.
- **Leans on:** `pin` with the divider driven by `--sc-p`, `reveal` per side.

### Rhythmic cutlist
- **Suits:** energy: music, sport, food and drink, fashion drops.
- **Feels like:** a fast edit cut to a beat.
- **Forbids:** any act over about 1.4 viewport heights, `data-sc-dwell` above 0.1, `pin`,
  spotlight and magnet, `parallax`.
- **Nav, hero, close:** a loud full-width bar. The hero is a hard cut. The close is a
  final hit, held.
- **Leans on:** `flow` with short staggers, `reveal` on nearly every section, hard
  `drift` changes.

## 2. The signature interaction

Every build gets one interaction that exists on that site and nowhere else. It is written
in the page script, driven by `--sc-p`, the pointer or engine events. The engine is not
edited for it.

**Counts:** behavior tied to this brand's content. A cocktail bar where the glass fills
as the reader scrolls the menu and empties when they scroll back. A roofing firm whose
section dividers are roof pitches that steepen with the storm footage. A tool whose demo
cursor follows the reader's own pointer through the real UI.

**Does not count:** a stock device with new settings (a spotlight in a new color, a
stronger tilt), a cursor replacement, particles, anything that would make sense pasted
onto an unrelated brand.

The test: describe it in one sentence without naming a device. If the sentence could be
about any other site, it is not a signature.

## 3. The fingerprint gate

The registry (`<workspace>/FINGERPRINTS.md`, seeded from `templates/FINGERPRINTS.md`)
holds one row per shipped build on six dimensions:

1. **Grammar**
2. **Nav:** what the chrome is and how it behaves.
3. **Hero device:** what the first screen does.
4. **Act shape:** act count, the order of device families, total length.
5. **Close:** how the page ends.
6. **Signature interaction**

The plan for a new build must differ from **every** row on at least four of the six,
checked row by row. The signature always differs, so three of the other five must too.
Changing grammar and colors alone will fail.

If the plan fails against any row, change the plan. Never edit, merge or delete a row to
make room. Superseded builds stay in the table because their shape is still taken.

Record the result in the report: for each row, which dimensions differ.

## 4. How far from minimal

Ask the owner (interview question 6) and let the answer set the aesthetic family:

| Family | Looks like |
|---|---|
| Quiet | generous space, one accent, restrained motion |
| Editorial | columns, rules, serif display, captions, folios |
| Dense | information-rich, small type, tables, many entry points |
| Playful | color, rounded forms, bounce in the pointer layer, jokes in copy |
| Retro | period type and texture done precisely, not as costume |
| Brutal | raw grid, system type, hard borders, honest HTML |
| Maximal | layered imagery, big type, many simultaneous moves |

Premium does not mean minimal. A maximal page can be premium if every layer is deliberate.
