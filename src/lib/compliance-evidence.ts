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
    intro: 'Keep the two kinds of evidence apart in your record. Only the first kind shows the Regulation is met.',
    complianceHeading: 'Compliance evidence',
    compliance: [
      // Article 16(f).
      'The relevant conformity assessment procedure, done before the system is placed on the market or put into service.',
      // Article 11(1).
      'Technical documentation, drawn up before the system is placed on the market or put into service and kept up to date.',
      // Article 16(g).
      'The EU declaration of conformity.',
      // Article 40(1) and HARMONISED_STANDARDS.
      `A harmonised standard whose reference is published in the Official Journal gives a presumption of conformity, but only for the requirements that standard covers. So far that is ${HARMONISED_STANDARDS.map(
        (standard) => `${standard.reference}, which covers ${standard.covers}`
      ).join('; ')}.`,
    ],
    governanceHeading: 'Governance evidence',
    governance: [
      // Sources: the house framing (context pack) and the absence of 42001 or NIST from HARMONISED_STANDARDS.
      'An ISO/IEC 42001 certificate, alignment with the NIST AI RMF and your internal policies show how you manage AI.',
      'They are not AI Act compliance evidence. Neither is a harmonised standard cited in the Official Journal, so neither gives a presumption of conformity.',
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
