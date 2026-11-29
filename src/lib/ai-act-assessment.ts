import {
  derivesProfiling,
  evaluateRuleLibrary,
  type ResultItem,
  type ResultVendorQuestion,
  type RuleFinding,
} from './ai-act-rules'
import { nowMoment, phaseOn } from './ai-act-dates'
import { RULE_PACK } from './rulepack'
import { harmonisedStandardTrigger, showsEvidenceLine } from './compliance-evidence'

export type AssessmentValue = string | string[]

export type AssessmentAnswers = Record<string, AssessmentValue>

export type Classification =
  | 'Prohibited practice'
  | 'Prohibited from 2 December 2026'
  | 'Likely high-risk'
  | 'Likely limited-risk'
  | 'Likely minimal-risk'
  | 'GPAI-related'
  | 'Out of EU scope'
  | 'Uncertain'

export type UserRole = 'Deployer' | 'Provider' | 'Both' | 'Unclear'

export type QuestionType = 'single' | 'multi' | 'text'

export interface AssessmentOption {
  label: string
  value: string
  description?: string
  /**
   * Label to use where the option is shown away from its sibling options — the
   * agentic intake's review card, which lists one question and its proposed
   * answer with no option list beneath it. "None of these" is unreadable there:
   * there is no "these". Set it only where the plain label depends on the list
   * being visible; the questionnaire always uses `label`.
   */
  reviewLabel?: string
  /** Short status chip rendered beside the label, e.g. an application date. */
  badge?: string
  /**
   * Optional sub-heading this option sits under. Consecutive options sharing a
   * group render beneath one heading; ungrouped options render flat. Used to
   * break up the ten Article 5(1) practices so the law-enforcement-scoped ones
   * are visibly scoped rather than reading as general prohibitions.
   */
  group?: string
}

export interface AssessmentQuestion {
  id: string
  section: string
  text: string
  help?: string
  type: QuestionType
  options?: AssessmentOption[]
  placeholder?: string
  required?: boolean
  showIf?: (answers: AssessmentAnswers) => boolean
}

export interface SourceReference {
  label: string
  url: string
}

export interface AssessmentResult {
  classification: Classification
  role: UserRole
  confidence: 'High' | 'Medium' | 'Low'
  score: number
  summary: string
  reasons: string[]
  missingFacts: string[]
  actions: ResultItem[]
  vendorQuestions: ResultVendorQuestion[]
  adjacentRisks: string[]
  reviewTriggers: string[]
  reportSections: string[]
  sourceReferences: SourceReference[]
  firedRules: RuleFinding[]
}

export const assessmentQuestions: AssessmentQuestion[] = [
  {
    id: 'assessment_reason',
    section: 'Context',
    text: 'Why are you assessing this AI tool today?',
    type: 'single',
    required: true,
    options: [
      { label: 'Considering a new third-party tool', value: 'new-tool' },
      { label: 'Already using it', value: 'existing-tool' },
      { label: 'Vendor changed terms, features, or model', value: 'vendor-change' },
      { label: 'Internal audit, board request, or annual review', value: 'review' },
      { label: 'Building or selling an AI product', value: 'building-product' },
    ],
  },
  {
    id: 'tool_name',
    section: 'Context',
    text: 'What is the tool or system called?',
    type: 'text',
    placeholder: 'e.g. Microsoft Copilot, HR screening vendor, support chatbot',
  },
  {
    id: 'origin',
    section: 'Role',
    text: 'Which best describes your use of the AI system?',
    type: 'single',
    required: true,
    options: [
      { label: 'We use a third-party AI tool as supplied', value: 'third-party' },
      { label: 'We configure or integrate a third-party AI tool into our workflow', value: 'integrated-third-party' },
      { label: 'We fine-tune, materially modify, rebrand, or resell it', value: 'modified-or-resold' },
      { label: 'We are building our own AI product or feature', value: 'own-product' },
      { label: 'Not sure', value: 'not-sure' },
    ],
  },
  {
    id: 'org_size',
    section: 'Role',
    text: 'How large is your organisation?',
    help: 'Optional. SMEs, start-ups and small mid-caps get proportionate treatment on documentation, quality management, sandbox access, and some fine ceilings.',
    type: 'single',
    options: [
      { label: 'Micro (under 10 staff)', value: 'micro' },
      { label: 'Small (under 50 staff)', value: 'small' },
      { label: 'Medium (under 250 staff)', value: 'medium' },
      {
        label: 'Small mid-cap',
        value: 'small-mid-cap',
        description: 'Larger than an SME but below the full large-enterprise thresholds, as defined by point (2) of the Annex to Recommendation (EU) 2025/1099. A category the Digital Omnibus brought into the AI Act.',
      },
      { label: 'Large enterprise', value: 'large' },
      { label: 'Prefer not to say', value: 'prefer-not-to-say' },
    ],
  },
  {
    id: 'eu_scope',
    section: 'Scope',
    text: 'What EU connection does this system have?',
    help: 'Select all that apply.',
    type: 'multi',
    required: true,
    options: [
      { label: 'Our organisation is in the EU', value: 'eu-org' },
      { label: 'The system is used by people in the EU', value: 'eu-users' },
      { label: 'Outputs are used for decisions affecting people in the EU', value: 'eu-outputs' },
      { label: 'We place or sell this system into the EU market', value: 'eu-market' },
      { label: 'No clear EU connection', value: 'none' },
      { label: 'Not sure', value: 'not-sure' },
    ],
  },
  {
    id: 'primary_use',
    section: 'Use Case',
    text: 'What is the main business use?',
    type: 'single',
    required: true,
    options: [
      { label: 'General productivity, drafting, research, or internal admin', value: 'general-productivity' },
      { label: 'Customer service or user-facing chatbot', value: 'customer-service' },
      { label: 'HR, recruitment, workforce management, or worker monitoring', value: 'employment' },
      { label: 'Education, training, assessment, or admissions', value: 'education' },
      { label: 'Healthcare, clinical support, triage, or medical admin', value: 'healthcare' },
      { label: 'Credit, lending, banking, insurance, or fraud decisions', value: 'financial' },
      { label: 'Biometric identification, categorisation, or emotion detection', value: 'biometrics' },
      { label: 'Critical infrastructure, safety system, or industrial control', value: 'critical-infrastructure' },
      { label: 'Legal, migration, law enforcement, or democratic process', value: 'law-justice' },
      { label: 'Generative AI product, model, or AI feature sold to others', value: 'gpai-product' },
    ],
  },
  {
    id: 'affected_people',
    section: 'Use Case',
    text: 'Who can be materially affected by the outputs?',
    type: 'multi',
    options: [
      { label: 'Employees or contractors', value: 'workers' },
      { label: 'Job applicants', value: 'applicants' },
      { label: 'Customers or consumers', value: 'customers' },
      { label: 'Patients or care recipients', value: 'patients' },
      { label: 'Students or learners', value: 'students' },
      { label: 'Members of the public', value: 'public' },
      { label: 'No individual is materially affected', value: 'none' },
    ],
  },
  {
    id: 'decision_impact',
    section: 'Impact',
    text: 'How are the AI outputs used?',
    type: 'single',
    required: true,
    options: [
      { label: 'Drafting or research only; a person makes the decision independently', value: 'assistive' },
      { label: 'Recommendations influence a human decision', value: 'recommendation' },
      { label: 'Ranks, scores, prioritises, or shortlists people or cases', value: 'ranking' },
      { label: 'Determines access, eligibility, pricing, approval, refusal, or other significant outcomes', value: 'eligibility' },
      { label: 'Automatically blocks, refuses, freezes, disciplines, or otherwise takes adverse action', value: 'automated-adverse' },
      { label: 'Controls a safety-related product, process, or infrastructure system', value: 'safety-control' },
    ],
  },
  {
    id: 'profiling_confirm',
    section: 'Impact',
    text: 'Does the system evaluate personal aspects of an individual — such as work performance, economic situation, health, preferences, reliability, behaviour, location, or movements?',
    help: 'Article 6(3) provides that an Annex III system performing profiling of natural persons is always high-risk, with no narrow-task exemption available. This question only appears when your earlier answers suggest profiling may be involved.',
    type: 'single',
    required: true,
    showIf: derivesProfiling,
    options: [
      { label: 'Yes', value: 'yes' },
      { label: 'No', value: 'no' },
      {
        label: 'Not sure',
        value: 'not-sure',
        description: 'Treated as “yes” for the classification — the conservative reading — and the result says so.',
      },
    ],
  },
  {
    id: 'human_oversight',
    section: 'Impact',
    text: 'What human oversight exists before the output affects someone?',
    type: 'single',
    required: true,
    options: [
      { label: 'Meaningful review with authority to override', value: 'meaningful' },
      { label: 'Human approval exists, but reviewers usually follow the AI', value: 'rubber-stamp' },
      { label: 'No human review before impact', value: 'none' },
      { label: 'Not sure', value: 'not-sure' },
    ],
  },
  {
    id: 'sensitive_domains',
    section: 'Risk Signals',
    text: 'Which sensitive areas are involved?',
    help: 'Select all that apply. These map closely to AI Act high-risk and prohibited-practice screening.',
    type: 'multi',
    options: [
      { label: 'Employment or worker management', value: 'employment' },
      { label: 'Education or assessment', value: 'education' },
      { label: 'Healthcare or patient triage', value: 'healthcare' },
      { label: 'Creditworthiness, lending, or access to essential private services', value: 'credit' },
      { label: 'Insurance underwriting or pricing', value: 'insurance' },
      { label: 'Public benefits or essential public services', value: 'public-services' },
      { label: 'Biometric identification or categorisation', value: 'biometrics' },
      { label: 'Critical infrastructure or safety component', value: 'critical-infrastructure' },
      { label: 'Law enforcement, migration, border control, or asylum', value: 'law-migration' },
      { label: 'Justice, legal decision support, or democratic processes', value: 'justice-democracy' },
      {
        label: 'None of these',
        value: 'none',
        reviewLabel: 'None of the listed sensitive areas',
      },
    ],
  },
  {
    id: 'prohibited_screen',
    section: 'Risk Signals',
    text: 'Does the use involve any of these red-flag practices?',
    help: 'These are the ten practices listed in Article 5(1). Two of them — the intimate-imagery and CSAM points inserted by the Digital Omnibus — apply from 2 December 2026.',
    type: 'multi',
    options: [
      {
        label: 'Subliminal, purposefully manipulative, or deceptive techniques that materially distort behaviour and cause significant harm',
        value: 'art5-a',
      },
      {
        label: 'Exploiting vulnerabilities of age, disability, or a specific social or economic situation',
        value: 'art5-b',
      },
      {
        label: 'Generating or manipulating realistic images, video, or audio of a person’s intimate parts, or of a person in sexually explicit activity, without their explicit consent',
        value: 'art5-ba',
        badge: 'Applies from 2 December 2026',
        description:
          'Placing on the market is caught only where that output is the intended purpose, or a reasonably foreseeable and reproducible outcome without significant technical modification and without adequate safety measures (Art 5(1a)). Manipulation that does not increase exposure of intimate parts or alter the nature of the activity is not caught (Art 5(1b)).',
      },
      {
        label: 'Generating or manipulating child sexual abuse material within the meaning of Article 2(c) and (e) of Directive 2011/93/EU',
        value: 'art5-bb',
        badge: 'Applies from 2 December 2026',
      },
      {
        label: 'Social scoring leading to detrimental treatment in unrelated contexts, or to disproportionate treatment',
        value: 'art5-c',
      },
      {
        label: 'Untargeted scraping of facial images from the internet or CCTV to build or expand facial recognition databases',
        value: 'art5-e',
      },
      {
        label: 'Inferring emotions in the workplace or in educational institutions, other than for medical or safety reasons',
        value: 'art5-f',
      },
      {
        label: 'Biometric categorisation deducing race, political opinions, trade union membership, religious or philosophical beliefs, sex life, or sexual orientation',
        value: 'art5-g',
      },
      {
        label: 'Predicting the risk of a person committing a criminal offence based solely on profiling or personality traits',
        value: 'art5-d',
        group: 'Law enforcement contexts',
      },
      {
        label: '“Real-time” remote biometric identification in publicly accessible spaces for law enforcement purposes',
        value: 'art5-h',
        group: 'Law enforcement contexts',
      },
      {
        label: 'None of these',
        value: 'none',
        reviewLabel: 'None of the ten Article 5(1) prohibited practices',
      },
      {
        label: 'Not sure',
        value: 'not-sure',
        reviewLabel: 'Not sure whether any Article 5(1) prohibited practice applies',
      },
    ],
  },
  {
    id: 'data_types',
    section: 'Data',
    text: 'What data does the system process?',
    type: 'multi',
    options: [
      { label: 'No personal data', value: 'none' },
      { label: 'Personal data', value: 'personal' },
      { label: 'Employee or applicant data', value: 'employee' },
      { label: 'Health data', value: 'health' },
      { label: 'Children or learner data', value: 'children' },
      { label: 'Biometric data', value: 'biometric' },
      { label: 'Other special-category or sensitive data', value: 'special-category' },
      { label: 'Not sure', value: 'not-sure' },
    ],
  },
  {
    id: 'transparency',
    section: 'Transparency',
    text: 'Does the system interact with people or generate content?',
    type: 'multi',
    options: [
      { label: 'People interact directly with an AI chatbot or assistant', value: 'chatbot' },
      { label: 'It creates synthetic images, audio, video, or deepfake-style content', value: 'synthetic-media' },
      { label: 'It generates text published externally', value: 'published-text' },
      { label: 'It detects emotion or biometric categories', value: 'emotion-biometric' },
      { label: 'None of these', value: 'none' },
    ],
  },
  {
    id: 'vendor_docs',
    section: 'Vendor Evidence',
    text: 'What AI/vendor documentation do you already have?',
    help: 'Each item maps to a specific Article, which is what makes it a procurement question rather than a wish.',
    type: 'multi',
    options: [
      { label: 'AI Act classification or intended-purpose statement', value: 'classification', description: 'Article 6(3)' },
      { label: 'Instructions for use and human oversight guidance', value: 'instructions', description: 'Article 13' },
      { label: 'Risk management system documentation', value: 'risk-management', description: 'Article 9' },
      { label: 'Data processing agreement or privacy terms', value: 'dpa', description: 'GDPR — adjacent to, not part of, the AI Act analysis' },
      { label: 'Logging, audit, or export options', value: 'logs', description: 'Articles 12 and 26(6)' },
      { label: 'EU database registration reference', value: 'registration', description: 'Article 49' },
      { label: 'Model update/change notification policy', value: 'change-policy', description: 'Article 72 post-market monitoring' },
      { label: 'None of these', value: 'none' },
      { label: 'Not sure', value: 'not-sure' },
    ],
  },
  {
    id: 'change_control',
    section: 'Ongoing Governance',
    text: 'What would trigger a reassessment?',
    help: 'This makes the output useful after AI Act dates pass.',
    type: 'multi',
    options: [
      { label: 'New department or use case', value: 'new-use' },
      { label: 'New data category or more personal data', value: 'new-data' },
      { label: 'Less human review or more automation', value: 'more-automation' },
      { label: 'Vendor model, terms, or feature changes', value: 'vendor-change' },
      { label: 'Customer, worker, or regulator complaint', value: 'complaint' },
      { label: 'Annual AI register review', value: 'annual-review' },
    ],
  },
]

export function getVisibleQuestions(answers: AssessmentAnswers): AssessmentQuestion[] {
  return assessmentQuestions.filter((question) => !question.showIf || question.showIf(answers))
}

/**
 * `asOf` is the assessment moment: an ISO day, or an ISO instant from
 * `nowMoment` (see `ai-act-dates.ts`). It defaults to now, which is right for a
 * caller running at the moment the user asks; a caller that must reproduce a
 * result (a test, a stored record, the shadow comparison) passes it.
 */
function futureSummary(toolName: string, asOf: string): string {
  const from = RULE_PACK.prohibitedPractices.find((practice) => practice.futureDated)?.appliesFrom
  // In the hours when the date has begun in some EU zones and not others, say
  // only the date: neither "not today" nor "since" holds across the Union.
  if (from && phaseOn(from, asOf) === 'between') {
    return `The selected use of ${toolName} falls under Article 5(1)(ba) or (bb) — inserted by the Digital Omnibus — and is prohibited from ${from}.`
  }
  return `${toolName} is not a prohibited practice today, but the selected use falls under Article 5(1)(ba) or (bb) — inserted by the Digital Omnibus — and is prohibited from 2 December 2026. Treat that date as a hard stop and plan the redesign or withdrawal now.`
}

export function evaluateAssessment(answers: AssessmentAnswers, asOf?: string): AssessmentResult {
  const moment = asOf ?? nowMoment()
  const ruleEvaluation = evaluateRuleLibrary(answers, moment)
  const toolName = typeof answers.tool_name === 'string' && answers.tool_name.trim()
    ? answers.tool_name.trim()
    : 'this AI system'

  // The label for a prohibition that has not yet started needs its own
  // sentence: lower-casing it would read "prohibited from 2 december 2026", and
  // the generic copy would imply a present-tense ban that does not yet exist.
  // From the date the same practice is classed 'Prohibited practice' instead
  // (see the Article 5 rule), so this branch only ever reads before it.
  const summary = ruleEvaluation.classification === 'Out of EU scope'
    ? `${toolName} appears to be outside EU AI Act territorial scope on this first-pass assessment. Document the reasoning and re-check if EU users, customers, or outputs are added.`
    : ruleEvaluation.classification === 'Prohibited from 2 December 2026'
      ? futureSummary(toolName, moment)
      : ruleEvaluation.classification === 'Prohibited practice'
        ? `${toolName} is classified as a prohibited practice on this first-pass assessment. Stop or pause the use until the position is reviewed.`
        : `${toolName} is classified as ${ruleEvaluation.classification.toLowerCase()} on this first-pass assessment. The result should be treated as an AI system record and reviewed when the use case, vendor, data, or level of automation changes.`

  return {
    classification: ruleEvaluation.classification,
    role: ruleEvaluation.role,
    confidence: ruleEvaluation.confidence,
    score: ruleEvaluation.score,
    summary,
    reasons: ruleEvaluation.reasons,
    missingFacts: ruleEvaluation.missingFacts,
    actions: ruleEvaluation.actions,
    vendorQuestions: ruleEvaluation.vendorQuestions,
    adjacentRisks: ruleEvaluation.adjacentRisks,
    reviewTriggers: showsEvidenceLine(ruleEvaluation.classification)
      ? [...ruleEvaluation.reviewTriggers, harmonisedStandardTrigger()]
      : ruleEvaluation.reviewTriggers,
    reportSections: ruleEvaluation.reportSections,
    sourceReferences: ruleEvaluation.sourceReferences,
    firedRules: ruleEvaluation.firedRules,
  }
}
