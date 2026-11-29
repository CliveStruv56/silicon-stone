import {
  AI_LITERACY_APPLIES,
  NEW_PROHIBITIONS_APPLY,
  ANNEX_I_APPLIES,
  ANNEX_III_APPLIES,
  GENERAL_APPLICATION_APPLIES,
} from '@/lib/compliance-v2/engine/dates'
import type { StatuteCitation } from './types'

/**
 * ISO/IEC 42001 to the EU AI Act, element by element: what an AI management
 * system already evidences, and what the Act adds on top of it.
 *
 * Written for the organisation that already runs ISO/IEC 42001, often on a GRC
 * platform, and has been told its controls "map to" the AI Act. The mapping is
 * real but partial, and the gap is concentrated exactly where the Act is a
 * product law rather than a management-system standard: per-system duties,
 * conformity assessment, registration and reporting to authorities.
 *
 * Two rules on content:
 *
 *  - **The AI Act side is quoted; the ISO side is not.** Every row carries a
 *    verbatim extract of the pinned corpus, string-matched by
 *    `explainers.test.ts`. ISO/IEC 42001 is copyright ISO/IEC: rows name its
 *    clauses and Annex A areas by number with a short descriptive label of our
 *    own and never reproduce its text. Annex A areas are cited at area level
 *    (A.2 to A.10), not by individual control, because control numbering is
 *    the part a summary most often gets wrong.
 *  - **`fit` is a judgement and says so.** It is this project's reading of how
 *    much of a requirement an operating 42001 system typically evidences, not
 *    a legal conclusion, and the page labels it as such. No row claims that
 *    42001 satisfies an AI Act requirement: a presumption of conformity comes
 *    only from a harmonised standard (Article 40), and 42001 is not one.
 *
 * Application dates are pack timeline labels, resolved on the page through
 * `packDate()`, which throws on a renamed entry rather than dropping the date.
 */

export type CrosswalkFit = 'strong' | 'partial' | 'none'

export const FIT_LABELS: Record<CrosswalkFit, string> = {
  strong: 'Strong overlap',
  partial: 'Partial overlap',
  none: 'No counterpart',
}

export type CrosswalkRole = 'provider' | 'deployer'

export interface CrosswalkRow {
  id: string
  /** The ISO/IEC 42001 element by number and our own label. Null on a gap row. */
  iso: { ref: string; label: string } | null
  /** What the AI Act requires, in a few words. */
  requirement: string
  aiAct: StatuteCitation
  roles: CrosswalkRole[]
  /** Pack timeline labels for when the requirement applies. */
  appliesFrom: string[]
  fit: CrosswalkFit
  /** What an operating 42001 system already gives you toward this. */
  reuse: string
  /** What the AI Act asks for beyond it. */
  adds: string
  /**
   * The NIST AI RMF 1.0 column. Silicon & Stone’s reading, not a NIST mapping (NIST has
   * has no mapping to the adopted AI Act on its crosswalk list). `refs` are subcategory or category numbers,
   * plus any AI 600-1 action cited; empty where no NIST outcome corresponds.
   * `fit` is rated on AI 100-1 only, by the method in pack row C38.
   */
  nist: {
    refs: string[]
    /** What NIST outcomes give toward the requirement. */
    reuse: string
    /** What the Act asks for beyond them. */
    adds: string
    fit: CrosswalkFit
  }
}

/**
 * Column-level facts for the NIST AI RMF column. Pack rows: C5 (label: NIST has
 * no AI Act mapping on its crosswalk list), C39 (version and date), C40 (revision in
 * progress), C43 (AI 600-1 dated July 2024), C38 (rating method).
 * `checkedAt` is the one date the page derives its "checked" line from.
 */
export const NIST_COLUMN = {
  label: 'Silicon & Stone’s reading. NIST’s crosswalk list has no mapping to the adopted AI Act.',
  checkedAt: '2026-11-29',
  versionLine:
    'The NIST ratings on this page use version 1.0 of the AI Risk Management Framework (AI RMF), which the US National Institute of Standards and Technology (NIST) published in January 2023. NIST says a revised version is in progress.',
  profileLine: 'NIST published AI 600-1, the Generative AI Profile, in July 2024.',
  functionsLine:
    'GOVERN, MAP, MEASURE and MANAGE are the framework’s four functions. A reference such as MAP 3.5 is one of its numbered subcategories (MAP 3 is a category), and one starting AI 600-1 is a suggested action from NIST’s Generative AI Profile.',
} as const

const HIGH_RISK = [ANNEX_III_APPLIES, ANNEX_I_APPLIES]

export const ISO_42001_CROSSWALK: CrosswalkRow[] = [
  {
    id: 'quality-management',
    iso: { ref: 'Clauses 4 to 10', label: 'The AI management system itself' },
    requirement: 'A quality management system for each high-risk AI system',
    aiAct: {
      corpusArticle: '17',
      locator: 'Article 17(1)',
      quote:
        'Providers of high-risk AI systems shall put a quality management system in place that ensures compliance with this Regulation.',
    },
    roles: ['provider'],
    appliesFrom: HIGH_RISK,
    fit: 'strong',
    reuse:
      'Scope, policy, roles, documented procedures, internal audit, management review and corrective action cover a large share of the aspects Article 17 lists, and the documentation discipline transfers directly.',
    adds:
      'Article 17 names content the standard does not: a strategy for regulatory compliance that covers conformity assessment and the management of modifications, the post-market monitoring system, serious-incident reporting, and handling communication with authorities and notified bodies. The harmonised route to a presumption of conformity for the quality management system is now EN 18286:2026, not ISO/IEC 42001.',
    // NIST column: pack row C17 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['GOVERN 1', 'GOVERN 1.1'],
      reuse:
        'GOVERN 1 (1.1 to 1.7) gives policies and procedures for AI risk management, and GOVERN 1.1 covers understanding legal and regulatory requirements.',
      adds:
        'NIST has no quality management system structure, no regulatory-compliance strategy for conformity assessment or modifications, and nothing on communication with authorities or notified bodies. The harmonised standard for quality management systems is EN 18286:2026.',
      fit: 'partial',
    },
  },
  {
    id: 'accountability',
    iso: { ref: 'A.3', label: 'Internal organisation' },
    requirement: 'An accountability framework for management and staff',
    aiAct: {
      corpusArticle: '17',
      locator: 'Article 17(1)(m)',
      quote:
        'an accountability framework setting out the responsibilities of the management and other staff with regard to all the aspects listed in this paragraph',
    },
    roles: ['provider'],
    appliesFrom: HIGH_RISK,
    fit: 'strong',
    reuse: 'Defined AI roles and responsibilities, and a route for raising concerns, are what Article 17(1)(m) asks for.',
    adds:
      'The responsibilities have to reach every aspect of Article 17, including the regulatory ones above, so the role map needs owners for conformity assessment, registration and incident reporting.',
    // NIST column: pack row C18 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['GOVERN 2.1', 'GOVERN 2.3'],
      reuse:
        'GOVERN 2.1 documents roles, responsibilities and lines of communication. GOVERN 2.3 has executive leadership take responsibility for AI risk decisions.',
      adds:
        'The roles must reach the Act’s regulatory duties (conformity assessment, registration, incident reporting), which NIST does not name.',
      fit: 'strong',
    },
  },
  {
    id: 'risk-management',
    iso: { ref: 'Clauses 6.1, 8.2 and 8.3', label: 'AI risk assessment and treatment' },
    requirement: 'A risk management system run across the life of each high-risk system',
    aiAct: {
      corpusArticle: '9',
      locator: 'Article 9(1)',
      quote:
        'A risk management system shall be established, implemented, documented and maintained in relation to high-risk AI systems.',
    },
    roles: ['provider'],
    appliesFrom: HIGH_RISK,
    fit: 'partial',
    reuse: 'A working risk method, defined criteria and treatment records are the raw material Article 9 builds on.',
    adds:
      'Article 9 is per system and continuous, and it is aimed at risks to health, safety and fundamental rights rather than to the organisation’s objectives. It also requires testing against metrics and thresholds defined in advance, and consideration of the effect on people under 18 and other vulnerable groups.',
    // NIST column: pack row C19 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['MAP 1 to 5', 'MEASURE 1 to 3', 'MANAGE 1'],
      reuse:
        'MAP 1 to 5 (context, categorisation, impacts), MEASURE 1 to 3 (testing, tracking over time) and MANAGE 1 (prioritise, respond, document residual risk) are per system and last the whole lifecycle. NIST names harm to individuals and society. On our reading, NIST is closer to Article 9 than 42001 is on this point.',
      adds:
        'Risk tolerance is the organisation’s own (MAP 1.5). Article 9(5) requires the residual risk of each hazard and the overall residual risk to be judged acceptable, with risks eliminated or reduced through design and development first, as far as technically feasible. AI 100-1 never mentions children, minors or people under 18, against Article 9’s attention to under-18s and vulnerable groups.',
      fit: 'strong',
    },
  },
  {
    id: 'impact-assessment',
    iso: { ref: 'Clauses 6.1.4 and 8.4, and A.5', label: 'AI system impact assessment' },
    requirement: 'A fundamental rights impact assessment, for some deployers',
    aiAct: {
      corpusArticle: '27',
      locator: 'Article 27(3)',
      quote: 'the deployer shall notify the market surveillance authority of its results',
    },
    roles: ['deployer'],
    appliesFrom: [ANNEX_III_APPLIES],
    fit: 'partial',
    reuse:
      'An impact assessment method that already considers individuals, groups and society is the closest thing in the standard to Article 27, and most of its findings carry over.',
    adds:
      'Article 27 binds only some deployers: bodies governed by public law, private entities providing public services, and deployers of the Annex III credit-scoring and life and health insurance systems. Its content is prescribed, it must be done before first use, and its results are notified to the market surveillance authority.',
    // NIST column: pack row C20 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['MAP 5.1', 'MAP 5.2', 'GOVERN 4.2'],
      reuse:
        'MAP 5.1 covers the likelihood and magnitude of each impact, MAP 5.2 engagement with affected parties, and GOVERN 4.2 documenting and communicating impacts.',
      adds:
        'NIST prescribes no content, has no “before first use” timing and no notification of results to the market surveillance authority, and it frames harms in NIST’s own terms rather than through the EU Charter of Fundamental Rights.',
      fit: 'partial',
    },
  },
  {
    id: 'data-governance',
    iso: { ref: 'A.7', label: 'Data for AI systems' },
    requirement: 'Statutory quality criteria for training, validation and testing data',
    aiAct: {
      corpusArticle: '10',
      locator: 'Article 10(3)',
      quote:
        'Training, validation and testing data sets shall be relevant, sufficiently representative, and to the best extent possible, free of errors and complete in view of the intended purpose.',
    },
    roles: ['provider'],
    appliesFrom: HIGH_RISK,
    fit: 'partial',
    reuse: 'Data management, acquisition, quality, provenance and preparation controls give you the processes Article 10 assumes.',
    adds:
      'The Act fixes the quality bar rather than leaving it to you: relevance, representativeness, freedom from error and completeness against the intended purpose, appropriate statistical properties for the people the system is used on, and an examination for possible biases.',
    // NIST column: pack row C21 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['MAP 2.3', 'MEASURE 2.11'],
      reuse:
        'MAP 2.3 names data collection and selection, including representativeness and suitability. MEASURE 2.11 evaluates fairness and bias.',
      adds:
        'NIST has no data-governance category of its own. The Act fixes the bar (relevant, sufficiently representative and, to the best extent possible, free of errors and complete in view of the intended purpose, with appropriate statistical properties) where NIST leaves criteria to the user.',
      fit: 'partial',
    },
  },
  {
    id: 'technical-documentation',
    iso: { ref: 'A.6', label: 'AI system life cycle: documentation' },
    requirement: 'Technical documentation drawn up before the system is placed on the market',
    aiAct: {
      corpusArticle: '11',
      locator: 'Article 11(1)',
      quote:
        'The technical documentation of a high-risk AI system shall be drawn up before that system is placed on the market or put into service and shall be kept up-to date.',
    },
    roles: ['provider'],
    appliesFrom: HIGH_RISK,
    fit: 'partial',
    reuse: 'Life cycle records of requirements, design, verification and deployment are the material Annex IV documentation is assembled from.',
    adds:
      'The content is prescribed by Annex IV and written for a regulator, not an auditor. SMEs, start-ups and small mid-caps may provide it in a simplified form.',
    // NIST column: pack row C22 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['MAP 1.1', 'MAP 2.2', 'MEASURE 2.1', 'MEASURE 2.9'],
      reuse:
        'Documentation outcomes run through MAP and MEASURE: MAP 1.1, MAP 2.2, MEASURE 2.1 and MEASURE 2.9.',
      adds:
        'NIST has no single technical file, no Annex IV structure, no “before placing on the market” trigger and no regulator as audience.',
      fit: 'partial',
    },
  },
  {
    id: 'record-keeping',
    iso: { ref: 'A.6', label: 'AI system life cycle: event logs' },
    requirement: 'Automatic logging built into the system',
    aiAct: {
      corpusArticle: '12',
      locator: 'Article 12(1)',
      quote: 'High-risk AI systems shall technically allow for the automatic recording of events (logs) over the lifetime of the system.',
    },
    roles: ['provider'],
    appliesFrom: HIGH_RISK,
    fit: 'partial',
    reuse: 'A logging control and its evidence show the capability exists and is reviewed.',
    adds:
      'Logging is a design property of the system for its whole lifetime, sufficient for traceability, and retention is a separate duty that sits with providers and with deployers for the logs under their control.',
    // NIST column: pack row C23 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['MEASURE 2.4'],
      reuse:
        'NIST is silent on automatic logging. The nearest outcome is MEASURE 2.4, production monitoring, which is not automatic event logging built into the system.',
      adds:
        'AI 100-1 never uses the words “log” or “logging” (our text search). AI 600-1 mentions logging once, for generative AI incident documentation.',
      fit: 'none',
    },
  },
  {
    id: 'instructions-for-use',
    iso: { ref: 'A.8', label: 'Information for interested parties' },
    requirement: 'Transparency to deployers, through instructions for use',
    aiAct: {
      corpusArticle: '13',
      locator: 'Article 13(1)',
      quote:
        'High-risk AI systems shall be designed and developed in such a way as to ensure that their operation is sufficiently transparent to enable deployers to interpret a system’s output and use it appropriately.',
    },
    roles: ['provider'],
    appliesFrom: HIGH_RISK,
    fit: 'partial',
    reuse: 'User documentation and information for interested parties are the right controls, and the right owner.',
    adds:
      'Article 13 lists what the instructions for use must contain, including the levels of accuracy and the metrics behind them, known risks, the human oversight measures and the system’s expected lifetime.',
    // NIST column: pack row C24 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['MAP 2.2', 'MEASURE 2.9', 'MANAGE 1.4'],
      reuse:
        'MAP 2.2 documents knowledge limits and how output may be used and overseen by humans. MEASURE 2.9 explains the model and interprets output in context to inform responsible use. MANAGE 1.4 documents residual risk to downstream acquirers.',
      adds:
        'Article 13 lists the content of instructions for use (accuracy levels and metrics, known risks, oversight measures, expected lifetime). NIST prescribes none of it.',
      fit: 'strong',
    },
  },
  {
    id: 'human-oversight',
    iso: { ref: 'A.9 and A.6', label: 'Use of AI systems; life cycle design' },
    requirement: 'Effective human oversight, designed into the system',
    aiAct: {
      corpusArticle: '14',
      locator: 'Article 14(1)',
      quote:
        'High-risk AI systems shall be designed and developed in such a way, including with appropriate human-machine interface tools, that they can be effectively overseen by natural persons during the period in which they are in use.',
    },
    roles: ['provider'],
    appliesFrom: HIGH_RISK,
    fit: 'partial',
    reuse: 'Intended-use boundaries and responsible-use processes show oversight is governed.',
    adds:
      'Article 14 makes oversight an engineering requirement: the people overseeing the system must be able to understand, monitor, override and interrupt it, including through a stop button or similar procedure that brings it to a safe halt.',
    // NIST column: pack row C25 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['MAP 3.5', 'GOVERN 3.2', 'MANAGE 2.4'],
      reuse:
        'MAP 3.5 covers oversight processes and GOVERN 3.2 human-AI roles. MANAGE 2.4 is close to the Act’s ability to interrupt: mechanisms and assigned responsibility to supersede, disengage or deactivate.',
      adds:
        'The Act names the means (appropriate human-machine interface tools, Article 14(1); a “stop” button or similar procedure, Article 14(4)(e)) and has the provider build oversight measures into the system where technically feasible or identify them for the deployer to implement (Article 14(3)). NIST frames oversight as organisational process and mechanisms, and names neither interface tools nor a stop button.',
      fit: 'strong',
    },
  },
  {
    id: 'accuracy-robustness',
    iso: { ref: 'A.6', label: 'AI system life cycle: verification and validation' },
    requirement: 'Accuracy, robustness and cybersecurity throughout the lifecycle',
    aiAct: {
      corpusArticle: '15',
      locator: 'Article 15(1)',
      quote:
        'High-risk AI systems shall be designed and developed in such a way that they achieve an appropriate level of accuracy, robustness, and cybersecurity, and that they perform consistently in those respects throughout their lifecycle.',
    },
    roles: ['provider'],
    appliesFrom: HIGH_RISK,
    fit: 'partial',
    reuse: 'Verification and validation before release, and an ISO/IEC 27001 programme where you run one, cover much of the method.',
    adds:
      'Accuracy levels must be declared in the instructions for use, and the system must resist AI-specific attacks by name: data poisoning, model poisoning, adversarial examples and model evasion among them.',
    // NIST column: pack row C26 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['MEASURE 2.5', 'MEASURE 2.6', 'MEASURE 2.7'],
      reuse:
        'MEASURE 2.5 covers valid and reliable, 2.6 safety and failing safely, and 2.7 security and resilience. AI 100-1 section 3 names adversarial examples and data poisoning as common security concerns, and AI 600-1 adds attack types for generative AI.',
      adds:
        'The Act requires accuracy levels and metrics to be declared in the instructions for use (Article 15(3)) and resilience against attempts to exploit vulnerabilities (Article 15(5)), with measures against named AI attacks (data poisoning, model poisoning, adversarial examples or model evasion, confidentiality attacks and model flaws) where appropriate. NIST treats these as evaluation outcomes.',
      fit: 'partial',
    },
  },
  {
    id: 'post-market-monitoring',
    iso: { ref: 'Clause 9.1 and A.6', label: 'Monitoring; operation of AI systems' },
    requirement: 'A documented post-market monitoring system',
    aiAct: {
      corpusArticle: '72',
      locator: 'Article 72(1)',
      quote:
        'Providers shall establish and document a post-market monitoring system in a manner that is proportionate to the nature of the AI technologies and the risks of the high-risk AI system.',
    },
    roles: ['provider'],
    appliesFrom: HIGH_RISK,
    fit: 'partial',
    reuse: 'Monitoring, measurement and operational monitoring controls are the base the plan is built on.',
    adds:
      'The Act wants a post-market monitoring plan that actively collects performance data over the system’s lifetime and forms part of the technical documentation. EN 18286:2026 now covers post-market monitoring processes as part of its quality management system.',
    // NIST column: pack row C27 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    // C27's Commission-guidance sentence (due 2 September 2027) is left out: the date guard in explainers.test.ts allows only pack-timeline dates.
    nist: {
      refs: ['MANAGE 4.1', 'MEASURE 3.1'],
      reuse:
        'MANAGE 4.1 is a post-deployment monitoring plan with user input, override, incident response and change management. MEASURE 3.1 tracks emergent risk in deployment.',
      adds:
        'The Act’s system must actively and systematically collect, document and analyse relevant data, and its plan is part of the Annex IV technical documentation.',
      fit: 'strong',
    },
  },
  {
    id: 'serious-incidents',
    iso: { ref: 'Clause 10.2 and A.8', label: 'Nonconformity; incident communication' },
    requirement: 'Reporting serious incidents to the authorities, on a deadline',
    aiAct: {
      corpusArticle: '73',
      locator: 'Article 73(2)',
      quote:
        'not later than 15 days after the provider or, where applicable, the deployer, becomes aware of the serious incident',
    },
    roles: ['provider'],
    appliesFrom: HIGH_RISK,
    fit: 'partial',
    reuse: 'Corrective action and a plan for communicating incidents to users give you the internal machinery.',
    adds:
      'The standard communicates incidents to users. The Act reports them to the market surveillance authorities of the Member States where they occurred, within 15 days at the latest and sooner for the gravest cases, including within 10 days of a death.',
    // NIST column: pack row C28 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['MANAGE 4.3', 'GOVERN 4.3', 'AI 600-1 MG-4.3-003'],
      reuse:
        'MANAGE 4.3 communicates incidents to relevant AI actors, including affected communities. GOVERN 4.3 enables incident identification.',
      adds:
        'NIST has no report to market surveillance authorities and no reporting deadlines. The Act sets them: at most 15 days, 2 days for a widespread infringement or a serious incident under Article 3, point (49)(b), and 10 days for a death. AI 600-1 MG-4.3-003 suggests reporting generative AI incidents “in compliance with legal and regulatory requirements”. Its examples are US regimes only (Health Insurance Portability and Accountability Act breach reporting, National Highway Traffic Safety Administration autonomous vehicle crash reporting).',
      fit: 'partial',
    },
  },
  {
    id: 'value-chain',
    iso: { ref: 'A.10', label: 'Third-party and customer relationships' },
    requirement: 'A written agreement with suppliers of integrated components',
    aiAct: {
      corpusArticle: '25',
      locator: 'Article 25(4)',
      quote:
        'shall, by written agreement, specify the necessary information, capabilities, technical access and other assistance based on the generally acknowledged state of the art',
    },
    roles: ['provider'],
    appliesFrom: HIGH_RISK,
    fit: 'strong',
    reuse: 'Allocating responsibilities with suppliers and customers is exactly what Article 25(4) formalises.',
    adds:
      'The agreement has to be written and has to secure what you need to meet your own obligations as provider. The AI Office may publish voluntary model terms for it.',
    // NIST column: pack row C30 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['GOVERN 6.1', 'GOVERN 6.2', 'MANAGE 3.1', 'MANAGE 3.2', 'AI 600-1 GV-6.1-004'],
      reuse:
        'GOVERN 6.1 and 6.2 and MANAGE 3.1 and 3.2 cover third-party and pre-trained model risk. AI 600-1 GV-6.1-004 suggests contracts and service level agreements for generative AI systems. It applies to generative AI only, so we note it but do not count it in the rating.',
      adds:
        'The Act requires a written agreement securing the information, capabilities and technical access the provider needs for its own obligations. No AI 100-1 outcome specifies, by agreement, the information and access a provider needs.',
      fit: 'none',
    },
  },
  {
    id: 'deployer-use',
    iso: { ref: 'A.9', label: 'Use of AI systems' },
    requirement: 'Using a high-risk system in line with its instructions',
    aiAct: {
      corpusArticle: '26',
      locator: 'Article 26(1)',
      quote:
        'Deployers of high-risk AI systems shall take appropriate technical and organisational measures to ensure they use such systems in accordance with the instructions for use accompanying the systems',
    },
    roles: ['deployer'],
    appliesFrom: HIGH_RISK,
    fit: 'strong',
    reuse: 'Responsible-use processes and intended-use controls are the deployer’s Article 26 duties in management-system form.',
    adds:
      'Article 26 then adds specific duties: assigning oversight to competent people, monitoring and informing the provider, keeping logs for at least six months, informing workers before use at work, and more for public bodies.',
    // NIST column: pack row C31 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['MAP 3.4', 'MEASURE 2.4', 'GOVERN 3.2', 'MANAGE 4.3', 'MANAGE 4.1', 'MEASURE 3.3'],
      reuse:
        'NIST is written for all AI actors rather than deployers as such. MAP 3.4 (operator proficiency) and MEASURE 2.4 (production monitoring) are the nearest.',
      adds:
        'NIST names nothing like keeping logs for at least six months or informing workers before use at work. It covers competent oversight staff (MAP 3.4, GOVERN 3.2) and informing the provider (MANAGE 4.3 on incidents and errors; MANAGE 4.1 and MEASURE 3.3 on feedback from users) only in general terms.',
      fit: 'partial',
    },
  },
  {
    id: 'ai-literacy',
    iso: { ref: 'Clauses 7.2 and 7.3', label: 'Competence and awareness' },
    requirement: 'AI literacy for the people who operate and use AI on your behalf',
    aiAct: {
      corpusArticle: '4',
      locator: 'Article 4(1)',
      quote:
        'Providers and deployers of AI systems shall take measures to support the development of AI literacy of their staff and other persons dealing with the operation and use of AI systems on their behalf',
    },
    roles: ['provider', 'deployer'],
    appliesFrom: [AI_LITERACY_APPLIES],
    fit: 'strong',
    reuse: 'Competence and awareness records are good evidence of literacy measures.',
    adds:
      'The duty already applies, to every AI system at every risk tier, and reaches people acting on your behalf as well as staff. It asks you to take into account the people the AI is used on, not only the people using it.',
    // NIST column: pack row C32 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['GOVERN 2.2'],
      reuse:
        'GOVERN 2.2 gives AI risk management training for personnel and partners.',
      adds:
        'Article 4, as replaced by the Digital Omnibus on AI (Regulation (EU) 2026/1744, an amending law already in force), asks for measures to support AI literacy of people dealing with AI on the organisation’s behalf, taking into account the people it is used on. NIST’s training is scoped to risk-management duties.',
      fit: 'strong',
    },
  },
  {
    id: 'classification',
    iso: null,
    requirement: 'Classifying each system, and documenting a not-high-risk conclusion',
    aiAct: {
      corpusArticle: '6',
      locator: 'Article 6(4)',
      quote:
        'A provider who considers that an AI system referred to in Annex III is not high-risk shall document its assessment before that system is placed on the market or put into service',
    },
    roles: ['provider'],
    appliesFrom: HIGH_RISK,
    fit: 'none',
    reuse: 'An AI system inventory tells you what to classify.',
    adds:
      'The standard has no risk classes. The Act classifies by statutory route, Annex I or Annex III, and a provider relying on the Article 6(3) exception must record why, and still register the system.',
    // NIST column: pack row C33 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['MAP 2.1'],
      reuse:
        'Watch the title: NIST’s MAP 2 is titled “Categorization of the AI system”, but MAP 2.1 categorises by task and method (classifiers, generative models, recommenders) and does not categorise by legal risk class.',
      adds:
        'NIST has no Annex I or Annex III routes and no documented not-high-risk conclusion.',
      fit: 'none',
    },
  },
  {
    id: 'conformity-assessment',
    iso: null,
    requirement: 'A conformity assessment of each high-risk system before it reaches the market',
    aiAct: {
      corpusArticle: '43',
      locator: 'Article 43(2)',
      quote:
        'For high-risk AI systems referred to in points 2 to 8 of Annex III, providers shall follow the conformity assessment procedure based on internal control as referred to in Annex VI',
    },
    roles: ['provider'],
    appliesFrom: HIGH_RISK,
    fit: 'none',
    reuse: 'Your audit evidence feeds it, but a management-system certificate is not a conformity assessment of a product.',
    adds:
      'Internal control under Annex VI for most Annex III systems, a notified body for biometrics unless harmonised standards are applied, and the sectoral procedure for products under Section A of Annex I, followed by a declaration of conformity and the CE marking.',
    // NIST column: pack row C34 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: [],
      reuse:
        'No NIST outcome corresponds. The AI RMF sets out outcomes rather than a procedure: NIST says actions do not constitute a checklist, nor are they necessarily an ordered set of steps.',
      adds:
        'NIST has no declaration of conformity or CE marking. Third-party “NIST assessments” are private attestations. They are not the Annex VI or Annex VII conformity assessment procedures.',
      fit: 'none',
    },
  },
  {
    id: 'registration',
    iso: null,
    requirement: 'Registration in the EU database',
    aiAct: {
      corpusArticle: '49',
      locator: 'Article 49(1)',
      quote: 'shall register themselves and their system in the EU database referred to in Article 71',
    },
    roles: ['provider'],
    appliesFrom: [ANNEX_III_APPLIES],
    fit: 'none',
    reuse: 'Nothing in the standard corresponds to it.',
    adds:
      'Providers of Annex III systems, other than critical infrastructure, register themselves and the system before placing it on the market. Some public-sector deployers register their use too.',
    // NIST column: pack row C35 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['GOVERN 1.6'],
      reuse:
        'GOVERN 1.6 is an internal AI system inventory.',
      adds:
        'Nothing in NIST corresponds to registering in the EU database.',
      fit: 'none',
    },
  },
  {
    id: 'prohibited-practices',
    iso: null,
    requirement: 'Not engaging in a prohibited practice',
    aiAct: {
      corpusArticle: '5',
      locator: 'Article 5(1)',
      quote: 'The following AI practices shall be prohibited:',
    },
    roles: ['provider', 'deployer'],
    appliesFrom: [AI_LITERACY_APPLIES, NEW_PROHIBITIONS_APPLY],
    fit: 'none',
    reuse: 'An impact assessment may surface a prohibited use, but the standard does not name any.',
    adds:
      'The Act prohibits named practices, including subliminal, purposefully manipulative or deceptive techniques that materially distort behaviour in a way that causes, or is reasonably likely to cause, significant harm; social scoring that leads to detrimental or unfavourable treatment in an unrelated social context, or to such treatment that is unjustified or disproportionate to the behaviour; and, save narrow exceptions, real-time remote biometric identification in publicly accessible spaces for law enforcement. Breaching a prohibition carries the highest penalty tier. Screen every system against the list.',
    // NIST column: pack row C36 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['MANAGE 1.1'],
      reuse:
        'NIST names no prohibited uses. Its nearest text (AI 100-1 section 1.2.3) says development and deployment should cease where risk is unacceptable, but the organisation sets that threshold (MANAGE 1.1 go/no-go).',
      adds:
        'The Act sets the list. NIST leaves the threshold to the organisation.',
      fit: 'none',
    },
  },
  {
    id: 'transparency-to-people',
    iso: null,
    requirement: 'Telling people they are dealing with an AI, and marking generated content',
    aiAct: {
      corpusArticle: '50',
      locator: 'Article 50(1)',
      quote:
        'Providers shall ensure that AI systems intended to interact directly with natural persons are designed and developed in such a way that the natural persons concerned are informed that they are interacting with an AI system',
    },
    roles: ['provider', 'deployer'],
    appliesFrom: [GENERAL_APPLICATION_APPLIES],
    fit: 'none',
    reuse: 'Information for interested parties (A.8) is the nearest control, but it is about informing users of a system, not every person it interacts with.',
    adds:
      'Specific disclosure and machine-readable marking duties for chatbots, generated content and deep fakes, at every risk tier and in application now.',
    // NIST column: pack row C37 (shared/drafts/2026-11-29-ss-nist-rmf-crosswalk-research-pack.md); fit from table 4a.
    nist: {
      refs: ['AI 600-1 GV-4.3-001'],
      reuse:
        'AI 100-1 treats transparency as a trustworthiness characteristic, including for people unaware they are interacting with a system, but has no disclosure duty. AI 600-1 adds content-provenance actions (watermarking, metadata) for generative AI. These apply to generative AI only, so we note them but do not count them in the rating.',
      adds:
        'NIST has no duty to tell people they are dealing with an AI, no machine-readable marking requirement and no deep-fake labelling.',
      fit: 'none',
    },
  },
]
