---
type: style
scope: global
canonical: true
updated: 2026-11-28
---

# House Style (canonical)

> **This file is the single source of truth.** The website repo consumes these
> rules via sync — it never edits them. After changing this file, run
> `sync-style.sh` (or update the submodule).

## Non-negotiables

- **UK English** spelling and idiom throughout.
- **Present tense** as the default for published content.
- Clive's voice — see `context/core/voice-dna.json`.

## Conventions

- First names after first introduction (guest/profile content).
- Close longer pieces with a notable quote where it fits naturally.
- **Headings & Rhythm**: Periods between short noun phrases in headlines (e.g., `AI. Policy. Power. Leadership.`). No rhetorical questions in headlines or subheads.
- **Sentence & Paragraph Length**: Short, punchy, declarative sentences. Keep paragraphs concise and focused.
- **Oxford Comma & Numerals**: [TODO — Oxford comma stance and numeral rules if you have preferences].
- **Abbreviations (Clive, 17 November 2026)**: The first time an abbreviation is used in the body of an article, write the full term followed by the abbreviation in round brackets, e.g. "high-bandwidth memory (HBM)". After that, the abbreviation alone may be used for the rest of the article. Only AI, EU, UK and US may appear unexpanded. Headlines, titles, slugs and SEO metadata may use the abbreviation alone.
- **Links & Citations**: Substantiate claims by linking to primary sources where possible. Cite retrieved work explicitly (e.g., note the source article when pulling from Pinecone). A claim with no source is an `[AUTHOR: source needed]` placeholder — never invent the figure, name, or quote.
- **Formatting**:
  - **Metadata stays out of the body (Clive, 28 November 2026).** A markdown article file opens with YAML front matter carrying `title:`, `subjectLine:` and `previewText:`, then the body, which starts with its first section. Never write the title as a heading, `Subject Line:`, `Preview Text:` or an `Article` heading in the body: the site shows the title itself, the subject line and preview text go to their own fields, and the publish check blocks any that reach the body. When a pass returns only the body (the voice edit), it returns the body alone, with no front matter.
  - **Links** carry words a reader can read. Never show a raw URL slug or path as link text.
  - The closing Stone Truth verdict gets its own callout (slim left-border, italicised accent). It comes **last, in every format**, Pulse included (Clive, 24 November 2026, ruling 6).
  - Bold text is used for emphasis; avoid over-formatting.
- **Variant mapping:** Use [[variant-map]] when translating draft variants
  into website `contentType` and `intelligenceTier` fields.

## What to avoid

- Hype, breathless framing, unearned superlatives (e.g. no exclamation marks, clickbait, or sensationalist framing).
- **Banned Words & Phrases**: "game-changer", "disruption", "game-changing", "revolutionary", "transformative", "cutting-edge", "next-generation", "best-in-class", "future-proof", "synergy", "leverage" (as verb), "actionable insights", "easy", "simple", "one-click", "cut through the noise", "AI is revolutionising X", "literally".
- **Artificial urgency and vague value claims**: Avoid "the clock is ticking", "act now before it is too late", "cut through complexity", "unlock", "empower", "seamless", and "full enforcement" unless the legal meaning is precise and sourced.
- **US Spellings**: Avoid US spellings (e.g., use *organisation*, *programme*, *optimise*).
- **Dashes (Clive, 28 November 2026)**: at most **5 dashes per 1,000 words** across the whole piece, counting em dashes (` — `, space-padded) and spaced en dashes. An en dash inside a range such as 2027–28 does not count. The limit replaces the old three-per-paragraph cap, which four of five measured articles met while running at 13 to 20 dashes per 1,000 words.
- **Negation then correction (Clive, 28 November 2026)**: at most **1 per 1,000 words**, in any of its three shapes: "The cause is not demand alone. It is wafer physics." / "not short of money — it is short of wafers" / "an exposure metric, not a loss estimate". One can sharpen a point; five to eight per 1,000 words is a tic. The Stone Truth line is exempt from this count. The same limits apply to every format.
- **How to get under either limit**: change the sentence shape. State the positive claim directly, split the sentence, or use a comma, colon or full stop. Vary the fix rather than swapping every dash for a comma. **Never remove an accuracy qualifier** ("our reading", "reportedly", "as at 19 November", a status label such as proposal or inference) to satisfy a limit.
- **Smart Quotes**: Always use smart quotes (`"`, `'`) for editorial polish.

## Operational language

Silicon & Stone is measured, forensic, and practical. Prefer verbs that describe
real analytical work:

`catalogue`, `classify`, `trace`, `map`, `evidence`, `monitor`, `compare`,
`stress-test`, `prepare`, `reassess`, `verify`, `identify`.

Use these verbs particularly in product pages, service descriptions, tool calls
to action, executive summaries, and Practical Move sections. The aim is not to
make the voice mechanical. It is to show what the reader can actually do next.

## Regulatory writing

- Separate fact, inference, and scenario. Label the status of a regulatory
  change explicitly: current law, political agreement, proposal, guidance, or
  inference.
- Use exact dates where dates materially affect a decision. Add a
  `Last reviewed` date to regulatory tools, product pages, and service pages.
- Link to primary sources where possible. Do not use a countdown as a
  substitute for analysis.
- Prefer calibrated formulations such as: "The timetable is moving. The
  evidence gap remains."
- Do not dilute the sober register, short declarative paragraphs, Stone Truth
  convention, Digital Realism, 3 x 2 methodology, or the "view from the edge"
  identity.

## Variant-specific rules

These global rules apply to all three variants. For length, structure, and
purpose of each, see:
- [[pulse]]
- [[briefing]]
- [[deep-dive]]
- [[variant-map]]

## Removing AI tells

These house rules take precedence, but a draft also needs the general
AI-register tics removed (hedging, rule-of-three, summarising kickers, empty
connectives, false balance, generality). See [[ai-tells]] for the full
detection-and-removal reference.
