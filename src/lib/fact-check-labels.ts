/**
 * The words Studio uses for the automated fact-check, in one place.
 *
 * The Studio "Run fact-check" is a second opinion from a model reading search
 * snippets. It is not the fact-check. Every flag it raises goes to the
 * fact-checker, who rules on it against the research pack and primary sources
 * before anything in the article changes (house rule; Clive, 24 November and
 * 6 December 2026).
 *
 * On 6 December 2026 an editor followed the tool's suggestions exactly because
 * the screen presented them as fixes, and nine of ten were then ruled wrong
 * against primary sources. So every label here is written as the tool's
 * opinion ("Flagged: possibly inaccurate"), never as a finding ("Inaccurate").
 *
 * Only the labels change. The stored values (`accurate`, `inaccurate`, …) are
 * what old reports hold, so they stay as they are and no data migration is
 * needed.
 *
 * No `server-only` import: the schema, badge and publish dialog are browser
 * bundles, and the export formatter and the pipeline read the same words.
 */

/** Stored claim verdicts and how Studio names them. */
export const CLAIM_VERDICT_LABELS = {
  accurate: 'No issue found by the tool',
  inaccurate: 'Flagged: possibly inaccurate',
  outdated: 'Flagged: possibly out of date',
  'needs-context': 'Flagged: may need context',
  unverifiable: 'Flagged: the tool could not confirm it',
} as const

export type StoredClaimVerdict = keyof typeof CLAIM_VERDICT_LABELS

/** Stored overall verdicts and how Studio names them. */
export const OVERALL_VERDICT_LABELS = {
  clean: 'No flags raised by the tool',
  'minor-issues': 'Flags raised: may need context or out of date',
  'major-issues': 'Flags raised, including possibly inaccurate claims',
  unverifiable: 'The tool could not confirm most claims',
} as const

/**
 * What kind of source the tool's verdict rests on. Added 6 December 2026: the
 * tool had read paper abstracts (rounded figures) and third-party sites and
 * still called the article wrong.
 */
export const SOURCE_BASIS_LABELS = {
  primary: 'Primary source (the paper, the company or the regulator itself)',
  secondary: 'Secondary source only (coverage, aggregator, blog or social post)',
  'abstract-only': 'Abstract or summary only (the body was not seen)',
  none: 'Could not find a source to check against',
} as const

export type SourceBasis = keyof typeof SOURCE_BASIS_LABELS

export const SOURCE_BASES = Object.keys(SOURCE_BASIS_LABELS) as SourceBasis[]

/** Shown when a claim has no source basis: an older report, or a model that left the line out. */
export const SOURCE_BASIS_NOT_RECORDED = 'Not recorded (an older report, or the tool did not say)'

/**
 * The standing line at the top of every report, in the export header and in
 * the report description. One sentence each, plain words.
 */
export const STANDING_LINE =
  'These are flags from an automated second opinion, not findings. The tool reads short search ' +
  'snippets and can be wrong. Each flag goes to the fact-checker, who rules on it against the ' +
  'research pack and primary sources before anything in the article changes.'

export function claimVerdictLabel(verdict: string | undefined | null): string {
  if (verdict && verdict in CLAIM_VERDICT_LABELS) {
    return CLAIM_VERDICT_LABELS[verdict as StoredClaimVerdict]
  }
  return 'No verdict recorded'
}

export function sourceBasisLabel(basis: string | undefined | null): string {
  if (basis && basis in SOURCE_BASIS_LABELS) return SOURCE_BASIS_LABELS[basis as SourceBasis]
  return SOURCE_BASIS_NOT_RECORDED
}

/** Sanity `options.list` entries, so the schema and this module cannot drift. */
export function optionList<T extends Record<string, string>>(labels: T) {
  return Object.entries(labels).map(([value, title]) => ({ title, value }))
}
