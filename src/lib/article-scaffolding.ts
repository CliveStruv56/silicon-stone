/**
 * Drafting scaffolding in an article body: the furniture an authoring file
 * carries for the newsletter and the voice pass, which must never reach a
 * reader.
 *
 * Two live articles carried it on 27 November 2026 ("AI Servers Are Eating the
 * Memory Market" and "BIS Closes the Remote-Access Loophole"): a repeated
 * headline, `Subject Line:`, `Preview Text:` and a heading reading "Article",
 * and one had a link whose visible text was a raw slug. The old strip only
 * looked at the head of the body and compared the headline exactly, so a
 * headline that differed by one mark ("Loophole." against "Loophole:") stopped
 * it before it reached the rest.
 *
 * Clive, 28 November 2026: leftover scaffolding BLOCKS publication. These
 * checks back three controls, which must agree:
 *   - the Studio publish preflight (a blocker; src/lib/publish-preflight.ts),
 *   - the server-side write guard in createArticleInSanity and the sync script
 *     (`assertNoScaffolding`), so API, import and script writes are covered too,
 *   - the article page, which drops furniture blocks wherever they sit
 *     (`stripScaffoldingBlocks`) so an older document never shows them.
 *
 * Pure and dependency-free: the Studio is a browser bundle.
 */

export type ScaffoldingKind =
  | 'subject-line'
  | 'preview-text'
  | 'article-heading'
  | 'repeated-title'
  | 'slug-link'

export type ScaffoldingHit = { kind: ScaffoldingKind; snippet: string }

type PtSpan = { _type?: string; text?: string; marks?: string[] }
type PtMarkDef = { _type?: string; _key?: string; href?: string }
type PtBlock = {
  _type?: string
  _key?: string
  style?: string
  children?: PtSpan[]
  markDefs?: PtMarkDef[]
}

/** "Subject Line:" / "**Preview Text**:" at the start of a paragraph. */
export const FURNITURE_LABEL = /^\s*(?:\*\*)?\s*(subject line|preview text)\s*(?:\*\*)?\s*:/i

/**
 * Letters and digits only, lower-cased, single-spaced. A repeated headline is
 * the same words: the BIS article's body h1 differed from its title by one mark.
 */
export function normaliseForMatch(value: string): string {
  return value
    .replace(/’/g, "'")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
}

function blockText(block: PtBlock): string {
  return Array.isArray(block.children) ? block.children.map((c) => c?.text ?? '').join('') : ''
}

function snippet(text: string): string {
  const t = text.replace(/\s+/g, ' ').trim()
  return t.length > 120 ? `${t.slice(0, 117)}…` : t
}

/**
 * Visible text that is a URL slug or path rather than words. Narrow on purpose:
 *   - the text equals the last segment of the link's own path ("…/memory-market"
 *     shown as "memory-market"), when that segment is hyphenated;
 *   - a site path ("/analysis/memory-market");
 *   - five or more lower-case words joined by hyphens with no spaces, which no
 *     compound adjective reaches ("state-of-the-art" has four).
 * A full URL as link text is not flagged: a reference may show its address.
 */
export function isSlugLikeLinkText(text: string, href?: string): boolean {
  const t = text.trim()
  if (!t || /\s/.test(t)) return false
  if (/^\/[\w-]+(?:\/[\w-]+)*\/?$/.test(t)) return true
  if (/^[a-z0-9]+(?:-[a-z0-9]+){4,}$/.test(t)) return true
  if (href && t.includes('-')) {
    const path = href.replace(/[?#].*$/, '').replace(/\/+$/, '')
    const last = path.slice(path.lastIndexOf('/') + 1)
    if (last && last.toLowerCase() === t.toLowerCase()) return true
  }
  return false
}

/** Which kind of furniture this block is, or null. Links are judged separately. */
export function scaffoldingKindOf(block: PtBlock, title?: string): ScaffoldingKind | null {
  if (!block || block._type !== 'block') return null
  const text = blockText(block)
  const label = FURNITURE_LABEL.exec(text)
  if (label) return label[1].toLowerCase() === 'subject line' ? 'subject-line' : 'preview-text'
  const norm = normaliseForMatch(text)
  if (!norm) return null
  // A heading, or a paragraph that is nothing but the word, reading "Article".
  if (norm === 'article') return 'article-heading'
  const wanted = title ? normaliseForMatch(title) : ''
  if (wanted && norm === wanted) return 'repeated-title'
  return null
}

function slugLinkHits(block: PtBlock): ScaffoldingHit[] {
  if (!Array.isArray(block.markDefs) || !Array.isArray(block.children)) return []
  const hits: ScaffoldingHit[] = []
  for (const def of block.markDefs) {
    if (!def || def._type !== 'link' || !def._key) continue
    const visible = block.children
      .filter((c) => Array.isArray(c?.marks) && c.marks.includes(def._key!))
      .map((c) => c.text ?? '')
      .join('')
    if (isSlugLikeLinkText(visible, def.href)) {
      hits.push({ kind: 'slug-link', snippet: `${visible} → ${def.href ?? '(no address)'}` })
    }
  }
  return hits
}

/** Every piece of scaffolding in a Portable Text body, in body order. */
export function findScaffolding(doc: { title?: string; body?: unknown }): ScaffoldingHit[] {
  if (!Array.isArray(doc.body)) return []
  const hits: ScaffoldingHit[] = []
  for (const raw of doc.body as PtBlock[]) {
    if (!raw || raw._type !== 'block') continue
    const kind = scaffoldingKindOf(raw, doc.title)
    if (kind) hits.push({ kind, snippet: snippet(blockText(raw)) })
    hits.push(...slugLinkHits(raw))
  }
  return hits
}

/** The body without its furniture blocks. Slug links stay: they need words, which only an editor can supply. */
export function stripScaffoldingBlocks<T>(body: T[], title?: string): T[] {
  if (!Array.isArray(body)) return body
  const kept = body.filter((block) => !scaffoldingKindOf(block as PtBlock, title))
  return kept.length === body.length ? body : kept
}

export const SCAFFOLDING_LABELS: Record<ScaffoldingKind, string> = {
  'subject-line': 'Subject Line',
  'preview-text': 'Preview Text',
  'article-heading': 'An "Article" heading',
  'repeated-title': 'The headline, repeated in the body',
  'slug-link': 'A link whose visible text is a URL slug',
}

export function describeScaffolding(hits: ScaffoldingHit[]): string {
  return hits.map((h) => `${SCAFFOLDING_LABELS[h.kind]}: ${h.snippet}`).join('\n')
}

export class ArticleScaffoldingError extends Error {
  readonly hits: ScaffoldingHit[]
  constructor(hits: ScaffoldingHit[]) {
    super(
      `Refusing to write an article body that still carries drafting scaffolding ` +
        `(${hits.length} item${hits.length === 1 ? '' : 's'}):\n${describeScaffolding(hits)}`,
    )
    this.name = 'ArticleScaffoldingError'
    this.hits = hits
  }
}

/**
 * The server-side guard. Called immediately before every article write in the
 * repo, after the markdown strip has run, so on a generated draft it only fires
 * on what the strip cannot fix (a slug shown as link text) or on a strip bug.
 */
export function assertNoScaffolding(doc: { title?: string; body?: unknown }): void {
  const hits = findScaffolding(doc)
  if (hits.length > 0) throw new ArticleScaffoldingError(hits)
}
