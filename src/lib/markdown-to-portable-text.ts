import crypto from 'crypto'
import { normaliseForMatch } from './article-scaffolding'

function key() {
  return crypto.randomUUID().slice(0, 8)
}

function span(text: string, marks: string[] = []) {
  return { _type: 'span', _key: key(), text, marks }
}

// Authoring furniture: a markdown article file used to open with
// `# Title` → `**Subject Line:**` → `**Preview Text:**` → `## Article`
// (.agent/rules/style/house-style.md before 28 November 2026). That furniture
// addresses the newsletter, not the reader: the page renders the title itself,
// and the subject line and preview text belong in their own Sanity fields. Since
// 28 November house style puts them in YAML front matter instead; this reads
// both forms, so older files and a model that keeps the old habit still land
// their values in the right fields and nothing in the body.
//
// Anywhere in the body, not only at its head (Clive, 28 November 2026). The old
// head-only strip stopped at the first line it did not recognise, and on the
// BIS Briefing that was a headline differing from the title by one mark — so
// all four pieces of furniture went live. The page, the publish preflight and
// the write guard share the same judgement in src/lib/article-scaffolding.ts.
const PREAMBLE_META = /^\s*(?:\*\*)?\s*(subject line|preview text)\s*(?:\*\*)?\s*:\s*(?:\*\*)?\s*(.*)$/i
const HEADING = /^\s{0,3}#{1,6}\s+(.*?)\s*#*\s*$/
const BOLD_ONLY = /^\s*\*\*(.+?)\*\*\s*$/

const FRONT_MATTER_KEYS: Record<string, keyof Omit<AuthoringFurniture, 'body'>> = {
  title: 'title',
  subjectline: 'subjectLine',
  subject_line: 'subjectLine',
  'subject line': 'subjectLine',
  previewtext: 'previewText',
  preview_text: 'previewText',
  'preview text': 'previewText',
}

export type AuthoringFurniture = {
  /** The markdown with every piece of furniture removed. */
  body: string
  title?: string
  subjectLine?: string
  previewText?: string
}

function unquote(value: string): string {
  const v = value.trim()
  return /^(["'“‘]).*(["'”’])$/.test(v) ? v.slice(1, -1).trim() : v
}

function cleanValue(value: string): string {
  return unquote(value.replace(/\*\*/g, '').trim())
}

/**
 * Leading YAML front matter, when it carries at least one furniture key. A
 * leading `---` without one is a horizontal rule, and is left alone.
 */
function readFrontMatter(lines: string[]): { end: number; values: Omit<AuthoringFurniture, 'body'> } | null {
  let first = 0
  while (first < lines.length && lines[first].trim() === '') first++
  if (lines[first]?.trim() !== '---') return null
  const close = lines.findIndex((line, i) => i > first && line.trim() === '---')
  if (close === -1) return null
  const values: Omit<AuthoringFurniture, 'body'> = {}
  let known = false
  for (const line of lines.slice(first + 1, close)) {
    const m = line.match(/^\s*([A-Za-z_ ]+?)\s*:\s*(.*)$/)
    const field = m ? FRONT_MATTER_KEYS[m[1].toLowerCase()] : undefined
    if (!m || !field) continue
    known = true
    const value = cleanValue(m[2])
    if (value && !values[field]) values[field] = value
  }
  return known ? { end: close + 1, values } : null
}

function normaliseHeading(value: string): string {
  return normaliseForMatch(value.replace(/[*_`]/g, ''))
}

/**
 * Split an authored markdown article into its body and its furniture.
 *
 * Removed wherever it appears: front matter, `Subject Line:` and
 * `Preview Text:` lines (bold or not), a heading or bold line reading
 * "Article", and a heading, bold line or one-line paragraph that repeats the
 * title (compared on its words, so punctuation differences do not save it).
 * The first value of each field wins; front matter beats an in-body line.
 */
export function extractAuthoringFurniture(markdown: string, title?: string): AuthoringFurniture {
  if (!markdown) return { body: markdown }

  let lines = markdown.split('\n')
  const front = readFrontMatter(lines)
  const found: Omit<AuthoringFurniture, 'body'> = { ...(front?.values ?? {}) }
  if (front) lines = lines.slice(front.end)

  const wantedTitle = normaliseHeading(title || found.title || '')
  let removed = Boolean(front)
  const kept: string[] = []

  lines.forEach((line, i) => {
    const meta = line.match(PREAMBLE_META)
    if (meta) {
      const field = meta[1].toLowerCase() === 'subject line' ? 'subjectLine' : 'previewText'
      const value = cleanValue(meta[2])
      if (value && !found[field]) found[field] = value
      removed = true
      return
    }

    const heading = line.match(HEADING)?.[1] ?? line.match(BOLD_ONLY)?.[1]
    const loneLine =
      line.trim() !== '' &&
      (lines[i - 1] ?? '').trim() === '' &&
      (lines[i + 1] ?? '').trim() === ''
    const candidate = heading ?? (loneLine ? line : undefined)
    if (candidate !== undefined) {
      const norm = normaliseHeading(candidate)
      if ((heading !== undefined && norm === 'article') || (wantedTitle && norm === wantedTitle)) {
        removed = true
        return
      }
    }

    kept.push(line)
  })

  if (!removed) return { body: markdown, ...found }

  const body = kept
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/^(?:[ \t]*\n)+/, '')
  return { body, ...found }
}

/** The body alone. Kept for the callers that want only that. */
export function stripAuthoringPreamble(markdown: string, title?: string): string {
  return extractAuthoringFurniture(markdown, title).body
}

export function markdownToPortableText(markdown: string): unknown[] {
  const blocks: unknown[] = []
  const lines = markdown.split('\n')
  let currentParagraph: string[] = []
  let currentQuote: string[] = []

  const flushParagraph = () => {
    if (currentParagraph.length === 0) return
    const text = currentParagraph.join(' ').trim()
    if (text) {
      const { children, markDefs } = parseInlineMarkdown(text)
      blocks.push({ _type: 'block', _key: key(), style: 'normal', markDefs, children })
    }
    currentParagraph = []
  }

  const flushQuote = () => {
    if (currentQuote.length === 0) return
    const text = currentQuote.join(' ').trim()
    if (text) {
      const { children, markDefs } = parseInlineMarkdown(text)
      blocks.push({ _type: 'block', _key: key(), style: 'blockquote', markDefs, children })
    }
    currentQuote = []
  }

  const flushAll = () => {
    flushParagraph()
    flushQuote()
  }

  const pushBlock = (style: string, text: string, extra: Record<string, unknown> = {}) => {
    flushAll()
    const { children, markDefs } = parseInlineMarkdown(text)
    blocks.push({ _type: 'block', _key: key(), style, markDefs, children, ...extra })
  }

  for (const line of lines) {
    // Accumulate consecutive blockquote lines into a single blockquote block so
    // multi-line quotes aren't folded into the following paragraph.
    if (line.startsWith('> ') || line.trimEnd() === '>') {
      flushParagraph()
      currentQuote.push(line.replace(/^>\s?/, ''))
      continue
    }
    // A non-quote line ends any open quote.
    flushQuote()

    if (line.trim() === '---') {
      flushParagraph()
      continue
    }

    if (line.startsWith('### ')) {
      pushBlock('h3', line.replace(/^###\s*/, ''))
      continue
    }

    if (line.startsWith('## ')) {
      pushBlock('h2', line.replace(/^##\s*/, ''))
      continue
    }

    if (line.startsWith('# ')) {
      pushBlock('h1', line.replace(/^#\s*/, ''))
      continue
    }

    if (line.startsWith('- ') || line.startsWith('* ')) {
      pushBlock('normal', line.replace(/^[-*]\s*/, ''), { listItem: 'bullet', level: 1 })
      continue
    }

    if (/^\d+\.\s/.test(line)) {
      pushBlock('normal', line.replace(/^\d+\.\s*/, ''), { listItem: 'number', level: 1 })
      continue
    }

    if (line.trim() === '') {
      flushParagraph()
      continue
    }

    currentParagraph.push(line)
  }

  flushAll()
  return blocks
}

const SAFE_LINK = /^(https?:\/\/|mailto:)/i

/**
 * Parse inline markdown into Portable Text spans + the markDefs they reference.
 * Supports links ([text](url)), bold (**), inline code (`code`) and italics (*).
 * Links with unsafe/relative hrefs are rendered as plain text (the schema only
 * permits http/https/mailto).
 */
function parseInlineMarkdown(text: string): { children: unknown[]; markDefs: unknown[] } {
  const children: unknown[] = []
  const markDefs: unknown[] = []

  // Order matters: links first, then bold before single-star italic.
  const pattern = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*(.+?)\*\*|`([^`]+)`|\*(?!\*)([^*]+?)\*(?!\*)/g

  let last = 0
  let match: RegExpExecArray | null
  while ((match = pattern.exec(text)) !== null) {
    if (match.index > last) {
      children.push(span(text.slice(last, match.index)))
    }

    if (match[1] !== undefined) {
      // Link: [label](href)
      const label = match[1]
      const href = match[2]
      if (SAFE_LINK.test(href)) {
        const linkKey = key()
        markDefs.push({ _type: 'link', _key: linkKey, href })
        children.push(span(label, [linkKey]))
      } else {
        children.push(span(label))
      }
    } else if (match[3] !== undefined) {
      children.push(span(match[3], ['strong']))
    } else if (match[4] !== undefined) {
      children.push(span(match[4], ['code']))
    } else if (match[5] !== undefined) {
      children.push(span(match[5], ['em']))
    }

    last = match.index + match[0].length
  }

  if (last < text.length) {
    children.push(span(text.slice(last)))
  }

  if (children.length === 0) {
    children.push(span(text))
  }

  return { children, markDefs }
}
