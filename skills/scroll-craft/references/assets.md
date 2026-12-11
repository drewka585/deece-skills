# Assets: art direction, footage, generation, encoding

The assets decide whether the page reads as premium or as generated. Spend on the peak,
reuse what the owner already has, and look at every frame before it goes on the page.

## How many

Count from the score table, not from ambition:

- One hero asset (clip or layered still).
- One asset for the peak, the best one on the page.
- One clip or still per remaining `scrub` or `reveal` act. Pin and flow acts often need
  none.
- Phone variants of each (portrait crop or clip).

A six-act page usually needs four to six source images and one or two clips.

## Art direction

Photographic is the default. Pick a look with the owner (Step 1, question 4) or write
one together. Each look below is a starting point, not a template.

| Look | Light and color | Suits |
|---|---|---|
| Low-key cinematic | one motivated light, deep shadows, warm practicals | hospitality, premium services, night |
| High-key editorial | bright, soft, white or pale ground, crisp product | wellness, retail, clean tech |
| Natural documentary | available light, real places, slight grain | trades, local services, founders |
| Hard-light graphic | sharp shadows, saturated flat color | food and drink, fashion, events |
| Macro texture | extreme close-ups of material and process | craft, manufacturing, materials |
| Architectural | lines, symmetry, overcast or blue-hour light | property, construction, design |
| Night | sodium and neon, wet surfaces, haze | nightlife, music, city brands |
| Technical drawing | line work, plan views, annotation | engineering, software, process |

On a light canvas, shoot or generate for it: high-key images, shadows that fall onto the
page color, no black letterboxing.

Composition per shot: leave negative space where the copy will sit (lead, trail or
center, matching the act's anchor), keep the subject off the exact center unless the
grammar wants symmetry, and keep the horizon level across consecutive shots.

## The style block

Write one paragraph that fixes lens, light, color grade, materials, time of day and what
is never in frame. Paste it unchanged at the top of every prompt. Paraphrasing it per
prompt is how six images stop looking like one shoot.

Example: *35mm lens at eye height, soft window light from the left, warm neutral grade
with lifted blacks, matte surfaces, late afternoon, no people's faces, no text, no logos
except the supplied product.*

## The owner's own footage and photos

Always first. They are free, true and nobody else has them.

1. Measure the clip's levels (`ffprobe` or a waveform). Phone footage is often flat.
2. Grade: expand levels, a small saturation lift, match white balance across clips.
3. Trim to the 3 to 8 seconds that carry the act, keep the camera moving one way.
4. Encode with `scripts/encode.sh` (below).

Faces of real staff and customers need their permission. Never put an AI-generated person
where a reader would take them for a real customer or employee.

## Generating stills and clips

Route every generation through the `generate` skill. It picks the cheapest capable model,
quotes the cost before any paid video run and logs the prompt and model next to each
output.

- Stills first, then animate the approved still into a clip (image to video). Judging a
  still is cheap, judging a clip is not.
- Ask for the camera move in plain terms: slow push in, lateral track left, crane down,
  orbit right. One move per clip.
- Never ask a model to render words. Text is always real markup on top.
- Pass the brand's real product shot as a reference image wherever the product appears.
- For a loop, give the clip the same start and end frame.
- Look at every output. Hands, edges, lettering, physics, extra limbs. Reroll freely.

### Chained clips (continuous world only)

Consecutive legs must meet on a shared frame:

1. Generate leg one.
2. Extract its last frame (`ffmpeg -sseof -0.05 -i leg1.mp4 -frames:v 1 leg1-last.png`).
3. Use that frame as the start image of leg two, and so on.
4. Extract each leg's first frame as its poster.

Expect to reroll legs whose motion direction or speed breaks the flight.

## Encoding

```bash
bash scripts/encode.sh in.mp4 assets/03.mp4            # desktop 1080p, keyframe every 8 frames, crf 20
bash scripts/encode.sh in.mp4 assets/03-m.mp4 mobile   # phone 720p, keyframe every 4 frames, crf 24
bash scripts/encode.sh in.mp4 assets/03.mp4 desktop 23 # grainy footage: raise crf to 22 or 23
```

Dense keyframes make seeking instant at the cost of file size. Grain, smoke, water and
particles cost the most at dense keyframes, so raise crf for those. Audio is always
removed. Aim for under 3 MB per desktop clip and under 1.5 MB per phone clip.

Posters and stills: WebP or AVIF at the display size, quality 75 to 82.

## Phones

Phones get their own assets, not the desktop frame squeezed:

- Portrait or 4:5 crops with the subject placed for the phone's copy position.
- Portrait clips through `data-sc-src-mobile`, or a center crop encoded at 720p.
- Fewer layers in a layered hero, and wider tap targets on anything interactive.
