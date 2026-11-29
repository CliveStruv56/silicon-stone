import { describe, expect, it, vi } from 'vitest'
import {
  evidenceLine,
  evidenceLineMarkdown,
  harmonisedStandardTrigger,
  showsEvidenceLine,
} from './compliance-evidence'
import { evaluateAssessment, type AssessmentAnswers } from './ai-act-assessment'
import { complianceCheckerMarkdown } from './tools-markdown'
import { HARMONISED_STANDARDS } from './ai-act-explainers/harmonised-standards'
import { RULE_PACK } from './rulepack'

const highRisk: AssessmentAnswers = {
  tool_name: 'CV screener',
  eu_scope: ['eu-users'],
  origin: 'own-product',
  primary_use: 'employment',
}
const minimal: AssessmentAnswers = {
  tool_name: 'Notes helper',
  eu_scope: ['eu-users'],
  origin: 'third-party',
  primary_use: 'general-productivity',
}

describe('evidence line', () => {
  it('shows for likely high-risk only', () => {
    expect(showsEvidenceLine('Likely high-risk')).toBe(true)
    expect(showsEvidenceLine('likely_high_risk')).toBe(true)
    for (const c of ['Likely limited-risk', 'Likely minimal-risk', 'Out of EU scope', 'Uncertain', 'GPAI-related', 'Prohibited practice', 'possible_high_risk']) {
      expect(showsEvidenceLine(c)).toBe(false)
    }
  })

  it('keeps ISO 42001 and NIST on the governance side, never the compliance side', () => {
    const line = evidenceLine()
    expect(line.compliance.join(' ')).not.toMatch(/42001|NIST/)
    expect(line.governance.join(' ')).toMatch(/42001/)
    expect(line.governance.join(' ')).toMatch(/NIST AI Risk Management Framework/)
    expect(line.governance.join(' ')).not.toMatch(/internal policies|NIST AI RMF/)
    expect(line.governance.join(' ')).toMatch(/is AI Act compliance evidence/)
    expect(line.governance.join(' ')).toMatch(/common specification/)
  })

  it('labels each compliance item by role and covers every high-risk role', () => {
    const text = evidenceLine().compliance
    for (const role of ['provider', 'deployer', 'import or distribute']) {
      expect(text.some((item) => item.startsWith(`If you are the ${role}`) || item.startsWith(`If you ${role}`))).toBe(true)
    }
    expect(evidenceLine().intro).toContain('can show')
  })

  it('names the cited standards from HARMONISED_STANDARDS, not from text of its own', () => {
    const text = evidenceLine().compliance.join(' ')
    for (const standard of HARMONISED_STANDARDS) {
      expect(text).toContain(standard.reference)
      expect(text).toContain(standard.covers)
    }
  })

  it('follows the list when a standard is added', async () => {
    vi.resetModules()
    vi.doMock('./ai-act-explainers/harmonised-standards', () => ({
      HARMONISED_STANDARDS: [
        { reference: 'EN 1:2027', covers: 'one thing' },
        { reference: 'EN 2:2027', covers: 'another thing' },
      ],
    }))
    const mod = await import('./compliance-evidence')
    expect(mod.harmonisedStandardTrigger()).toBe(
      'A new harmonised standard is cited in the Official Journal. Cited so far: EN 1:2027 and EN 2:2027.'
    )
    expect(mod.evidenceLine().compliance.join(' ')).toContain('EN 2:2027, which covers another thing')
    vi.doUnmock('./ai-act-explainers/harmonised-standards')
    vi.resetModules()
  })

  it('rests on Article 40 being in the pinned corpus', () => {
    expect(Object.keys(RULE_PACK.manifest.corpus)).toContain('40')
  })
})

describe('result and export', () => {
  it('adds the trigger and the section on a high-risk result', () => {
    const result = evaluateAssessment(highRisk, '2026-11-29')
    expect(result.classification).toBe('Likely high-risk')
    expect(result.reviewTriggers).toContain(harmonisedStandardTrigger())
    const md = complianceCheckerMarkdown(result, highRisk, [])
    expect(md).toContain('## Compliance evidence and governance evidence')
    expect(md).toContain(harmonisedStandardTrigger())
  })

  it('adds neither on a minimal-risk result', () => {
    const result = evaluateAssessment(minimal, '2026-11-29')
    expect(result.classification).not.toBe('Likely high-risk')
    expect(result.reviewTriggers.join(' ')).not.toMatch(/harmonised standard/)
    expect(complianceCheckerMarkdown(result, minimal, [])).not.toContain('Compliance evidence and governance evidence')
    expect(evidenceLineMarkdown(result.classification)).toBe('')
  })
})
