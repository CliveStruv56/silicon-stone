/**
 * One version string for the whole Working Map content set, in the
 * Compliance Checker's style. It is shown on every result and in every export.
 *
 * Any change to a file in this folder changes the pack's fingerprint, and
 * `pack-version.test.ts` fails until the version is bumped, a changelog line
 * is added and the new fingerprint is recorded. Content and version move
 * together, or a fact-checked result can no longer be traced to its text.
 */
export const MAP_PACK_DATE = '2026-12-09a'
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
  {
    version: '2026-12-08b',
    note: 'Round four: the replace notice says the visitor’s own answers are still kept and that keeping them drops the changes, with buttons "Keep my saved answers" and "Replace my saved answers", and stays in view while an example is changed; the two typed-text help lines say the text does not change the map or job list; the unused paid-route intro string is removed.',
  },
  {
    version: '2026-12-08c',
    note: 'Round five: the opening tile no longer says the visitor’s answers are kept until they clear them (a browser may remove stored data sooner); the privacy page says so in full.',
  },
  {
    version: '2026-12-08d',
    note: 'Round six: Clive ruled on the house banned word "easily". The two answer options read "Without much trouble" and "Yes, without much trouble", and the Supplier card detail reads "how hard they are to replace". Wording only; answer ids, rules and the saved-answer format are unchanged.',
  },
  {
    version: '2026-12-08e',
    note: 'Round seven: the highlighted-links legend now names the answers that trigger it: "Highlighted: a link through a supplier you said you could not replace, or were not sure you could." Wording only; rules and answer ids are unchanged.',
  },
  {
    version: '2026-12-09a',
    note: 'Kept answers expire (Clive, 9 December 2026): new KEPT_ANSWERS_DAYS (30), and the privacy line says that answers with no change for that many days are removed when the visitor next opens the tool. Rules and answer ids are unchanged.',
  },
]

/** sha256 of the pack content (see pack-version.test.ts). Update only together with MAP_PACK_DATE. */
export const MAP_PACK_FINGERPRINT = '56471c683ed0fba00e4eeb3d3b4fe1206557e3617d5f20cd7c3eef0904e7ce89'
