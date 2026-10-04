import type { AnswerRecordV2, EvaluatedScope, OrganisationSizeResult } from '@/lib/compliance-v2/types'
import { evaluateTerritorialScope } from '@/lib/compliance-v2/engine/scope'
import { evaluateOrganisationSize } from '@/lib/compliance-v2/engine/organisation-size'
import { includesAny, saidUnknown, valueOf, valuesOf } from '@/lib/compliance-v2/engine/read'
import type { RulePack } from '@/lib/rulepack'
import type { TimelineEntry } from '@/lib/ai-act-timeline'
import { parsePackDate } from '@/lib/ai-act-deadlines'
import type { ExtractId } from './extracts'

/**
 * The Exposure Check result: a pure function of the answers, the rule pack and
 * the day it is run. No model is called anywhere on this path.
 *
 * What it decides, and what it deliberately does not:
 *
 * - **Scope** comes from the v2 checker's `evaluateTerritorialScope`, unchanged.
 * - **Nothing here is a classification.** A sensitive use flags an area for a
 *   per-system check in the Compliance Checker; it never says a system is
 *   high-risk. That is v1 defect 3 (a ticked sector producing a tier), and the
 *   reason this tool can launch without the counsel review v2's decision matrix
 *   is still waiting for.
 * - **An out-of-scope result carries no obligation of any kind** (v1 defect 1),
 *   only what would bring the organisation into scope.
 * - **A scope that is not settled turns every duty conditional.** The area is
 *   still shown, because "you may owe this" is useful, but it is never shown as
 *   owed.
 * - **Size relief is a concession, never a duty.**
 * - **Every date is read from the pack timeline**, matched by label, and the
 *   match fails loudly if a future pack renames an entry.
 */

export type AreaKind = 'duty' | 'conditional' | 'signal' | 'prompt' | 'concession'
export type Confidence = 'high' | 'medium' | 'low'

export interface ExposureArea {
  id: string
  title: string
  kind: AreaKind
  summary: string
  /** A verbatim extract from the pinned corpus, where the area rests on one. */
  extract?: ExtractId
  /** Article number for the provision page, where the pack carries it. */
  article?: string
  /** The milestone this area runs from, read from the pack. */
  milestone?: TimelineEntry
  milestoneStatus?: 'in-force' | 'upcoming'
  /** Use families that should each be checked in the Compliance Checker. */
  checkFamilies?: string[]
}

export interface ExposureResult {
  scope: EvaluatedScope
  confidence: Confidence
  roles: string[]
  areas: ExposureArea[]
  readiness: string[]
  revisitIf: string[]
  size: OrganisationSizeResult
  /** True when the Advisory Briefing should lead the follow-on panel. */
  briefingFirst: boolean
}

const HIGH_RISK_FAMILIES = [
  'biometrics',
  'critical_infrastructure',
  'education',
  'employment',
  'essential_services',
  'credit_insurance',
  'emergency_dispatch',
  'law_enforcement',
  'migration_border',
  'justice_democracy',
]

const PROVIDER_ACTIVITIES = ['built_or_commissioned', 'supplied_under_own_name']

const ROLE_LABELS: Array<[string[], string]> = [
  [PROVIDER_ACTIVITIES, 'Provider, for systems you build or supply under your own name'],
  [['used_internally_or_for_customers', 'integrated_or_configured'], 'Deployer, for systems you use or configure'],
  [['imported_into_eu'], 'Importer'],
  [['distributed_or_resold'], 'Distributor'],
]

/** Find a milestone by its label. Throws, so a renamed pack entry fails the tests. */
export function milestone(pack: RulePack, pattern: RegExp): TimelineEntry {
  const entry = pack.timeline.find((item) => pattern.test(item.label))
  if (!entry) throw new Error(`Exposure Check: no timeline entry matches ${pattern}`)
  return entry
}

export function evaluateExposure(answers: AnswerRecordV2, pack: RulePack, today: Date): ExposureResult {
  const scope = evaluateTerritorialScope(answers)
  const size = evaluateOrganisationSize(answers)
  const activities = valuesOf(answers, 'organisation_activity')
  const families = valuesOf(answers, 'intended_use_family')
  const establishment = valueOf(answers, 'organisation_establishment')

  const roles = ROLE_LABELS.filter(([values]) => activities.some((value) => values.includes(value))).map(
    ([, label]) => label,
  )

  const confidence: Confidence =
    ['organisation_establishment', 'ai_market_connection', 'organisation_activity'].some((id) =>
      saidUnknown(answers, id),
    ) || scope.outcome === 'scope_uncertain'
      ? 'low'
      : scope.outcome === 'likely_in_scope' || saidUnknown(answers, 'intended_use_family')
        ? 'medium'
        : 'high'

  if (scope.outcome === 'out_of_scope') {
    return {
      // v2's explanation speaks of one system; this result is about all of them.
      scope: {
        ...scope,
        explanation:
          'On these answers, none of your AI systems has a connection to the EU, so the EU AI Act does not apply to them and nothing here is an obligation under it. Law where you operate, including UK law, may still apply.',
      },
      confidence,
      roles,
      areas: [],
      readiness: [],
      revisitIf: [
        'You start offering or selling an AI system to customers in the EU.',
        'The output of an AI system you build or use starts being used in the EU, for example about EU customers, staff or job applicants.',
        'You open an office, branch or subsidiary in the EU that uses AI systems.',
      ],
      size,
      briefingFirst: false,
    }
  }

  const settled = scope.outcome === 'in_scope' || scope.outcome === 'likely_in_scope'
  const owed = (kind: AreaKind): AreaKind => (kind === 'duty' && !settled ? 'conditional' : kind)
  const day = today.getTime()
  const status = (entry: TimelineEntry) => (parsePackDate(entry.date).getTime() <= day ? 'in-force' : 'upcoming')
  const at = (entry: TimelineEntry) => ({ milestone: entry, milestoneStatus: status(entry) as 'in-force' | 'upcoming' })

  const literacy = milestone(pack, /literacy/i)
  const prohibitions = milestone(pack, /^Prohibited practices/i)
  const newProhibitions = milestone(pack, /^New prohibitions/i)
  const transparency = milestone(pack, /Article 50/)
  const gpai = milestone(pack, /^GPAI/)
  const standalone = milestone(pack, /^Standalone high-risk/i)
  const embedded = milestone(pack, /^Embedded/i)

  const areas: ExposureArea[] = []

  areas.push({
    id: 'ai-literacy',
    title: 'AI literacy',
    kind: owed('duty'),
    summary:
      'Every provider and deployer of an AI system owes this, whatever the risk level of the system: take measures so that the people operating and using AI on your behalf understand it well enough for the context they use it in.',
    extract: 'article-4-1',
    article: '4',
    ...at(literacy),
  })

  areas.push({
    id: 'prohibited-practices',
    title: 'Prohibited practices',
    kind: 'prompt',
    summary: `Not decided here. Screen each AI system against the prohibited practices in the Compliance Checker. Two further prohibitions, on non-consensual intimate imagery and child sexual abuse material, apply from ${newProhibitions.date}.`,
    article: '5',
    ...at(prohibitions),
  })

  const sensitive = families.filter((family) => HIGH_RISK_FAMILIES.includes(family))
  if (sensitive.length) {
    areas.push({
      id: 'possible-high-risk',
      title: 'Possible high-risk uses',
      kind: 'signal',
      summary:
        'You use AI in at least one area the Act lists as potentially high-risk. That is a reason to check each system, not a classification: whether a system is high-risk depends on what it actually does. Check each one in the Compliance Checker.',
      article: '6',
      ...at(standalone),
      checkFamilies: sensitive,
    })
  }

  if (families.includes('regulated_product')) {
    areas.push({
      id: 'regulated-product',
      title: 'AI in regulated products',
      kind: 'signal',
      summary:
        'AI that forms part of a product covered by EU product-safety law can be high-risk through that route. The sectoral conformity procedure applies; check each product in the Compliance Checker.',
      article: '6',
      ...at(embedded),
      checkFamilies: ['regulated_product'],
    })
  }

  const interacting = families.filter((family) => ['chatbot_interaction', 'synthetic_content'].includes(family))
  if (interacting.length) {
    areas.push({
      id: 'transparency',
      title: 'Transparency for chatbots and generated content',
      kind: 'conditional',
      summary: families.includes('synthetic_content')
        ? `People must be told when they are dealing with an AI system, and AI-generated or manipulated content must be marked, with duties split between providers and deployers. Generative systems already on the market before this date have until ${newProhibitions.date} for machine-readable marking.`
        : 'People must be told when they are dealing with an AI system rather than a person, unless that is obvious from the context. The duties are split between providers and deployers.',
      article: '50',
      ...at(transparency),
      checkFamilies: interacting,
    })
  }

  if (families.includes('gpai_model')) {
    areas.push({
      id: 'gpai',
      title: 'General-purpose AI models',
      kind: 'signal',
      summary:
        'Providers of general-purpose AI models have owed duties on documentation, copyright policy and training-data summaries since this date. These sit in Chapter V, which the Compliance Checker does not yet assess.',
      ...at(gpai),
    })
  }

  const outsideUnion = establishment !== undefined && establishment !== 'eu_eea'
  const providesHighRisk =
    includesAny(answers, 'organisation_activity', PROVIDER_ACTIVITIES) &&
    (sensitive.length > 0 || families.includes('regulated_product'))
  if (outsideUnion && providesHighRisk) {
    areas.push({
      id: 'authorised-representative',
      title: 'EU authorised representative',
      kind: 'conditional',
      summary:
        'If any system you supply turns out to be high-risk, you will need a representative established in the EU, appointed in writing, before you make it available there.',
      extract: 'article-22-1',
      article: '22',
      ...at(sensitive.length > 0 ? standalone : embedded),
    })
  }

  if (size.band && size.band !== 'large') {
    areas.push({
      id: 'size-relief',
      title: 'Proportionate treatment for smaller organisations',
      kind: 'concession',
      summary: `${size.summary} Smaller organisations get simplified documentation, priority access to regulatory sandboxes and lower fine ceilings. These change the form of a duty, never whether it is owed.`,
      article: '99',
    })
  }

  const readiness: string[] = []
  const inventory = valueOf(answers, 'ai_inventory')
  if (inventory !== 'yes') {
    readiness.push(
      'Start with a list of every AI system you build or use, its purpose and its supplier. Every other step depends on it.',
    )
  }
  const literacyAnswer = valueOf(answers, 'ai_literacy_measures')
  if (literacyAnswer !== 'yes') {
    readiness.push(
      'AI literacy is already owed. Short, system-specific guidance for the people who use each tool is a reasonable first measure.',
    )
  }

  const count = valueOf(answers, 'system_count')
  const briefingFirst = settled && (sensitive.length > 0 || count === '6_20' || count === '20_plus')

  return { scope, confidence, roles, areas, readiness, revisitIf: [], size, briefingFirst }
}
