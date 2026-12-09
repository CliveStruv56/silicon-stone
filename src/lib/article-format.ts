/**
 * Which reader-facing format an article is: Pulse, Stone Briefing, Deep Dive
 * or Practical Move (names from the S&S format rulebook).
 *
 * The site has no `format` field yet, so the format is derived from fields
 * that exist today. This function is the ONE place that derivation lives:
 * the /intelligence filter, its counts and its badges all call it. When the
 * schema gains a real `format` field, only this function changes.
 *
 *   signal   + tier pulse      -> Pulse
 *   signal   + tier briefing   -> Stone Briefing
 *   deepdive + tier audit/none -> Deep Dive
 *   guide    + a film          -> Practical Move
 *   anything else              -> null (listed under "All Formats" only)
 *
 * Why a Practical Move needs the film: the Guide (how-to) format and the
 * Practical Move summary share the stored value contentType `guide`. The film
 * is the only stored difference; every Practical Move summary shows Friday's
 * film. A guide without one is never labelled a Practical Move.
 *
 * An article that fits no format is not forced into one. It costs the article
 * a format badge and the format filter, never its place in the feed.
 *
 * Plain data with no imports so server and client code can both use it.
 */

export type ArticleFormat = 'pulse' | 'stone-briefing' | 'deep-dive' | 'practical-move'

/** In the order the filter row shows them. The value is the `format` URL param. */
export const ARTICLE_FORMATS: ReadonlyArray<{ value: ArticleFormat; label: string }> = [
  { value: 'pulse', label: 'Pulse' },
  { value: 'stone-briefing', label: 'Stone Briefing' },
  { value: 'deep-dive', label: 'Deep Dive' },
  { value: 'practical-move', label: 'Practical Move' },
]

export const ARTICLE_FORMAT_LABELS: Record<ArticleFormat, string> = Object.fromEntries(
  ARTICLE_FORMATS.map(({ value, label }) => [value, label]),
) as Record<ArticleFormat, string>

/** The fields the derivation reads. `hasVideo` is projected as `defined(video.url)`. */
export interface ArticleFormatFields {
  contentType?: string | null
  intelligenceTier?: string | null
  hasVideo?: boolean | null
}

export function deriveArticleFormat(article: ArticleFormatFields): ArticleFormat | null {
  const tier = article.intelligenceTier ?? null
  switch (article.contentType) {
    case 'signal':
      if (tier === 'pulse') return 'pulse'
      if (tier === 'briefing') return 'stone-briefing'
      return null
    case 'deepdive':
      return tier === 'audit' || tier === null ? 'deep-dive' : null
    case 'guide':
      return article.hasVideo === true ? 'practical-move' : null
    default:
      return null
  }
}

/** Parse the `format` URL param; anything unknown means "All Formats". */
export function getFormatParam(value: string | null | undefined): ArticleFormat | null {
  return ARTICLE_FORMATS.some((format) => format.value === value) ? (value as ArticleFormat) : null
}

/**
 * True when a feed source sent the format fields. A source on an older query
 * (the Railway backend before its redeploy) omits the keys entirely, whereas
 * the new projection always sends them (`hasVideo` is always a boolean).
 */
export function hasFormatFields(article: object): boolean {
  return 'hasVideo' in article && 'contentType' in article
}

/**
 * Fill in the format fields on a refreshed feed list from the server-rendered
 * one, for any article whose source left them out. The server render always
 * uses the current query, so a reader on a stale backend still sees the right
 * format for every article the page was rendered with. An article that is in
 * neither keeps no format: it shows under "All Formats" with its tier badge,
 * exactly as before this feature, and is never given a wrong format.
 */
export function withFormatFields<T extends ArticleFormatFields & { _id: string }>(
  next: T[],
  rendered: ReadonlyArray<T>,
): T[] {
  const byId = new Map(rendered.filter(hasFormatFields).map((article) => [article._id, article]))
  return next.map((article) => {
    if (hasFormatFields(article)) return article
    const known = byId.get(article._id)
    return known
      ? { ...article, contentType: known.contentType, hasVideo: known.hasVideo }
      : article
  })
}
