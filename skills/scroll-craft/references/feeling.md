# Feeling: the curve, the peak and the feel check

Energy (how loud an act is) and feeling (what it does to the reader) are different axes.
A quiet act on a loud page can be the most affecting moment of the page. Plan both, but
plan feeling first, because devices chosen before the feeling are devices looking for a
reason.

## 1. The feeling curve

One line per act, written in BRIEF.md before the score table:

```
Act  Feeling        Caused by
1    recognition    their own street at 7am, moving under their hand
2    unease         the number on the invoice assembling word by word
3    relief         the wipe to the finished job
4    confidence     three real jobs, each with the owner's own photo
5    resolve        the page stops moving and the action answers the pointer
```

Rules:

- The cause is something on screen, not an adjective.
- Two adjacent acts with the same feeling means one is filler. Cut or merge it now,
  before assets exist.
- The curve should move. A page that is tense throughout is as flat as one that is calm
  throughout.

### Example: a local landscaping firm
```
1  envy          a neighbour's garden at golden hour, camera drifting in
2  frustration   their own patchy lawn, held still, one line at a time
3  possibility   a split screen, before on the left, after on the right
4  trust         the crew's real photos, names and years on the job
5  ease          a calendar that answers hover with real open slots
```
The peak is act 3. It gets the largest span and the only paid clip on the page.

### Example: a developer tool
```
1  curiosity     a terminal that is already running something
2  recognition   the error they saw this morning, typed out live
3  delight       the fix applied in one command, the red turning green
4  confidence    real latency figures counting up once
5  momentum      the install command, copyable, under the pointer
```

## 2. The peak

One moment the reader will describe later. Write it in BRIEF.md as the sentence they would
say to a friend ("the roof lifts off and you see the whole crew working"), plus the act it
lives in.

The peak gets:

- the largest scroll span on the page, by a visible margin,
- the best asset (the paid clip, the hero photograph),
- a quieter act immediately before it, so it lands by contrast.

No peak, or three things competing to be the peak, is a ship blocker.

## 3. The tell-someone sentence

Complete "It's the site where ___" with an experience, not a device. "It's the site where
you build your own cocktail by scrolling the menu" passes. "It's the site with scroll-driven
video" fails, because that describes a technique a thousand sites share.

## 4. Inside it, not watching it

The reader should feel the page responding to them. Ways to get there:

- Tie motion to their input (scroll, pointer) rather than to time. Autoplay makes them an
  audience.
- Let something wait for them: a stage that holds until they push, a line that finishes
  only when they reach it.
- Show their world before the brand's: their street, their desk, their problem.
- Use the second person sparingly in copy and concretely in imagery.

## 5. Pacing

- Long spans feel slow and deliberate, short spans feel urgent. Use both.
- Silence (an act with nothing changing) is a device only when it is deliberate, short and
  placed before the peak. Mark it with `data-sc-silence` on the act and list it in
  BRIEF.md so the harness's dead-scroll check is read correctly.
- The close holds. The last screen is what the reader carries away, so it resolves and stays
  rather than fading into a footer.

## 6. The feel check (part of Step 5)

1. Scroll the finished page from the top without looking at BRIEF.md.
2. Write one word per act for what you actually felt.
3. Open BRIEF.md and compare your words with the intended curve, act by act.
4. Where they differ, the page is wrong, not the brief. Change the act (span, device, asset,
   copy) and check again.
5. Confirm on the contact sheet that the peak is the biggest visual change and has the most
   scroll room, and that the final screen resolves.

Put the comparison and what changed in the report.
