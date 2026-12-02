/**
 * Two writing-pattern limits for articles, ported from the SlopMonster fork's
 * `tools/deslop.py` (`--profile analysis`). See the handover in the business
 * repo: slopmonster-fork/HANDOVER.md.
 *
 * Why these two and not the whole checker: four of five published articles
 * measured in November 2026 ran at 13–20 dashes and 5–8 negation-then-correction
 * sentences per 1,000 words, while none used a single catalogue word. The house
 * style already had an em-dash rule ("three per paragraph") and the habit held
 * anyway, so the limits are measured here rather than only stated in a prompt.
 *
 *   - **Dash density.** Em dashes and spaced en dashes across the whole text.
 *     An en dash inside a range (`2027–28`, `$309–$311 million`) is not one.
 *     Over 5 per 1,000 words, with at least 3 dashes, is over the limit.
 *   - **Negation then correction.** The three shapes in `CONTRASTS` below.
 *     The allowance is 1 per 1,000 words, rounded down for the text in hand, so
 *     a 900-word piece is allowed none and a 2,000-word piece two.
 *
 * Parity with deslop.py is a test, not a hope: `writing-patterns.test.ts` runs
 * the sample texts in `writing-patterns.parity.json`, whose expected numbers
 * were produced by the Python checker itself (`scripts/writing-patterns-parity.py`).
 * The regexes are character-for-character the Python ones. One known
 * difference: JavaScript's `\w` and `\b` are ASCII-only where Python's are
 * Unicode, so a match that hinges on an accented letter beside the pattern can
 * differ. The parity samples are English prose, which is what this publishes.
 *
 * A clean result does not mean an article is good. It means these two known
 * habits are within limits. Accuracy, sourcing and argument stay with the editor.
 *
 * Pure and dependency-free: it runs in the Studio (a browser bundle) and on the
 * server.
 */

/** Clive, 28 November 2026: one set of limits for every format. */
export const WRITING_PATTERN_LIMITS = {
  /** Dashes used as punctuation, per 1,000 words, before a text is dash-heavy. */
  dashesPer1000: 5,
  /** deslop.py only calls a text dash-heavy once it has at least this many. */
  minDashes: 3,
  /** Negation-then-correction sentences allowed per 1,000 words (rounded down). */
  contrastsPer1000: 1,
} as const

/** deslop.py `_fold`: one character in, one out. */
export function foldTypography(text: string): string {
  return text.replace(/‑/g, '-').replace(/ /g, ' ').replace(/’/g, "'")
}

/** deslop.py `_flatten` without the offset map: every run of whitespace becomes one space. */
function flatten(text: string): string {
  return text.replace(/\s+/g, ' ').trim()
}

/** deslop.py `word_count`: whitespace-separated tokens. */
export function countWords(text: string): number {
  const flat = flatten(text)
  return flat ? flat.split(' ').length : 0
}

/** An em dash, or an en dash with a space either side. */
const DASH = /—|(?<=\s)–(?=\s)/g

const IS_NOT =
  String.raw`\b(?:(?:is|are|was|were)\s+not\b|(?:is|are|was|were)n't\b)` +
  String.raw`(?!\s+(?:just|only|merely|simply)\b)`
const PRON = String.raw`(?:it|this|that|they|these|those)`
const IS = String.raw`(?:is|are|was|were)\b`

export type ContrastShape = 'not-x-it-is-y' | 'not-x-dash-it-is-y' | 'x-not-y'

/** deslop.py `CONTRASTS`, in the same order. */
const CONTRASTS: Array<{ shape: ContrastShape; pattern: RegExp; label: string }> = [
  {
    // "The cause is not demand alone. It is wafer physics."
    shape: 'not-x-it-is-y',
    pattern: new RegExp(IS_NOT + String.raw`[^.!?]{0,90}\.\s+` + PRON + String.raw`\s+` + IS, 'gi'),
    label: "negation then correction ('not X. It is Y')",
  },
  {
    // "It does not compete for chips. It competes for wafers."
    shape: 'not-x-it-is-y',
    pattern: new RegExp(
      String.raw`\b(?:does|do|did)(?:\s+not|n't)\s+(?:\w+ly\s+)?(\w{4,})\b[^.!?]{0,90}\.\s+` +
        PRON +
        String.raw`\s+\1\w*`,
      'gi',
    ),
    label: "negation then correction ('not X. It is Y')",
  },
  {
    // "not short of money — it is short of wafers", "not hypothetical; it is structural"
    shape: 'not-x-dash-it-is-y',
    pattern: new RegExp(IS_NOT + String.raw`[^.!?;—]{0,90}[;—]\s*` + PRON + String.raw`\s+` + IS, 'gi'),
    label: "negation then correction ('not X — it is Y')",
  },
  {
    // "an exposure metric, not a loss estimate". Set phrases are left alone.
    shape: 'x-not-y',
    pattern: new RegExp(
      String.raw`[,—]\s*not\s+(?!yet\b|least\b|only\b|to\s+mention\b|all\b|always\b` +
        String.raw`|necessarily\b|surprisingly\b|unlike\b|until\b|even\b)\w+`,
      'gi',
    ),
    label: "'X, not Y' contrast",
  },
]

/** deslop.py `_quoted_spans`: someone else's words are not scored. */
function quotedSpans(flat: string): Array<[number, number]> {
  const spans: Array<[number, number]> = []
  for (const re of [/“[^”]{1,400}”/g, /"[^"]{1,400}"/g]) {
    for (const m of flat.matchAll(re)) spans.push([m.index!, m.index! + m[0].length])
  }
  return spans
}

export type ContrastHit = { shape: ContrastShape; label: string; match: string }

export type WritingPatternReport = {
  words: number
  dashes: number
  dashesPer1000: number
  dashOver: boolean
  contrasts: ContrastHit[]
  contrastsPer1000: number
  /** Hits allowed for a text of this length. */
  contrastAllowance: number
  contrastOver: boolean
}

function per1000(n: number, words: number): number {
  return words ? Math.round((n * 1000 * 10) / words) / 10 : 0
}

/** Every negation-then-correction match in `text`, quoted passages skipped. */
export function findContrasts(text: string): ContrastHit[] {
  const flat = flatten(foldTypography(text))
  const quotes = quotedSpans(flat)
  const quoted = (start: number) => quotes.some(([a, b]) => a <= start && start < b)
  const hits: ContrastHit[] = []
  for (const { shape, pattern, label } of CONTRASTS) {
    for (const m of flat.matchAll(pattern)) {
      if (quoted(m.index!)) continue
      hits.push({ shape, label, match: m[0] })
    }
  }
  return hits
}

/**
 * Score `text` on the two limits. `contrastText` is what the contrast rule
 * reads, when it should differ from `text`: the Stone Truth line is exempt from
 * the contrast count (Clive, 28 November 2026) but still counts for words and
 * dashes. Omit it and both rules read `text`, which is what deslop.py does.
 */
export function analyseProse(text: string, contrastText: string = text): WritingPatternReport {
  const flat = flatten(foldTypography(text))
  const words = countWords(flat)
  const dashes = (flat.match(DASH) ?? []).length
  const dashOver =
    words > 0 &&
    dashes >= WRITING_PATTERN_LIMITS.minDashes &&
    (dashes * 1000) / words > WRITING_PATTERN_LIMITS.dashesPer1000
  const contrasts = findContrasts(contrastText)
  const contrastAllowance = Math.floor((WRITING_PATTERN_LIMITS.contrastsPer1000 * words) / 1000)
  return {
    words,
    dashes,
    dashesPer1000: per1000(dashes, words),
    dashOver,
    contrasts,
    contrastsPer1000: per1000(contrasts.length, words),
    contrastAllowance,
    contrastOver: contrasts.length > contrastAllowance,
  }
}

type PtSpan = { text?: string }
type PtBlock = { _type?: string; style?: string; listItem?: string; children?: PtSpan[] }

const STONE_TRUTH_LABEL = /^\s*(?:the\s+)?stone truth\s*:/i

function blockText(block: PtBlock): string {
  return Array.isArray(block.children) ? block.children.map((c) => c?.text ?? '').join('') : ''
}

/**
 * Portable Text body → the prose the rules read, plus the same prose without
 * the Stone Truth for the contrast rule.
 *
 * Shaped like deslop.py's `markdown_lines`, so a body scores the way its
 * markdown source would: a heading is ` . heading . `, and a list item or a
 * quotation opens with ` . `, which keeps a heading from running into the next
 * paragraph as one sentence. (Those dots count as words there too.)
 *
 * The Stone Truth is a paragraph labelled "Stone Truth:", or the closing
 * callout: the last text block of the body, when it is a blockquote. House
 * style gives the Stone Truth its own callout and puts it last in every format.
 */
export function portableTextToProse(body: unknown): { text: string; contrastText: string } {
  if (!Array.isArray(body)) return { text: '', contrastText: '' }
  const blocks = (body as PtBlock[]).filter((b) => b && b._type === 'block')
  const lines: string[] = []
  const contrastLines: string[] = []
  blocks.forEach((block, i) => {
    const raw = blockText(block)
    if (!raw.trim()) return
    const style = block.style ?? 'normal'
    const line = /^h[1-6]$/.test(style)
      ? ` . ${raw} . `
      : block.listItem || style === 'blockquote'
        ? ` . ${raw}`
        : raw
    lines.push(line)
    const isStoneTruth =
      STONE_TRUTH_LABEL.test(raw) || (i === blocks.length - 1 && style === 'blockquote')
    if (!isStoneTruth) contrastLines.push(line)
  })
  return { text: lines.join('\n'), contrastText: contrastLines.join('\n') }
}

/** Score a Portable Text article body. */
export function analyseArticleBody(body: unknown): WritingPatternReport {
  const { text, contrastText } = portableTextToProse(body)
  return analyseProse(text, contrastText)
}
