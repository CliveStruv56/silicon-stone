/**
 * One version string for the whole Working Map content set, in the
 * Compliance Checker's style. It is shown on every result and in every export.
 *
 * Any change to a file in this folder changes the pack's fingerprint, and
 * `pack-version.test.ts` fails until the version is bumped, a changelog line
 * is added and the new fingerprint is recorded. Content and version move
 * together, or a fact-checked result can no longer be traced to its text.
 */
export const MAP_PACK_DATE = '2026-12-06'
export const MAP_PACK_VERSION = `Map pack ${MAP_PACK_DATE}`

export const MAP_PACK_CHANGELOG: { version: string; note: string }[] = [
  {
    version: '2026-12-06',
    note: 'First pack. Core things, Making things, Professional services and Field service packs, ten common AI jobs and three field service jobs. First drafts from the build specification v0.2, not yet fact-checked.',
  },
]

/** sha256 of the pack content (see pack-version.test.ts). Update only together with MAP_PACK_DATE. */
export const MAP_PACK_FINGERPRINT = '70c4cec523e78fbd711a989a9cb0118e098c97d8e85c8ed5ecf2b9125e43021e'
