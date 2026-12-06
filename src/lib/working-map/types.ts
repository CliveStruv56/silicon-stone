/**
 * Working Map Starter: types for the rule pack and the result.
 *
 * Everything a visitor reads lives in `content/` as data. The engine
 * (`engine.ts`) only selects and assembles it; it never writes a sentence of
 * its own, so the content can be fact-checked and corrected without touching
 * logic. No language model is involved anywhere.
 */

export type SectorId = 'making_things' | 'professional_services' | 'field_service' | 'something_else'
export type SizeId = 'under_50' | '50_249' | '250_999' | '1000_plus'
export type OfferId = 'physical' | 'software' | 'services' | 'subscriptions'
export type WhereId = 'uk' | 'eu' | 'us' | 'elsewhere'
export type SupplierAnswer = 'easily' | 'with_effort' | 'could_not' | 'not_sure'
export type SwitchAnswer = 'yes_easily' | 'some_effort' | 'rely_on_it' | 'little_ai' | 'not_sure'
export type JobStatus = 'doing_now' | 'would_like'

export type GroupId = 'who' | 'what_you_do' | 'run_on' | 'must_do'

export type ThingSource = 'core' | 'sector' | 'jobs'

export interface Thing {
  id: string
  name: string
  /** Lower-case plural, used inside sentences ("customers"). */
  plural: string
  meaning: string
  details: string[]
  group: GroupId
  /** 1 keep first, 3 drop first. Core things are never dropped whatever their priority. */
  priority: 1 | 2 | 3
  source: ThingSource
}

export interface Link {
  id: string
  /** Every thing the sentence names. The link is shown only when all are on the map. */
  things: string[]
  sentence: string
}

export interface TestQuestion {
  id: string
  text: string
  /** The things the question crosses; highlighted on the map when chosen. */
  crosses: string[]
}

export type JobKind = 'draft' | 'find' | 'read' | 'answer' | 'suggest' | 'decide' | 'act' | 'varies'

export interface JobFlags {
  aboutPeople?: boolean
  customerFacing?: boolean
  actsInSystems?: boolean
  usesPeopleRecords?: boolean
  insideProduct?: boolean
}

export interface Job {
  id: string
  label: string
  /** Used inside first-move sentences ("choosing between people"). */
  shortLabel: string
  example: string
  kind: JobKind
  needsThings: string[]
  flags: JobFlags
  humanCheck: string
}

export interface SectorPack {
  id: Exclude<SectorId, 'something_else'>
  things: Thing[]
  links: Link[]
  questions: TestQuestion[]
  jobs: Job[]
  /** Order in which S4 drops sector things if a result would exceed the limit. */
  trimOrder?: string[]
}

export interface Answers {
  sector: SectorId | null
  size: SizeId | null
  offer: OfferId[]
  where: WhereId[]
  questions: string[]
  ownQuestion: string
  suppliers: SupplierAnswer | null
  jobs: Record<string, JobStatus>
  switch: SwitchAnswer | null
}

export type NeedId =
  | 'own_records'
  | 'says_unknown'
  | 'keeps_record'
  | 'uk_eu'
  | 'person_checks'
  | 'final_decision'
  | 'only_written'
  | 'tell_ai'
  | 'cheap'
  | 'hard_cases'

export type NoteRuleId = 'J2' | 'J3' | 'J4' | 'J5'
export type MoveRuleId = 'F1' | 'F2' | 'F3' | 'F4' | 'F5' | 'F6'
export type MapRuleId = 'S1' | 'S2' | 'S3' | 'S4'

export interface JobNote {
  rule: NoteRuleId
  text: string
  /** True when the note points to the Compliance Checker. */
  linksToChecker: boolean
}

export interface ResultJob {
  job: Job
  status: JobStatus
  /** Things on the map that this job works on (chips). */
  worksOn: Thing[]
  needs: string[]
  notes: JobNote[]
}

export interface ResultQuestion {
  question: TestQuestion
  crosses: Thing[]
}

export interface FirstMove {
  rule: MoveRuleId
  text: string
  reason: string
}

export interface GoFurtherLink {
  id: 'compliance-checker' | 'supply-chain-mapper' | 'scenario-modeler' | 'policy-stress-test'
  text: string
  href: string
}

export interface WorkingMapResult {
  version: string
  answers: Answers
  /** Things grouped for display, in group order. */
  things: Thing[]
  links: Link[]
  /** Link ids to highlight (S3). */
  highlightedLinks: string[]
  /** Thing ids crossed by the chosen test questions. */
  markedThings: string[]
  /** Extra details added to a thing by a rule (S3), keyed by thing id. */
  extraDetails: Record<string, string[]>
  questions: ResultQuestion[]
  ownQuestion: string
  jobs: ResultJob[]
  trimmed: string[]
  coreOnly: boolean
  stand: string | null
  firstMoves: FirstMove[]
  goFurther: GoFurtherLink[]
  rulesFired: string[]
}

/** What the visitor types into the "in pencil" columns and keeper lines. Never read by any rule. */
export interface PencilNotes {
  jobs: Record<string, { tool?: string; switchIf?: string; keeper?: string }>
  thingKeepers: Record<string, string>
}
