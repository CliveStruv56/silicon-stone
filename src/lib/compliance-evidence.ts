import { HARMONISED_STANDARDS } from './ai-act-explainers/harmonised-standards'

/**
 * The evidence line: which evidence counts toward the AI Act and which does not.
 *
 * Shown on a likely high-risk result only. The reason is in the sources below:
 * a conformity assessment, a declaration of conformity and a presumption under
 * Article 40 are all things the Regulation attaches to high-risk systems. On a
 * limited- or minimal-risk result the same words would invent a duty, so the
 * section is hidden there rather than softened.
 *
 * It sits in TypeScript, not in the rule pack, for the reason `basis` does
 * (CLAUDE.md, "AI Act rule pack"): it is authored explanation, and the pack
 * holds the statute. Each sentence below names the provision it comes from.
 * The harmonised standards are read from `HARMONISED_STANDARDS`, the one list,
 * and never written out here.
 */

export interface EvidenceLine {
  heading: string
  intro: string
  complianceHeading: string
  compliance: string[]
  governanceHeading: string
  governance: string[]
}

/** The result classes the line is shown for. v1 and v2 spell the class differently. */
export function showsEvidenceLine(classification: string): boolean {
  return classification === 'Likely high-risk' || classification === 'likely_high_risk'
}

/** "EN 18286:2026" or "EN A and EN B" — the references, read from the list. */
function references(): string {
  const refs = HARMONISED_STANDARDS.map((standard) => standard.reference)
  if (refs.length <= 1) return refs.join('')
  return `${refs.slice(0, -1).join(', ')} and ${refs[refs.length - 1]}`
}

/**
 * The review trigger, with the cited standards read from the list.
 * Shown with the evidence line, on a likely high-risk result.
 */
export function harmonisedStandardTrigger(): string {
  return `A new harmonised standard is cited in the Official Journal. Cited so far: ${references()}.`
}

export function evidenceLine(): EvidenceLine {
  return {
    heading: 'Compliance evidence and governance evidence',
    intro: 'Keep the two kinds of evidence apart in your record. Only compliance evidence can show you meet the Regulation.',
    complianceHeading: 'Compliance evidence',
    compliance: [
      // Article 16(f).
      'If you are the provider: the relevant conformity assessment procedure, done before the system is placed on the market or put into service.',
      // Article 11(1).
      'If you are the provider: technical documentation, drawn up before the system is placed on the market or put into service and kept up to date.',
      // Article 16(g).
      'If you are the provider: the EU declaration of conformity.',
      // Article 26(1), (2), (6).
      'If you are the deployer: records that you meet your own duties. These include using the system in line with the provider’s instructions for use, assigning human oversight to people with the necessary competence, training and authority, and keeping the logs the system generates automatically, to the extent they are under your control.',
      // Article 23(1)(c) and Article 24(1).
      'If you import or distribute the system: your checks, before you place it on the market or make it available on the market, that it bears the CE marking and comes with the EU declaration of conformity and instructions for use.',
      // Article 40(1), Article 41(3) and HARMONISED_STANDARDS. "none has been adopted" is a
      // dated absence claim (fact-check 2026-11-29, EUR-Lex search for common specifications):
      // re-check it whenever HARMONISED_STANDARDS `checkedAt` moves.
      `Conformity with a harmonised standard whose reference is published in the Official Journal gives a presumption of conformity, but only to the extent the standard covers the requirements. Common specifications adopted by the Commission would work the same way. None has been adopted. Cited so far: ${HARMONISED_STANDARDS.map(
        (standard) => `${standard.reference}, which covers ${standard.covers}`
      ).join('; ')}.`,
    ],
    governanceHeading: 'Governance evidence',
    governance: [
      // Sources: the house framing (context pack). "Internal policies" is deliberately absent:
      // Article 17(1) makes written policies part of a provider's quality management system.
      'An ISO/IEC 42001 certificate and alignment with the NIST AI Risk Management Framework show how you manage AI.',
      // Neither is in HARMONISED_STANDARDS, and neither is a common specification (Article 41).
      'Neither an ISO/IEC 42001 certificate nor NIST AI Risk Management Framework alignment is AI Act compliance evidence. Neither is a harmonised standard cited in the Official Journal or a common specification, and neither gives a presumption of conformity.',
    ],
  }
}

/** The Markdown block for the export. Empty string when the line is not shown. */
export function evidenceLineMarkdown(classification: string): string {
  if (!showsEvidenceLine(classification)) return ''
  const line = evidenceLine()
  const list = (items: string[]) => items.map((item) => `- ${item}`).join('\n')
  return `## ${line.heading}
${line.intro}

**${line.complianceHeading}**
${list(line.compliance)}

**${line.governanceHeading}**
${list(line.governance)}

`
}
