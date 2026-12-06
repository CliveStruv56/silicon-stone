import { describe, it, expect, vi } from 'vitest'

vi.mock('server-only', () => ({}))
vi.mock('@/sanity/env', () => ({
  apiVersion: '2026-01-13',
  dataset: 'test',
  projectId: 'testproj',
}))

import { capVerdictToBasis, parseExtractedClaims, parseVerificationResults } from './fact-check'

/**
 * These cover the failure that made claim extraction unusable on the articles
 * that most need it: the prompt asks for a sentence copied EXACTLY verbatim,
 * that sentence quotes statute, and the quotation marks inside it terminated
 * the surrounding JSON string. Every payload below carries unescaped quotes on
 * purpose — that is the point of the format, not an incidental detail.
 *
 * The first case is the real response captured from a live run on
 * 21 August 2026, which failed at character 3157 as JSON.
 */
describe('parseExtractedClaims', () => {
  it('reads a claim whose verbatim text contains its own quotation marks', () => {
    const raw = `===CLAIM===
CLAIM: Article 26(7) requires deployers who are employers to inform workers' representatives before putting a high-risk AI system into service.
LOCATION: Under Article 26(7), deployers who are employers "shall inform workers' representatives"
ORIGINAL: Under Article 26(7), deployers who are employers "shall inform workers' representatives and the affected workers that they will be subject to the use of the high-risk AI system before putting it into service."
QUERY: EU AI Act Article 26(7) deployer employer inform workers representatives`

    const claims = parseExtractedClaims(raw, 12)
    expect(claims).toHaveLength(1)
    expect(claims[0].originalText).toContain('"shall inform workers\' representatives')
    expect(claims[0].originalText.endsWith('into service."')).toBe(true)
    expect(claims[0].searchQuery).toBe(
      'EU AI Act Article 26(7) deployer employer inform workers representatives',
    )
  })

  it('keeps a verbatim sentence that wraps across lines intact', () => {
    const raw = `===CLAIM===
CLAIM: The CRA entered into force on 10 December 2024.
LOCATION: entered into force
ORIGINAL: Regulation (EU) 2024/2847 — the Cyber Resilience Act — entered into force
on 10 December 2024, and full application follows on 11 December 2027.
QUERY: Cyber Resilience Act entry into force date`

    const [claim] = parseExtractedClaims(raw, 12)
    expect(claim.originalText).toBe(
      'Regulation (EU) 2024/2847 — the Cyber Resilience Act — entered into force\non 10 December 2024, and full application follows on 11 December 2027.',
    )
  })

  it('reads several blocks and honours the cap', () => {
    const raw = ['a', 'b', 'c']
      .map((n) => `===CLAIM===\nCLAIM: claim ${n}\nLOCATION: l\nORIGINAL: o\nQUERY: q ${n}`)
      .join('\n')

    expect(parseExtractedClaims(raw, 12)).toHaveLength(3)
    expect(parseExtractedClaims(raw, 2)).toHaveLength(2)
  })

  it('drops a block with no claim or no search query rather than half-reading it', () => {
    const raw = `===CLAIM===
CLAIM: a claim with nothing to search for
LOCATION: somewhere
ORIGINAL: text
===CLAIM===
CLAIM:
QUERY: an orphan query`

    expect(parseExtractedClaims(raw, 12)).toEqual([])
  })

  it('returns nothing for a response with no blocks', () => {
    expect(parseExtractedClaims('', 12)).toEqual([])
    expect(parseExtractedClaims('There are no checkable claims here.', 12)).toEqual([])
  })
})

describe('parseVerificationResults', () => {
  it('reads a verdict whose evidence and reviewer note quote the source', () => {
    const raw = `===RESULT===
INDEX: 0
VERDICT: needs-context
CONFIDENCE: high
BASIS: primary
EVIDENCE: The regulation says the deployer "shall inform workers' representatives", but the article presents this as applying to every deployer rather than to employers only.
SOURCE: https://eur-lex.europa.eu/eli/reg/2024/1689/oj
ISSUE: The tool thinks the duty in "shall inform workers' representatives" applies to employers only.`

    const [row] = parseVerificationResults(raw)
    expect(row.index).toBe(0)
    expect(row.verdict).toBe('needs-context')
    expect(row.confidence).toBe('high')
    expect(row.basis).toBe('primary')
    expect(row.evidence).toContain('"shall inform workers\' representatives"')
    expect(row.issue).toContain('"shall inform workers\' representatives"')
    expect(row.sourceUrls).toEqual(['https://eur-lex.europa.eu/eli/reg/2024/1689/oj'])
  })

  it('never reads a REVISION line into anything, and does not fold it into the field above', () => {
    // 6 December 2026: the tool no longer proposes article wording. A model
    // that writes a REVISION line anyway must not have it stored, and must not
    // have it glued onto its EVIDENCE as a continuation line.
    const raw = `===RESULT===
INDEX: 0
VERDICT: needs-context
CONFIDENCE: medium
BASIS: secondary
EVIDENCE: Coverage says the ontology item is still in preview.
REVISION: Microsoft announced Fabric IQ as generally available, though the ontology was not.
ISSUE: The tool thinks the preview status should be mentioned.`

    const [row] = parseVerificationResults(raw)
    expect(row.evidence).toBe('Coverage says the ontology item is still in preview.')
    expect(row.issue).toBe('The tool thinks the preview status should be mentioned.')
    expect(JSON.stringify(row)).not.toContain('generally available, though')
  })

  it('records a missing BASIS line as empty, so the cap treats it as no primary source', () => {
    const raw = `===RESULT===
INDEX: 0
VERDICT: inaccurate
CONFIDENCE: high
EVIDENCE: The abstract says 72%.`
    expect(parseVerificationResults(raw)[0].basis).toBe('')
  })

  it('collects repeated SOURCE and CITATION lines', () => {
    const raw = `===RESULT===
INDEX: 3
VERDICT: accurate
CONFIDENCE: medium
EVIDENCE: Both sources confirm the figure.
SOURCE: https://example.org/a
SOURCE: https://example.org/b
CITATION: NIS Investments 2025 | https://enisa.europa.eu/report | ENISA
CITATION: CRA guidance | https://ec.europa.eu/cra`

    const [row] = parseVerificationResults(raw)
    expect(row.sourceUrls).toEqual(['https://example.org/a', 'https://example.org/b'])
    expect(row.suggestedCitations).toEqual([
      { title: 'NIS Investments 2025', url: 'https://enisa.europa.eu/report', publisher: 'ENISA' },
      { title: 'CRA guidance', url: 'https://ec.europa.eu/cra', publisher: undefined },
    ])
  })

  it('omits the reviewer note when the line is absent', () => {
    const raw = `===RESULT===
INDEX: 1
VERDICT: accurate
CONFIDENCE: high
EVIDENCE: Confirmed.`

    expect(parseVerificationResults(raw)[0].issue).toBeUndefined()
  })

  it('skips a block with no usable index rather than mapping it to claim 0', () => {
    const raw = `===RESULT===
VERDICT: accurate
CONFIDENCE: high
EVIDENCE: Confirmed.`

    expect(parseVerificationResults(raw)).toEqual([])
  })

  it('keeps results addressable by their stated index, not their order', () => {
    const raw = `===RESULT===
INDEX: 2
VERDICT: inaccurate
CONFIDENCE: low
EVIDENCE: Contradicted.
===RESULT===
INDEX: 0
VERDICT: accurate
CONFIDENCE: high
EVIDENCE: Confirmed.`

    const rows = parseVerificationResults(raw)
    expect(rows.find((r) => r.index === 2)?.verdict).toBe('inaccurate')
    expect(rows.find((r) => r.index === 0)?.verdict).toBe('accurate')
  })
})

/**
 * 6 December 2026: on one Briefing the tool called exact figures wrong because
 * a paper's abstract rounded them, and dated a Microsoft release from
 * third-party sites and a LinkedIn post. An adverse verdict now needs a primary
 * source, in code, whatever the model writes.
 */
describe('capVerdictToBasis', () => {
  it('lets an adverse verdict stand on a primary source', () => {
    expect(capVerdictToBasis('inaccurate', 'high', 'primary')).toEqual({
      verdict: 'inaccurate',
      confidence: 'high',
      sourceBasis: 'primary',
    })
    expect(capVerdictToBasis('outdated', 'medium', 'primary').verdict).toBe('outdated')
  })

  it.each(['secondary', 'abstract-only', 'none', '', 'Primary-ish', 'unknown'])(
    'holds back "inaccurate" and "outdated" when the basis is %j',
    (basis) => {
      for (const verdict of ['inaccurate', 'outdated'] as const) {
        const capped = capVerdictToBasis(verdict, 'high', basis)
        expect(capped.verdict).toBe('unverifiable')
        expect(capped.confidence).toBe('low')
        expect(capped.heldBackFrom).toBe(verdict)
      }
    },
  )

  it('records an unreadable basis as unrecorded rather than guessing', () => {
    expect(capVerdictToBasis('needs-context', 'medium', '').sourceBasis).toBe('unrecorded')
    expect(capVerdictToBasis('needs-context', 'medium', 'abstract-only').sourceBasis).toBe('abstract-only')
  })

  it('leaves needs-context and unverifiable alone (they do not say the article is wrong)', () => {
    expect(capVerdictToBasis('needs-context', 'medium', 'secondary')).toEqual({
      verdict: 'needs-context',
      confidence: 'medium',
      sourceBasis: 'secondary',
    })
    expect(capVerdictToBasis('unverifiable', 'low', 'none').heldBackFrom).toBeUndefined()
  })

  it('does not let the tool "confirm" a claim with no source at all', () => {
    const capped = capVerdictToBasis('accurate', 'high', 'none')
    expect(capped.verdict).toBe('unverifiable')
    expect(capped.heldBackFrom).toBe('accurate')
    expect(capVerdictToBasis('accurate', 'high', 'secondary').verdict).toBe('accurate')
  })
})
