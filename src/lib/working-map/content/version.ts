/**
 * One version string for the whole Working Map content set, in the
 * Compliance Checker's style. It is shown on every result and in every export.
 *
 * Any change to a file in this folder changes the pack's fingerprint, and
 * `pack-version.test.ts` fails until the version is bumped, a changelog line
 * is added and the new fingerprint is recorded. Content and version move
 * together, or a fact-checked result can no longer be traced to its text.
 */
export const MAP_PACK_DATE = '2026-12-08'
export const MAP_PACK_VERSION = `Map pack ${MAP_PACK_DATE}`

export const MAP_PACK_CHANGELOG: { version: string; note: string }[] = [
  {
    version: '2026-12-06',
    note: 'First pack. Core things, Making things, Professional services and Field service packs, ten common AI jobs and three field service jobs. First drafts from the build specification v0.2, not yet fact-checked.',
  },
  {
    version: '2026-12-06b',
    note: 'Round two: the publication fact-check fixes (fc-2026-12-06-ss-working-map-starter-content: no page or time claims, data protection and AI disclosure needs, Contract, Certificate, Qualification, client project links) and the brand-voice fixes; answers kept in this browser; the Advisory Briefing as the paid route; rule ids no longer shown.',
  },
  {
    version: '2026-12-08',
    note: 'Round three: the privacy line no longer says no email is asked for (the newsletter card is optional); a worked example the visitor changes is never saved over their kept answers unless they agree (new notice and two buttons); keepers heading is a label, not a question; small voice fixes (kept-answers notice, tile, paid-route intro, two lines that said "rule").',
  },
]

/** sha256 of the pack content (see pack-version.test.ts). Update only together with MAP_PACK_DATE. */
export const MAP_PACK_FINGERPRINT = 'df70b58fbf00849e14683dc1b77171ccd8b7e9f89519c9020258c2b60c196c6a'
