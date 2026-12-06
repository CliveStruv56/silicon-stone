/**
 * The fact-check's document-level verdict, read the same way by the pipeline,
 * the Studio badge and the publish dialog.
 *
 * History, because it explains the `applied` flag. Studio used to have an
 * "Insert into article" button that put the tool's suggested wording into the
 * body and set `claims[…].applied`. From 21 August 2026 this module treated an
 * applied claim as resolved, so the badge counted down ("N revisions applied")
 * as an editor worked through the suggestions. That presented the tool's
 * wording as the fix. On 16 November it put a checker's note into a live
 * Briefing, and on 6 December 2026 nine of ten suggestions followed on one
 * Briefing were then ruled wrong against primary sources.
 *
 * The button is gone and nothing sets `applied` now. Old reports still carry
 * it, and it now means the opposite of resolved: **the tool's own wording was
 * put into the body and nobody has ruled on it.** So an applied claim stays in
 * the verdict exactly as the run left it, and is counted separately as
 * `inserted` so the badge and the publish dialog can say so. Only a ruling by
 * the fact-checker clears a flag; only a fresh run changes the report.
 *
 * No `server-only` import: the badge and the publish dialog are browser
 * bundles, and this is the module that stops them drifting from the pipeline
 * that writes the field.
 */

export type FactCheckVerdict = 'clean' | 'minor-issues' | 'major-issues' | 'unverifiable'

export type VerdictClaim = { verdict?: string; applied?: boolean }

/** Precedence, in one place: the pipeline and the badge must agree. */
export function verdictFor(claims: VerdictClaim[]): FactCheckVerdict {
  if (claims.some((c) => c.verdict === 'inaccurate')) return 'major-issues'
  if (claims.some((c) => c.verdict === 'outdated' || c.verdict === 'needs-context')) {
    return 'minor-issues'
  }
  const unverifiable = claims.filter((c) => c.verdict === 'unverifiable').length
  if (claims.length > 0 && unverifiable > claims.length / 2) return 'unverifiable'
  return 'clean'
}

export type LiveVerdict = {
  /** Computed over every claim, as the run left it. */
  verdict: FactCheckVerdict
  /** Claims the tool raised a flag on (any verdict other than accurate). */
  flags: number
  /**
   * Claims whose suggested wording the retired "Insert into article" button put
   * into the body (`applied: true` on an old report). Nobody has ruled on that
   * wording; it is a reason to look, never a sign that a flag was dealt with.
   */
  inserted: number
  /**
   * True when the verdict was computed from claims, false when it is the stored
   * value because there were none to read.
   *
   * Callers must fail closed on `false`: an adverse stored verdict with no
   * claims to explain it still means the article was flagged.
   */
  derived: boolean
}

/**
 * The verdict as the report states it. Falls back to the stored verdict when
 * there are no claims to reason about — an older document, or a report that
 * recorded a verdict and nothing else.
 */
export function liveVerdict(factCheck: {
  overallVerdict?: string
  claims?: VerdictClaim[] | null
}): LiveVerdict {
  const claims = Array.isArray(factCheck.claims) ? factCheck.claims : []

  if (claims.length === 0) {
    return {
      verdict: (factCheck.overallVerdict as FactCheckVerdict) ?? 'clean',
      flags: 0,
      inserted: 0,
      derived: false,
    }
  }

  return {
    verdict: verdictFor(claims),
    flags: claims.filter((c) => c.verdict !== 'accurate').length,
    inserted: claims.filter((c) => c.applied === true).length,
    derived: true,
  }
}
