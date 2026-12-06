import { describe, it, expect } from 'vitest'
import { EXPORT_HEADER, RULING_LINE, formatFlagsForFactChecker } from './fact-check-export'
import { STANDING_LINE } from './fact-check-labels'

/**
 * "Copy flags for the fact-checker" (6 December 2026). The export is a hand-off
 * of the whole run for ruling. It must not become another way for the tool's
 * wording to reach the article: no suggested article wording, and no bare
 * sentence on a line of its own that could be lifted into the body as prose.
 */

const OLD_STYLE_WORDING =
  'Overall accuracy rose to approximately 72%, with approximately 20% wrong (the paper reports 20%, not 19.44%).'

const REPORT = {
  status: 'completed',
  requestedAt: '2026-12-06T17:18:46Z',
  completedAt: '2026-12-06T17:19:56Z',
  model: 'claude-sonnet-4-6',
  claims: [
    {
      claim: 'Databricks made its ontology generally available on 11 November.',
      originalText: 'Databricks made it generally available on 11 November.',
      verdict: 'accurate',
      confidence: 'high',
      sourceBasis: 'primary',
      evidence: 'The Databricks blog confirms it.',
      sourceUrls: ['https://databricks.example/blog'],
    },
    {
      claim: 'Overall accuracy rose to 72.55%.',
      originalText: 'Overall accuracy rose to 72.55%.\nA further 8% came back as “I don’t know”.',
      verdict: 'inaccurate',
      confidence: 'high',
      evidence: 'The abstract says 72%.',
      // An old report: suggested wording, applied by the retired button.
      suggestedRevision: OLD_STYLE_WORDING,
      applied: true,
      sourceUrls: ['https://arxiv.example/abs/2405.11706'],
    },
    {
      claim: 'Snowflake says public preview is coming soon.',
      originalText: 'Snowflake says public preview is coming soon.',
      verdict: 'unverifiable',
      confidence: 'low',
      sourceBasis: 'secondary',
      heldBackFrom: 'inaccurate',
      evidence: 'A companion product blog says it.',
      issue: 'The tool thinks the statement comes from a different blog.',
      sourceUrls: [],
    },
  ],
}

const out = () =>
  formatFlagsForFactChecker({
    title: 'Working Map',
    documentId: 'drafts.edfceaf7',
    report: REPORT as never,
  })

const LINE_SHAPES = [
  /^$/,
  /^---$/,
  /^Claim \d+ of \d+: (flagged|no issue found by the tool)$/,
  new RegExp(`^${EXPORT_HEADER.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`),
  new RegExp(`^${RULING_LINE}$`),
  /^- \S+( \(tool-suggested source, not on the Sources list\))?$/,
  // "Label: value", for the export's own labels only, so prose with a colon
  // in it does not pass as a label.
  new RegExp(
    `^(${[
      'What this is',
      'Article',
      'Document id',
      'Studio check run',
      'Model',
      'Status',
      'Error',
      'Claims the tool looked at',
      'Flags raised',
      "Tool's verdict",
      "Tool's confidence",
      'Held back',
      'Passage in the article when the tool ran',
      'Claim as the tool read it',
      "Tool's reasoning",
      'What the tool thinks is wrong \\(reviewer note, not article text\\)',
      'Kind of source the verdict rests on',
      'Sources the tool relied on',
      'Old report',
    ].join('|')}): \\S`,
  ),
  /^Sources the tool relied on:$/,
]

describe('formatFlagsForFactChecker', () => {
  it('opens with the header and the standing line', () => {
    const lines = out().split('\n')
    expect(lines[0]).toBe(EXPORT_HEADER)
    expect(lines[0]).toMatch(/NOT FOR PUBLICATION/)
    expect(lines[1]).toBe(`What this is: ${STANDING_LINE}`)
  })

  it('carries the run details', () => {
    const text = out()
    expect(text).toContain('Article: Working Map')
    expect(text).toContain('Document id: drafts.edfceaf7')
    expect(text).toContain('Studio check run: 2026-12-06T17:19:56Z')
    expect(text).toContain('Model: claude-sonnet-4-6')
    expect(text).toContain('Claims the tool looked at: 3')
    expect(text).toContain('Flags raised: 2')
  })

  it('never includes the old-style suggested wording, in whole or in part', () => {
    const text = out()
    expect(text).not.toContain(OLD_STYLE_WORDING)
    expect(text).not.toContain('approximately 72%')
    expect(text).not.toMatch(/suggested revision/i)
  })

  it('has no bare line: every line is a label, a list item, a heading or blank', () => {
    for (const line of out().split('\n')) {
      expect(LINE_SHAPES.some((shape) => shape.test(line)), `bare line: ${JSON.stringify(line)}`).toBe(true)
    }
  })

  it('puts a multi-line passage on its labelled line, quoted', () => {
    expect(out()).toContain(
      'Passage in the article when the tool ran: "Overall accuracy rose to 72.55%. A further 8% came back as “I don’t know”."',
    )
  })

  it('lists flags first, then claims with no issue found, each with a blank ruling line', () => {
    const text = out()
    const headings = text.split('\n').filter((l) => /^Claim \d+ of/.test(l))
    expect(headings).toEqual([
      'Claim 1 of 3: flagged',
      'Claim 2 of 3: flagged',
      'Claim 3 of 3: no issue found by the tool',
    ])
    expect(text.split('\n').filter((l) => l === RULING_LINE)).toHaveLength(3)
  })

  it('labels verdicts as the tool’s opinion, with the source basis and any held-back reading', () => {
    const text = out()
    expect(text).toContain("Tool's verdict: Flagged: possibly inaccurate")
    expect(text).toContain("Tool's verdict: No issue found by the tool")
    expect(text).not.toMatch(/Tool's verdict: (Accurate|Inaccurate)$/m)
    expect(text).toContain('Kind of source the verdict rests on: Secondary source only')
    expect(text).toContain(
      'Kind of source the verdict rests on: Not recorded (an older report, or the tool did not say)',
    )
    expect(text).toContain(`Held back: the tool's first reading was "Flagged: possibly inaccurate"`)
    expect(text).toContain(
      'What the tool thinks is wrong (reviewer note, not article text): The tool thinks the statement comes from a different blog.',
    )
  })

  it('says when an old report had the tool’s wording inserted', () => {
    expect(out()).toMatch(/^Old report: the retired Insert button put the tool's suggested wording into the body here/m)
  })

  it('collapses a multi-line reviewer note onto its label, so it cannot stand alone', () => {
    const text = formatFlagsForFactChecker({
      report: {
        claims: [
          {
            verdict: 'needs-context',
            issue: 'The tool thinks this needs context.\n\nMicrosoft announced Fabric IQ as generally available.',
          },
        ],
      },
    })
    expect(text).toContain(
      'What the tool thinks is wrong (reviewer note, not article text): The tool thinks this needs context. Microsoft announced Fabric IQ as generally available.',
    )
    expect(text.split('\n')).not.toContain('Microsoft announced Fabric IQ as generally available.')
  })

  it('copes with an empty or failed report', () => {
    const empty = formatFlagsForFactChecker({ report: null })
    expect(empty).toContain('Claims the tool looked at: 0')
    expect(empty).toContain('Studio check run: (no run recorded)')
    const failed = formatFlagsForFactChecker({ report: { status: 'failed', error: 'Exa down' } })
    expect(failed).toContain('Status: failed')
    expect(failed).toContain('Error: Exa down')
  })
})
