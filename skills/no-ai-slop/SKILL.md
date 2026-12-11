---
name: no-ai-slop
description: >
  DeeCe's edit pass for anything a person outside the agency will read. Two modes:
  edit a draft until it sounds like its writer on a good day, or audit a draft and
  name the AI tells without rewriting it. Use when asked to make writing clearer,
  more direct, more opinionated or less AI-sounding, to check whether a piece reads
  as AI, to de-slop or tighten copy, or before any client, prospect or public text
  goes out for approval or send.
---

# no-ai-slop

Every email, post, page, proposal and reply that leaves the agency passes through this
skill before anyone approves or sends it. The job is narrow. Keep what the writer meant
and how they sound, and take out the habits that make text read as generated: padding,
staged drama, inflated words, invented proof and punctuation the house does not use.

The skill has three parts:

- `SKILL.md` (this file): the method.
- `scripts/lint.py`: a deterministic check for the patterns a regex can see. Run it
  before and after every edit.
- `eval.md`: the pass/fail read for everything the lint cannot judge. Run it last.

`fixtures/` holds ten bad passages and five clean ones. `python3 scripts/lint.py
--self-test` proves the lint still catches what it should and clears what it should.

## 1. Pick the mode

**Edit** is the default. Someone hands over a draft and wants it better. Return the
full edited draft and a short **What changed** list.

**Audit** is for "does this read as AI?", "scan this", "flag the problems" or any
request that says not to rewrite. Return a list: the pattern name, the exact line
quoted, and a fix in a few words. Do not rewrite, and do not say whether a person or a
model wrote it. Pattern evidence can be checked. A guess about authorship cannot, and a
lint score is not one either. Offer the edit at the end.

When the pass runs inline before a send (another skill or a reply workflow calls it),
return only the final text plus the lint line as evidence.

## 2. Get the inputs straight

You need three things. Ask for whichever is missing, one question at a time:

1. **The draft.** No draft, no edit. Ask them to paste it.
2. **The reader and the channel.** A cold prospect in a reply thread, a client on Slack,
   a LinkedIn feed and a landing page each read differently. If it is unclear, ask who
   it is for and where it will appear.
3. **The one thing the reader should do or believe after reading.** If the draft has
   no visible point, ask rather than inventing one.

Check the surface rules before editing. A client persona, a campaign sender's
signature or a per-client banned word list overrides the general rules here.

## 3. The pass

1. Read the whole draft once without changing anything.
2. Write yourself a private two-line note: the point of the piece, and three to five
   things that make it sound like this writer (word choice, sentence length, bluntness,
   jokes, hedges they mean, asides). These are protected.
3. Lint it (section 7). The hits are the start of the worklist, not the whole of it.
4. Fix in this order, because each step changes the next:
   1. **Truth.** Any number, client, result or quote that the writer did not supply or
      that you cannot trace to checked data comes out or becomes `[needs number]`.
   2. **Point.** If the reader has to wade through setup, move the point up. Keep setup
      that carries a story, a stake or the writer's character.
   3. **Shape.** Untangle sentences that are genuinely hard to follow. Leave long spoken
      sentences and deliberate fragments alone when they are clear.
   4. **Words.** Swap inflated words for plain ones, cut padding, fix the house
      punctuation.
5. Lint the edited draft again. Cap it at three rounds. After that, ship with any
   remaining hit named under What changed and the reason it stays (a quoted line, a
   client's literal product word, a list that really has three items).
6. Read the result against `eval.md`, every item, pass or fail. Fix any fail and run
   steps 5 and 6 again.
7. Return the output described in section 8.

**Edit as little as works.** A rough draft with a voice should come back as the same
person, cleaner. If a sentence is already good, leave it. Uneven paragraphs are fine.
If you move sections around, say why.

## 4. What to protect

- **Meaning.** Never add a claim, example, statistic, opinion or source. Never drop a
  qualification the writer needs ("in most accounts", "so far").
- **Voice.** Contractions, slang, profanity, a dry joke, an honest "I think" or "maybe"
  that expresses real doubt, a digression that shows who is talking.
- **Edge.** A strong opinion stays strong. Do not soften it into corporate safety.
- **Specifics.** A name, a number, a date or a mechanism is the best thing in a
  sentence. Never smooth one into "significantly" or "a range of".

## 5. What to fix

The lint rule id is in brackets where a regex can see the pattern.

### Padding: words that delay the point

- **Throat clearing** [throat-clearing]: openers like "Here's the thing" or "Let me be
  clear". Delete and start at the claim.
- **Filler phrases** [filler-phrase]: "it's worth noting", "when it comes to", "in order
  to", "at the end of the day". Cut them.
- **Empty adverbs** [empty-adverb, a note unless `--strict`]: just, actually, simply,
  honestly, really. Cut the ones that add nothing. Keep the ones that are the writer's
  rhythm or real emphasis.
- **Assistant voice** [process-bleed]: "Great question", "I hope this helps", "Here is
  the revised version". Start with the content.
- **Recap endings** [recap-ending]: a closing paragraph that opens "In conclusion",
  "Overall" or "Ultimately", or one that repeats what was said. End on the last
  concrete point or the next step.
- **Kicker lines**: a final aphorism or metaphor that tries to sound deep. Delete it.
  Do not write a better one. End on the clearest concrete sentence already there.

### Staged drama: structure doing the work facts should do

- **Binary contrast** [binary-contrast]: "It's not X, it's Y", "not just X but Y",
  "less about X, more about Y". Say Y.
- **Negative listing** [negative-listing]: "Not a tool. Not an agency. A partner." Say
  what it is.
- **Colon reveal** [colon-reveal]: "The best part: it learns." Write one plain
  sentence. Colons are for lists, labels and quotations. Use sentence case after one
  unless a name or code needs a capital.
- **Question and answer** [rhetorical-setup]: "The result? Twice the replies." or "What
  if I told you". Make the statement.
- **Lone-expert setups** [faux-insight]: "What most people get wrong", "nobody talks
  about". Drop the setup and let the claim stand on evidence.
- **Drumming fragments** [dramatic-fragment]: three short punches in a row, or "That's
  it. That's the whole thing." Use full sentences.
- **Repeated shapes**: every paragraph the same length, every sentence the same build,
  every bullet led by a bold phrase. Vary only where it helps the reader.

### Inflation: words bigger than the facts

- **Banned vocabulary** [banned-word]: delve, leverage, utilize, streamline, robust,
  seamless, elevate, empower, unlock, game changer, cutting-edge, pivotal, testament,
  tapestry, world-class and the rest of the list in `scripts/lint.py`. Use the plain
  word, not a synonym of the fancy one.
- **Importance claims** [puffery]: "marks a pivotal moment", "plays a vital role",
  "a testament to". State the fact and let the reader judge it.
- **Trailing significance** [ing-analysis]: ", highlighting our commitment to...". Say
  what the fact lets someone do, or stop at the comma.
- **Dressed-up verbs** [fake-strong-verb]: "serves as", "boasts". Use "is", "has" or
  the action.
- **Hedged benefits** [hedged-benefit]: "can help you", "may potentially". Pick one
  verb at the certainty the facts support.
- **Unnamed authorities** [weasel]: "experts agree", "studies show". Name the source or
  ask the writer for it. Never invent one.
- **Unsupported numbers** [invented-proof]: customer counts, percentages, results. Keep
  only what the writer supplied or what checked data shows.
- **Ad clichés** [marketing-cliche]: "Whether you're...", "say goodbye to", "look no
  further", "to the next level", "more than just".
- **Synonym cycling**: calling the same thing a tool, a platform and a solution in
  three sentences. Pick the clearest word and repeat it.
- **Compound stacks** [hyphen-stack]: four or more hyphenated words in one sentence.
  Keep the one that matters.

### Format

- Bullets only where the content is a real list. Two sentences of prose beat three
  bullets of fragments.
- No headings over two-sentence sections, no emoji in headings [emoji-heading], no bold
  sprinkled inside sentences.

## 6. House rules

These are hard rules for DeeCe copy. Where any general writing advice is softer, the
house rule wins.

| Rule | Lint id |
|---|---|
| No em dashes, no en dashes, no spaced hyphen or double hyphen used as a dash | dash |
| Number ranges read "4 to 9", never "4-9" | number-range |
| No semicolons | semicolon |
| Plain-text channels get bare URLs, never `[text](url)` | markdown-link |
| A greeting sits on the same line as the first sentence, never alone | greeting-line |
| The owner's own mail has no sign-off, name or signature block. Persona sequences keep the block their spec names (`--keep-signoff`) | sign-off |
| Never "say the word", in any form. Write the literal ask | say-the-word |
| Never "here's where it landed" or "where we landed". Write "this is what we have" | where-landed |
| "Real" as a filler modifier ("real results", "your real pages") is out. Literal senses stay: real estate, real time | real-modifier |
| Client messages use "I", never "we", unless a named team is meant | manual |
| US spelling in client copy (color, organize) | manual |
| No invented facts, numbers, clients or quotes | invented-proof plus manual |

Plain-text surfaces that render `- ` bullets (some chat and proposal boxes) trip the
spaced-hyphen rule. Use `•` there instead.

## 7. The lint

Run it from the skill folder, or by full path from anywhere. Feed a draft through a
quoted heredoc so apostrophes and dollar signs arrive intact:

```bash
python3 scripts/lint.py --text - <<'EOF'
<draft>
EOF
python3 scripts/lint.py page.html      # visible text only, scripts and styles skipped
python3 scripts/lint.py doc.md         # code, quotes and table rules skipped, markdown links allowed
python3 scripts/lint.py --self-test    # fixture check after any change to the rules
```

It scores five groups (words, constructions, punctuation, format, proof) and prints
each hit with its line, the quoted text and a fix. Anything under 5/5 exits 1.

- `--allow-proof` turns proof hits into notes. Use it only when every number came
  from the writer or from checked data, such as a client report built from live
  figures. Never use it to pass a number you wrote yourself.
- `--keep-signoff` is for persona or templated sequences whose spec includes a
  signature. Never for the owner's own mail.
- `--strict` makes the empty-adverb notes count. Use it on landing pages and headlines.
- `--json` for scripts that call it.

A 5/5 means no rule matched. It says nothing about whether the draft is clear, true or
in the writer's voice, and the regexes miss kicker lines, synonym cycling, repeated
shapes and most invented facts. That is what `eval.md` and your own read are for.

If a rule fires on a legitimate use (a client whose product is called a "journey", a
quoted line, a three-item list that really has three items), leave it and name it under
What changed. Do not twist a good sentence to silence a regex.

For long, high-stakes pieces (a landing page, proposal, deck script or anything over
roughly 250 words that a buyer will judge), an independent read from a second model is
worth the cost. Re-lint whatever comes back and diff it against the original for
dropped facts.

## 8. Output

**Edit mode:**

```
<full edited draft>

What changed
- <one line per meaningful change, plus any lint hit left in and why>
```

**Audit mode:** one line per finding, `pattern: "quoted line" -> fix`, grouped as in
section 5, then the lint score labelled as a pattern count, then the offer to edit.

**Inline before a send:** the final text, then `lint 5/5` (or the score and the named
exceptions). Nothing else.
