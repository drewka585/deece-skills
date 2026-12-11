#!/usr/bin/env python3
"""House lint for human-facing writing. Deterministic: regex rules, no model call.

    python3 lint.py --text - <<'EOF'          # a draft on stdin (quoted heredoc keeps apostrophes)
    ...
    EOF
    python3 lint.py --text "one line to check"
    python3 lint.py page.html                  # visible text of a built page
    python3 lint.py notes.md                   # a markdown doc, code and quote blocks skipped
    python3 lint.py --self-test                # run the fixture set in ../fixtures

Findings fall into five groups: words, constructions, punctuation, format, proof. The score is
the number of groups with no finding, out of 5. Anything under 5 exits 1, and empty input exits 2.

    --allow-proof    numbers came from the owner or from checked data. Proof hits print as notes.
    --keep-signoff   a templated or persona sequence whose spec requires a signature block.
    --strict         also fail on the often-empty adverbs, which otherwise print as notes.
    --json           machine-readable output.
    --house          accepted and ignored. The house rules are always on.

A clean score means no rule matched. It does not mean the draft is clear, true or in the
writer's voice. The eval.md read still happens after this.
"""
from __future__ import annotations

import argparse
import html
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
FIXTURES = HERE.parent / "fixtures"
GROUPS = ("words", "constructions", "punctuation", "format", "proof")

I = re.I
M = re.I | re.M


def words(*items: str) -> str:
    """Alternation of phrases with flexible spacing and hyphens, as whole words."""
    alts = []
    for w in items:
        w = re.escape(w).replace(r"\ ", r"[\s-]+").replace(r"\-", r"[\s-]?")
        alts.append(w)
    return r"(?<![\w-])(?:" + "|".join(alts) + r")(?![\w-])"


def stems(*items: str) -> str:
    """Words matched with their common inflections: leverage, leverages, leveraged, leveraging."""
    alts = []
    for w in items:
        base = w[:-1] if w.endswith("e") else w
        alts.append(re.escape(base) + r"(?:e|es|ed|ing|s|d|ment|ments|ly)?")
    return r"(?<![\w-])(?:" + "|".join(alts) + r")(?![\w-])"


# (id, group, pattern, flags, fix hint)
RULES = [
    # ---- words
    ("banned-word", "words", stems(
        "delve", "foster", "leverage", "utilize", "utilise", "facilitate", "empower", "streamline",
        "supercharge", "harness", "elevate", "embark", "revolutionize", "revolutionise", "unleash",
        "showcase", "turbocharge"), I,
     "use the plain verb: use, help, cut, show, start"),
    ("banned-word", "words", words(
        "robust", "cutting-edge", "state-of-the-art", "paradigm shift", "game changer", "game-changing",
        "tapestry", "realm", "beacon", "multifaceted", "meticulous", "intricate", "paramount",
        "transformative", "ever-evolving", "seamless", "seamlessly", "synergy", "synergies", "holistic",
        "testament", "unparalleled", "pivotal", "world-class", "best-in-class", "next-level", "myriad",
        "plethora", "unlock the power", "this is huge", "this changes everything", "secret sauce",
        "level up", "buckle up"), I,
     "say what it does, with a number or a name if there is one"),
    ("say-the-word", "words", r"\bsay the word\b", I,
     "write the literal ask: 'tell me if you want X', or cut the line"),
    ("where-landed", "words", r"\b(?:here(?:'s| is) )?where (?:we|it|this|things) (?:landed|netted out|ended up)\b|\bwhere we landed\b", I,
     "write the plain version: 'this is what we have'"),
    ("real-modifier", "words",
     r"\breal\s+(?!estate\b|time\b|-time\b|world\b|and\b|or\b|but\b|to\b|for\b|if\b|in\b|on\b|at\b|as\b|so\b|than\b|too\b|enough\b|now\b|quick\b|fast\b)(?=[a-z])", 0,
     "drop 'real' or use the exact word: live, working, paid, signed in"),
    ("filler-phrase", "words", words(
        "in order to", "going forward", "needless to say", "with regard to", "in terms of", "the truth is",
        "the reality is", "when it comes to", "at its core", "in this article", "it is worth noting",
        "it's worth noting", "it is important to note", "it's important to note", "in the world of",
        "in the age of", "in today's fast-paced", "in today's world", "at the end of the day", "deep dive",
        "dive in", "let's dive in"), I,
     "cut the phrase and start at the point"),

    # ---- constructions
    ("binary-contrast", "constructions",
     r"\bnot (?:just|only|merely|simply)\b[^.?!\n]{0,80}?\b(?:but|it's|it is|they're|we're)\b"
     r"|\b(?:it|this|that)(?:'s| is| was) not (?:about )?[^.?!\n]{1,60}?[,.;:—–-]+\s*(?:it|this|that)(?:'s| is| was)\b"
     r"|\b(?:isn't|aren't|wasn't) (?:about )?[^.?!\n]{1,60}?[,.;:—–-]+\s*(?:it|this|that)(?:'s| is| was)\b"
     r"|\bless about\b[^.?!\n]{1,60}\bmore about\b", I,
     "state the second half directly"),
    ("throat-clearing", "constructions", words(
        "let me be clear", "make no mistake", "here's the thing", "the bottom line is", "here is the thing",
        "full disclosure", "i'll be honest", "here's the deal", "let's be honest", "here's what i mean",
        "the uncomfortable truth"), I,
     "cut the opener and state the point"),
    ("faux-insight", "constructions",
     r"\bthe part (?:most people|everyone|nobody|no one)\b|\bwhat (?:most people|everyone) (?:gets? wrong|misses)\b"
     r"|\bhere's what (?:nobody|no one) tells you\b|\b(?:nobody|no one) talks about\b|\bmost people don't realize\b", I,
     "drop the setup and let the claim stand"),
    ("rhetorical-setup", "constructions",
     r"\bwhat if i told you\b|\bthink about it:|\bplot twist\b|\bguess what\b|\bhere's the kicker\b"
     r"|(?:^|[.!]\s+)(?:the|so what's the|what's the)\s[\w' ]{2,40}\?\s+[A-Z][\w'-]*(?:\s[\w'-]+){0,2}[.!]", M,
     "make the point without the question and answer"),
    ("colon-reveal", "constructions",
     r"(?:^|[.!?]\s+)(?:the|my|our|your|one|here's the)\b[^.:!?\n]{0,50}:\s+(?:a|an|the|it|they|we|you|this|that)\b[^.\n]{3,}", M,
     "write it as one plain sentence; keep colons for lists, labels and quotes"),
    ("ing-analysis", "constructions",
     r",\s+(?:highlighting|underscoring|reflecting|showcasing|emphasi[sz]ing|signal(?:l)?ing|demonstrating|"
     r"illustrating|cementing|solidifying|reinforcing|marking)\b", I,
     "say what the fact lets someone do, or end the sentence at the comma"),
    ("puffery", "constructions",
     r"\bstands? as a\b|\ba testament to\b|\b(?:marks?|marked|marking) a (?:pivotal|significant|major|new|key|historic) "
     r"(?:moment|milestone|chapter|shift|step)\b|\bplays? an? (?:vital|crucial|key|pivotal|significant|important) role\b"
     r"|\bsolidif(?:y|ies|ied) (?:its|their|our|his|her) position\b|\bunderscores? (?:its|the|their) (?:significance|importance)\b", I,
     "state the fact and let the reader weigh it"),
    ("weasel", "constructions",
     r"\bexperts (?:agree|say|believe|suggest)\b|\bindustry (?:reports|experts|data) (?:suggest|show|say)s?\b"
     r"|\bmany (?:argue|believe|say)\b|\bwidely (?:regarded|considered|seen)\b|\bstudies (?:show|suggest|have shown)\b"
     r"|\bresearch (?:shows|suggests)\b", I,
     "name the source, or ask the writer for one"),
    ("fake-strong-verb", "constructions", r"\b(?:serves?|served|serving) as (?:a|an|the)\b|\bboasts?\b|\bfunctions as (?:a|an)\b", I,
     "use 'is' or 'has', or say what it does"),
    ("negative-listing", "constructions", r"(?:^|[.!?]\s+)Not (?:a |an |the )?[\w' -]{1,30}\.\s+Not\b", M,
     "say the one thing it is"),
    ("dramatic-fragment", "constructions",
     r"\bthat's (?:it|all|the whole thing)\.\s+that's\b|\b(?:and that's|that's) the whole (?:thing|point)\b", I,
     "use complete sentences, end on the concrete point"),
    ("recap-ending", "constructions",
     r"(?:^|\n\s*\n)\s*(?:in conclusion|in summary|to sum up|all in all|ultimately|overall|to wrap up)\b[^\n]*\s*\Z", I,
     "cut the recap and end on the last concrete point or next action"),
    ("marketing-cliche", "constructions",
     r"\bwhether you're\b|\bthat's where [\w' ]{1,30} comes? in\b|\bsay goodbye to\b|\bimagine (?:a|an|if|being|having)\b"
     r"|\bmore than just\b|\blook no further\b|\bready to (?:get started|take)\b|\bto the next level\b|\bwe've got you covered\b", I,
     "cut it, or replace with the specific claim"),
    ("hedged-benefit", "constructions",
     r"\b(?:can|may|could|might|will) help (?:you )?(?:to )?\w+|\bhelps you (?:to )?\w+|\b(?:may|could|might) potentially\b"
     r"|\bpotentially\b|\bmight possibly\b", I,
     "use one verb at the certainty the facts support"),
    ("process-bleed", "constructions",
     r"\bgreat question\b|\bi hope this helps\b|\bas an ai\b|\bi've (?:analyzed|analyzed|reviewed|structured|prepared) "
     r"(?:your|the following)\b|\bhere is (?:a|the) (?:revised|refined|polished|improved) (?:version|draft)\b"
     r"|^(?:certainly|absolutely|of course)[!,]", M,
     "cut the assistant voice and start with the content"),

    # ---- punctuation
    ("dash", "punctuation", r"[—–]|(?<=\w) - (?=\w)|(?<=\w)--(?=\w)|(?<=\w) -- (?=\w)", 0,
     "use a period or a comma; ranges read '4 to 9'"),
    ("number-range", "punctuation", r"(?<![\d./:-])\d{1,3}\s?-\s?\d{1,3}(?![\d./:-])", 0,
     "write ranges as '4 to 9'"),
    ("semicolon", "punctuation", r";", 0, "split into two sentences or use a comma"),

    # ---- format
    ("markdown-link", "format", r"\[[^\]\n]+\]\((?:https?://|mailto:|/)[^)\s]+\)", 0,
     "paste the bare URL"),
    ("emoji-heading", "format", r"^#{1,6} [^\n]*[\U0001F300-\U0001FAFF☀-➿]", M,
     "plain words in headings"),

    # ---- proof
    ("invented-proof", "proof",
     r"\b\d[\d,.]*\+?\s*(?:k\s+)?(?:happy |satisfied |active |paying )?(?:clients|customers|users|members|businesses|"
     r"companies|brands|agencies|founders|students|subscribers|downloads|reviews|testimonials|leads|calls|meetings|"
     r"sign-?ups|installs|teams)\b"
     r"|\b\d[\d.]*\s?%\s*(?:of (?:them|our|clients|customers|users)|(?:more|increase|boost|lift|growth|reply rate|"
     r"open rate|conversion|faster|higher|renewed|retention))", I,
     "only numbers the owner supplied or that were checked; mark gaps [needs number]"),
]

ADVERBS = words("just", "literally", "honestly", "simply", "actually", "truly", "fundamentally", "importantly",
                "crucially", "inherently", "inevitably", "basically", "really", "very")

GREETING = re.compile(r"^(?:hello|hey|hi|greetings|dear|good (?:evening|morning|afternoon))\b[^.!?\n]{0,40}[,!:]?\s*$", I)
SIGNOFF = re.compile(r"^(?:best|best regards|kind regards|warm regards|regards|thanks|thank you|thanks again|many thanks|cheers|"
                     r"sincerely|talk soon|warmly|all the best|speak soon)[,!.]?\s*$", I)
URL = re.compile(r"(?:https?://|www\.)\S+|\S+@\S+\.\w+")
HYPHENATED = re.compile(r"\b[A-Za-z]+(?:-[A-Za-z]+)+\b")
SENTENCE = re.compile(r"[^.!?\n]+[.!?]?")


# ---------------------------------------------------------------- input

def visible_html(src: str) -> str:
    src = re.sub(r"(?is)<(script|style|noscript|template|svg)\b.*?</\1>", " ", src)
    src = re.sub(r"(?is)<!--.*?-->", " ", src)
    src = re.sub(r"(?i)<(?:br|/p|/div|/li|/h[1-6]|/section|/article|/header|/footer|/td|/tr|/blockquote)\s*/?>", "\n", src)
    src = re.sub(r"(?s)<[^>]+>", " ", src)
    src = html.unescape(src)
    return "\n".join(re.sub(r"[ \t]+", " ", l).strip() for l in src.splitlines() if l.strip())


def markdown_prose(src: str) -> str:
    src = re.sub(r"(?ms)^```.*?^```\s*$", "", src)
    src = re.sub(r"`[^`\n]*`", "", src)
    src = re.sub(r"(?m)^>.*$", "", src)                       # quoted specimens
    src = re.sub(r"(?m)^\s*\|?\s*:?-{3,}.*$", "", src)        # table rules
    src = re.sub(r"(?m)^\s*[-*+] ", "", src)                  # list bullets are not dashes
    return src


def load(args) -> tuple[str, str]:
    if args.text is not None:
        text = sys.stdin.read() if args.text == "-" else args.text
        return text, "text"
    p = Path(args.path)
    raw = p.read_text(errors="ignore")
    if p.suffix.lower() in {".html", ".htm"}:
        return visible_html(raw), "html"
    if p.suffix.lower() in {".md", ".markdown"}:
        return markdown_prose(raw), "md"
    return raw, "text"


# ---------------------------------------------------------------- checks

def line_of(text: str, pos: int) -> int:
    return text.count("\n", 0, pos) + 1


def snippet(text: str, a: int, b: int) -> str:
    s = text[max(0, a - 30):min(len(text), b + 30)].replace("\n", " ")
    return re.sub(r"\s+", " ", s).strip()


def lint(text: str, mode: str = "text", allow_proof=False, keep_signoff=False, strict=False):
    findings, notes = [], []
    body = URL.sub(lambda m: "u" * len(m.group(0)), text)   # same length, so positions hold

    def add(rule, group, a, b, fix, as_note=False):
        item = {"rule": rule, "group": group, "line": line_of(text, a), "text": snippet(text, a, b), "fix": fix}
        (notes if as_note else findings).append(item)

    for rule, group, pat, flags, fix in RULES:
        if rule == "markdown-link" and mode == "md":
            continue
        src = text if rule == "markdown-link" else body
        for m in re.finditer(pat, src, flags):
            add(rule, group, m.start(), m.end(), fix, as_note=(group == "proof" and allow_proof))

    for m in re.finditer(ADVERBS, body, I):
        add("empty-adverb", "words", m.start(), m.end(), "cut it unless it carries emphasis or the writer's rhythm",
            as_note=not strict)

    for sm in SENTENCE.finditer(body):
        hy = [h for h in HYPHENATED.findall(sm.group(0)) if not h.lower().startswith(("e-mail", "follow-up"))]
        if len(hy) >= 4:
            add("hyphen-stack", "constructions", sm.start(), sm.end(), "break the stack, keep the one compound that matters")

    lines = text.splitlines()
    nonblank = [(i, l.strip()) for i, l in enumerate(lines) if l.strip()]
    if mode == "text" and nonblank:
        i, first = nonblank[0]
        if GREETING.match(first) and len(nonblank) > 1:
            pos = sum(len(l) + 1 for l in lines[:i])
            add("greeting-line", "format", pos, pos + len(first), "fuse the greeting to the first sentence on one line")
        if not keep_signoff:
            for i, l in nonblank[-3:]:
                if SIGNOFF.match(l):
                    pos = sum(len(x) + 1 for x in lines[:i])
                    add("sign-off", "format", pos, pos + len(l), "end on the last sentence, no sign-off or signature")
                    break

    # fragment stack: three short sentences in a row reads as drumming
    sents = [(s.start(), s.end(), s.group(0).strip()) for s in SENTENCE.finditer(body) if s.group(0).strip()]
    run = []
    for a, b, s in sents:
        if len(s.split()) <= 3 and s[-1:] in ".!":
            run.append((a, b))
            if len(run) == 3:
                add("dramatic-fragment", "constructions", run[0][0], run[-1][1], "use complete sentences")
        else:
            run = []

    findings.sort(key=lambda f: (f["line"], f["rule"]))
    failed = {f["group"] for f in findings}
    score = sum(1 for g in GROUPS if g not in failed)
    return {"score": score, "findings": findings, "notes": notes, "words": len(text.split())}


def report(res, out=sys.stdout):
    print(f"{res['words']} words checked", file=out)
    for g in GROUPS:
        hits = [f for f in res["findings"] if f["group"] == g]
        if hits:
            print(f"\n  {g}", file=out)
            for f in hits:
                print(f"    L{f['line']} {f['rule']}: \"{f['text']}\"  -> {f['fix']}", file=out)
    if res["notes"]:
        print("\n  notes (not scored)", file=out)
        for f in res["notes"][:12]:
            print(f"    L{f['line']} {f['rule']}: \"{f['text']}\"", file=out)
    print(f"\n  score {res['score']}/5  {'clean' if res['score'] == 5 else 'fix and re-run'}", file=out)


# ---------------------------------------------------------------- self-test

def self_test() -> int:
    spec = json.loads((FIXTURES / "expected.json").read_text())
    ok = True
    for name, expected in spec["bad"].items():
        res = lint((FIXTURES / "bad" / name).read_text())
        fired = {f["rule"] for f in res["findings"]}
        missing = [r for r in expected if r not in fired]
        good = res["score"] < 5 and not missing
        ok &= good
        print(f"  {'PASS' if good else 'FAIL'}  bad/{name:24} score {res['score']}/5"
              + (f"  missing: {', '.join(missing)}" if missing else ""))
    for name in spec["clean"]:
        res = lint((FIXTURES / "clean" / name).read_text())
        good = res["score"] == 5
        ok &= good
        extra = ", ".join(sorted({f["rule"] for f in res["findings"]}))
        print(f"  {'PASS' if good else 'FAIL'}  clean/{name:22} score {res['score']}/5" + (f"  flagged: {extra}" if extra else ""))
    print(f"\n{len(spec['bad'])} bad, {len(spec['clean'])} clean: {'all pass' if ok else 'FAILURES'}")
    return 0 if ok else 1


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("path", nargs="?")
    ap.add_argument("--text")
    ap.add_argument("--allow-proof", action="store_true")
    ap.add_argument("--keep-signoff", action="store_true")
    ap.add_argument("--strict", action="store_true")
    ap.add_argument("--json", action="store_true")
    ap.add_argument("--house", action="store_true", help=argparse.SUPPRESS)
    ap.add_argument("--self-test", action="store_true")
    args = ap.parse_args()
    if args.self_test:
        return self_test()
    if args.text is None and not args.path:
        ap.error("give a file path or --text")
    text, mode = load(args)
    if not text.strip():
        print("empty input, nothing to check", file=sys.stderr)
        return 2
    res = lint(text, mode, args.allow_proof, args.keep_signoff, args.strict)
    if args.json:
        print(json.dumps(res, indent=2))
    else:
        report(res)
    return 0 if res["score"] == 5 else 1


if __name__ == "__main__":
    sys.exit(main())
