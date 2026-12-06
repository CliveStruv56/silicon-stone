import type { DocumentBadgeComponent } from 'sanity'
import { liveVerdict, type VerdictClaim } from '@/lib/fact-check-verdict'

type FactCheckState = {
  status?: string
  overallVerdict?: string
  claims?: VerdictClaim[] | null
}

/**
 * Document badge surfacing the Studio fact-check on article documents.
 * Returns null (no badge) for articles that have never been checked.
 *
 * The Studio check is an automated second opinion; what it raises are flags
 * for the fact-checker to rule on, not findings (6 December 2026). So the badge
 * counts flags "to rule on" and never says "clean", "accurate" or "revisions
 * applied". An `applied` claim on an old report means the retired "Insert into
 * article" button put the tool's wording into the body; that is shown as a
 * reason to look, not as progress. See src/lib/fact-check-verdict.ts.
 */
export const factCheckBadge: DocumentBadgeComponent = (props) => {
  const doc = (props.draft ?? props.published) as { factCheck?: FactCheckState } | null
  const factCheck = doc?.factCheck
  if (!factCheck?.status) return null

  if (factCheck.status === 'running') {
    return { label: 'Studio check running', color: 'primary' }
  }
  if (factCheck.status === 'failed') {
    return { label: 'Studio check failed', color: 'danger' }
  }

  const live = liveVerdict(factCheck)

  if (live.inserted > 0) {
    return {
      label: `Studio check: tool wording in text (${live.inserted})`,
      title:
        'An earlier version of Studio put the tool’s suggested wording into the body. Nobody has ruled on it. ' +
        'Have the fact-checker check those passages.',
      color: 'danger',
    }
  }

  const flags = live.derived ? ` (${live.flags} to rule on)` : ''
  const title = 'Flags from an automated second opinion. The fact-checker rules on each one.'

  switch (live.verdict) {
    case 'clean':
      return live.flags > 0
        ? { label: `Studio check: flags${flags}`, title, color: 'warning' }
        : { label: 'Studio check: no flags', title, color: 'primary' }
    case 'minor-issues':
      return { label: `Studio check: flags${flags}`, title, color: 'warning' }
    case 'major-issues':
      return { label: `Studio check: possibly inaccurate${flags}`, title, color: 'danger' }
    case 'unverifiable':
      return { label: `Studio check: mostly could not confirm${flags}`, title, color: 'warning' }
    default:
      return { label: 'Studio check: done', title, color: 'primary' }
  }
}
