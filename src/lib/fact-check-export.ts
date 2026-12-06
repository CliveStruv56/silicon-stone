import {
  STANDING_LINE,
  claimVerdictLabel,
  sourceBasisLabel,
} from './fact-check-labels'

/**
 * "Copy flags for the fact-checker": the whole Studio check as one plain-text
 * hand-off, for the fact-checker to rule on (6 December 2026).
 *
 * Two kinds of copy used to leak the tool's words into articles. "Insert into
 * article" put the suggested wording straight into the body, and "Copy
 * revision" was the same leak with a paste in the middle; both are gone, and
 * `ClaimCheckInput.test.ts` keeps any button or clipboard out of the claim
 * panel. This export is a different thing, and is shaped so it cannot become
 * the same leak:
 *
 * - It is the whole run, not one claim: one click copies every claim, flagged
 *   first, under a header saying these are unverified flags, not for
 *   publication.
 * - It never includes the old-style suggested article wording. A flag carries
 *   the passage as it stood, the tool's verdict, its reasoning, its reviewer
 *   note, its sources and their kind, and a blank line for the ruling.
 * - Every line starts with a label ("Tool's reasoning: …") or is a list item
 *   under one. There is no bare sentence on a line of its own that could be
 *   lifted into the article as prose.
 *
 * `fact-check-export.test.ts` holds each of these.
 *
 * Pure: no Sanity, no browser. The Studio component calls it and copies the
 * string; the tests call it directly.
 */

export interface ExportClaim {
  claim?: string
  originalText?: string
  verdict?: string
  confidence?: string
  sourceBasis?: string
  heldBackFrom?: string
  evidence?: string
  issue?: string
  sourceUrls?: (string | null | undefined)[] | null
  suggestedSources?: ({ title?: string; url?: string } | null | undefined)[] | null
  applied?: boolean
}

export interface ExportReport {
  status?: string
  requestedAt?: string
  completedAt?: string
  model?: string
  error?: string
  claims?: (ExportClaim | null | undefined)[] | null
}

export interface ExportInput {
  title?: string
  documentId?: string
  report?: ExportReport | null
}

export const EXPORT_HEADER =
  'UNVERIFIED STUDIO FACT-CHECK FLAGS, FOR RULING. NOT FOR PUBLICATION. DO NOT PASTE ANY OF THIS INTO THE ARTICLE.'

export const RULING_LINE = 'Fact-checker ruling:'

/** Collapse a stored value to one line, so a value can never stand alone on a line. */
function oneLine(value: string | undefined | null): string {
  return (value ?? '').replace(/\s+/g, ' ').trim()
}

function labelled(label: string, value: string | undefined | null, fallback = '(none recorded)'): string {
  const text = oneLine(value)
  return `${label}: ${text || fallback}`
}

function flagLines(claim: ExportClaim, n: number, total: number): string[] {
  const kind = claim.verdict === 'accurate' ? 'no issue found by the tool' : 'flagged'
  const lines = [`Claim ${n} of ${total}: ${kind}`]
  lines.push(labelled("Tool's verdict", claimVerdictLabel(claim.verdict)))
  lines.push(labelled("Tool's confidence", claim.confidence))
  if (claim.heldBackFrom) {
    lines.push(
      labelled(
        "Held back",
        `the tool's first reading was "${claimVerdictLabel(claim.heldBackFrom)}", but it had no primary source for it`,
      ),
    )
  }
  lines.push(labelled('Passage in the article when the tool ran', claim.originalText ? `"${oneLine(claim.originalText)}"` : ''))
  lines.push(labelled('Claim as the tool read it', claim.claim))
  lines.push(labelled("Tool's reasoning", claim.evidence))
  if (claim.verdict !== 'accurate') {
    lines.push(labelled('What the tool thinks is wrong (reviewer note, not article text)', claim.issue))
  }
  lines.push(labelled('Kind of source the verdict rests on', sourceBasisLabel(claim.sourceBasis)))

  const urls = (claim.sourceUrls ?? []).map((u) => oneLine(u)).filter(Boolean)
  const suggested = (claim.suggestedSources ?? [])
    .map((s) => (s ? oneLine(s.url) : ''))
    .filter(Boolean)
  if (urls.length === 0 && suggested.length === 0) {
    lines.push(labelled('Sources the tool relied on', ''))
  } else {
    lines.push('Sources the tool relied on:')
    for (const url of urls) lines.push(`- ${url}`)
    for (const url of suggested) lines.push(`- ${url} (tool-suggested source, not on the Sources list)`)
  }

  if (claim.applied) {
    lines.push(
      labelled(
        'Old report',
        "the retired Insert button put the tool's suggested wording into the body here; check the passage as it stands now",
      ),
    )
  }
  lines.push(RULING_LINE)
  return lines
}

export function formatFlagsForFactChecker({ title, documentId, report }: ExportInput): string {
  const claims = (report?.claims ?? []).filter((c): c is ExportClaim => !!c)
  // Flags first, in run order; then the claims the tool found no issue with,
  // because the fact-checker rules on the piece, not only on the flags.
  const flagged = claims.filter((c) => c.verdict !== 'accurate')
  const noIssue = claims.filter((c) => c.verdict === 'accurate')
  const ordered = [...flagged, ...noIssue]

  const lines: string[] = [
    EXPORT_HEADER,
    labelled('What this is', STANDING_LINE),
    '',
    labelled('Article', title, '(untitled)'),
    labelled('Document id', documentId),
    labelled('Studio check run', report?.completedAt ?? report?.requestedAt, '(no run recorded)'),
    labelled('Model', report?.model),
    labelled('Status', report?.status),
  ]
  if (report?.error) lines.push(labelled('Error', report.error))
  lines.push(labelled('Claims the tool looked at', String(claims.length)))
  lines.push(labelled('Flags raised', String(flagged.length)))

  ordered.forEach((claim, i) => {
    lines.push('', '---', ...flagLines(claim, i + 1, ordered.length))
  })

  return lines.join('\n') + '\n'
}
