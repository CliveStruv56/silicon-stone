import { createHash } from 'node:crypto'
import { describe, expect, it } from 'vitest'
import { MAP_PACK_CHANGELOG, MAP_PACK_DATE, MAP_PACK_FINGERPRINT, MAP_PACK_VERSION, PACK_CONTENT } from './content'

/** Stable serialisation: object keys sorted, so reformatting is not a change and an edited word is. */
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).sort(([a], [b]) => a.localeCompare(b))
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(',')}}`
  }
  return JSON.stringify(value)
}

export function packFingerprint(): string {
  return createHash('sha256').update(stable(PACK_CONTENT)).digest('hex')
}

describe('Working Map pack version', () => {
  it('has the form "Map pack YYYY-MM-DD" (an optional letter for a second pack the same day)', () => {
    expect(MAP_PACK_DATE).toMatch(/^\d{4}-\d{2}-\d{2}[a-z]?$/)
    expect(MAP_PACK_VERSION).toBe(`Map pack ${MAP_PACK_DATE}`)
  })

  it('has a changelog line for the current version', () => {
    expect(MAP_PACK_CHANGELOG.map((c) => c.version)).toContain(MAP_PACK_DATE)
  })

  it('matches the recorded fingerprint: any content change must bump the version', () => {
    // On failure: bump MAP_PACK_DATE, add a changelog line, then record the new value below.
    expect(packFingerprint(), `content changed under ${MAP_PACK_VERSION}; bump the version`).toBe(MAP_PACK_FINGERPRINT)
  })
})
