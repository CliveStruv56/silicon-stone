/**
 * Working Map Starter: the rules.
 *
 * `buildWorkingMap(answers)` is a pure, deterministic function: the same
 * answers and the same map pack always give the same result. It runs in the
 * browser, sends nothing anywhere and calls no language model. Every sentence
 * it returns is taken from `content/`; this file only chooses and assembles.
 *
 * Rule ids follow the build specification v0.2, section 6:
 *   S1 to S4  the map      J1 to J5  the AI jobs      F1 to F6  first moves
 */
import {
  AI_LINKS,
  AI_THINGS,
  AI_WORKS_ON_TEMPLATE,
  COMMON_QUESTIONS,
  CORE_LINKS,
  CORE_THINGS,
  MAX_THINGS,
  SUPPLIER_LINK_THING,
  SUPPLIER_STOP_DETAIL,
} from './content/core'
import { COMMON_JOBS, NEED_ORDER, NEED_PHRASES } from './content/jobs'
import { Q_OWN_QUESTION } from './content/questions'
import { FIRST_MOVES, GO_FURTHER, GROUPS, JOB_NOTES, STAND } from './content/result-copy'
import { SECTOR_PACKS } from './content/sectors'
import { MAP_PACK_VERSION } from './content/version'
import type {
  Answers,
  FirstMove,
  GoFurtherLink,
  Job,
  JobNote,
  Link,
  MoveRuleId,
  NeedId,
  ResultJob,
  SectorPack,
  TestQuestion,
  Thing,
  WorkingMapResult,
} from './types'

export interface MapPack {
  version: string
  coreThings: Thing[]
  coreLinks: Link[]
  commonQuestions: TestQuestion[]
  aiThings: Thing[]
  aiLinks: Link[]
  aiWorksOnTemplate: string
  commonJobs: Job[]
  sectors: SectorPack[]
  maxThings: number
}

export const DEFAULT_PACK: MapPack = {
  version: MAP_PACK_VERSION,
  coreThings: CORE_THINGS,
  coreLinks: CORE_LINKS,
  commonQuestions: COMMON_QUESTIONS,
  aiThings: AI_THINGS,
  aiLinks: AI_LINKS,
  aiWorksOnTemplate: AI_WORKS_ON_TEMPLATE,
  commonJobs: COMMON_JOBS,
  sectors: SECTOR_PACKS,
  maxThings: MAX_THINGS,
}

export const MAX_TEST_QUESTIONS = 5
export const MAX_FIRST_MOVES = 3
export const OWN_QUESTION_MAX = Q_OWN_QUESTION.maxLength

export const EMPTY_ANSWERS: Answers = {
  sector: null,
  size: null,
  offer: [],
  where: [],
  questions: [],
  ownQuestion: '',
  suppliers: null,
  jobs: {},
  switch: null,
}

export function sectorPackFor(answers: Pick<Answers, 'sector'>, pack: MapPack = DEFAULT_PACK): SectorPack | null {
  if (!answers.sector || answers.sector === 'something_else') return null
  return pack.sectors.find((s) => s.id === answers.sector) ?? null
}

/** The test questions offered in Q5: four common, plus four from the sector pack. */
export function offeredQuestions(answers: Pick<Answers, 'sector'>, pack: MapPack = DEFAULT_PACK): TestQuestion[] {
  return [...pack.commonQuestions, ...(sectorPackFor(answers, pack)?.questions ?? [])]
}

/** The AI jobs offered in Q8: the common jobs, plus the sector pack's own. */
export function offeredJobs(answers: Pick<Answers, 'sector'>, pack: MapPack = DEFAULT_PACK): Job[] {
  return [...pack.commonJobs, ...(sectorPackFor(answers, pack)?.jobs ?? [])]
}

/** "a", "a and b", "a, b and c" */
export function plainList(items: string[]): string {
  if (items.length <= 1) return items.join('')
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

function needsFor(job: Job, answers: Answers): NeedId[] {
  const { kind, flags } = job
  const ukOrEu = answers.where.includes('uk') || answers.where.includes('eu')
  const attached: Record<NeedId, boolean> = {
    own_records: ['find', 'answer', 'read', 'suggest'].includes(kind),
    says_unknown: ['answer', 'find'].includes(kind),
    keeps_record: Boolean(flags.actsInSystems || flags.aboutPeople),
    uk_eu: Boolean(flags.usesPeopleRecords) && ukOrEu,
    person_checks: Boolean((flags.customerFacing && kind === 'draft') || flags.aboutPeople),
    final_decision: Boolean(flags.aboutPeople),
    only_written: Boolean(flags.actsInSystems),
    tell_ai: Boolean(flags.customerFacing),
    cheap: ['read', 'find'].includes(kind),
    hard_cases: ['decide', 'suggest'].includes(kind),
  }
  return NEED_ORDER.filter((id) => attached[id])
}

function notesFor(job: Job, answers: Answers): JobNote[] {
  const eu = answers.where.includes('eu')
  const notes: JobNote[] = []
  const add = (rule: JobNote['rule']) => notes.push({ rule, ...JOB_NOTES[rule] })
  if (job.flags.aboutPeople && eu) add('J2')
  if (job.flags.customerFacing && eu) add('J3')
  if (job.flags.insideProduct) add('J4')
  if (job.flags.actsInSystems) add('J5')
  return notes
}

export function buildWorkingMap(answers: Answers, pack: MapPack = DEFAULT_PACK): WorkingMapResult {
  const rulesFired: string[] = []
  const sectorPack = sectorPackFor(answers, pack)

  // S1: the sector pack.
  let things: Thing[] = [...pack.coreThings]
  if (sectorPack) {
    things.push(...sectorPack.things)
    rulesFired.push('S1')
  }

  // The chosen AI jobs, in catalogue order.
  const chosenJobs = offeredJobs(answers, pack).filter((job) => answers.jobs[job.id])

  // S2: AI job and AI tool.
  if (chosenJobs.length > 0) {
    things.push(...pack.aiThings)
    rulesFired.push('S2')
  }

  // S4: never more than the limit. Only sector things are dropped: the pack's
  // own trim order first, then priority 3, then priority 2, last listed first.
  const trimmed: string[] = []
  if (things.length > pack.maxThings) {
    const droppable = things.filter((t) => t.source === 'sector')
    const order = sectorPack?.trimOrder ?? []
    const ranked = [...droppable].sort((a, b) => {
      const ai = order.indexOf(a.id)
      const bi = order.indexOf(b.id)
      if (ai !== -1 || bi !== -1) return (ai === -1 ? Infinity : ai) - (bi === -1 ? Infinity : bi)
      if (a.priority !== b.priority) return b.priority - a.priority
      return droppable.indexOf(b) - droppable.indexOf(a)
    })
    const drop = new Set<string>()
    for (const t of ranked) {
      if (things.length - drop.size <= pack.maxThings) break
      // Priority 1 sector things go only if priorities 3 and 2 were not enough:
      // the limit of eighteen is a promise, the priorities are an order.
      drop.add(t.id)
    }
    if (drop.size > 0) {
      trimmed.push(...things.filter((t) => drop.has(t.id)).map((t) => t.name))
      things = things.filter((t) => !drop.has(t.id))
      rulesFired.push('S4')
    }
  }

  // Display order: by group, then as listed.
  const groupOrder = GROUPS.map((g) => g.id)
  things = things
    .map((t, i) => ({ t, i }))
    .sort((a, b) => groupOrder.indexOf(a.t.group) - groupOrder.indexOf(b.t.group) || a.i - b.i)
    .map(({ t }) => t)

  const present = new Set(things.map((t) => t.id))
  const byId = new Map(things.map((t) => [t.id, t]))
  const onMap = (ids: string[]) => ids.filter((id) => present.has(id)).map((id) => byId.get(id)!)

  // Links: shown only when every thing they name is on the map.
  const candidateLinks: Link[] = [...pack.coreLinks, ...(sectorPack?.links ?? [])]
  if (chosenJobs.length > 0) {
    const worksOnIds = Array.from(new Set(chosenJobs.flatMap((j) => j.needsThings))).filter((id) => present.has(id))
    const worksOnThings = things.filter((t) => worksOnIds.includes(t.id))
    candidateLinks.push({
      id: 'ai-job-works-on',
      things: ['ai_job', ...worksOnThings.map((t) => t.id)],
      sentence: pack.aiWorksOnTemplate.replace('{things}', plainList(worksOnThings.map((t) => t.plural))),
    })
    candidateLinks.push(...pack.aiLinks)
  }
  const seen = new Set<string>()
  const links = candidateLinks.filter((l) => {
    if (seen.has(l.id)) return false
    seen.add(l.id)
    return l.things.every((id) => present.has(id))
  })

  // S3: a key supplier that could not easily be replaced.
  const extraDetails: Record<string, string[]> = {}
  let highlightedLinks: string[] = []
  const supplierAtRisk = answers.suppliers === 'could_not' || answers.suppliers === 'not_sure'
  if (supplierAtRisk) {
    extraDetails[SUPPLIER_LINK_THING] = [SUPPLIER_STOP_DETAIL]
    highlightedLinks = links.filter((l) => l.things.includes(SUPPLIER_LINK_THING)).map((l) => l.id)
    rulesFired.push('S3')
  }

  // Test questions: only those offered, at most five, in the order offered.
  const offered = offeredQuestions(answers, pack)
  const questions = offered
    .filter((q) => answers.questions.includes(q.id))
    .slice(0, MAX_TEST_QUESTIONS)
    .map((question) => ({ question, crosses: onMap(question.crosses) }))
  const markedThings = Array.from(new Set(questions.flatMap((q) => q.crosses.map((t) => t.id))))

  // J1 to J5.
  const jobs: ResultJob[] = chosenJobs.map((job) => ({
    job,
    status: answers.jobs[job.id],
    worksOn: onMap(job.needsThings),
    needs: needsFor(job, answers).map((id) => NEED_PHRASES[id]),
    notes: notesFor(job, answers),
  }))
  if (jobs.length > 0) rulesFired.push('J1')
  for (const rule of ['J2', 'J3', 'J4', 'J5'] as const) {
    if (jobs.some((j) => j.notes.some((n) => n.rule === rule))) rulesFired.push(rule)
  }

  // F1 to F6: at most three, in order of preference.
  const firstPeopleJob = chosenJobs.find((j) => j.flags.aboutPeople)
  const firstActingJob = chosenJobs.find((j) => j.flags.actsInSystems)
  const moveApplies: Record<MoveRuleId, { applies: boolean; job?: Job }> = {
    F1: { applies: Boolean(firstPeopleJob), job: firstPeopleJob },
    F2: { applies: answers.switch === 'rely_on_it' || answers.switch === 'not_sure' },
    F3: { applies: supplierAtRisk },
    F4: { applies: Boolean(firstActingJob), job: firstActingJob },
    F5: { applies: questions.length > 0 },
    F6: { applies: true },
  }
  const firstMoves: FirstMove[] = (Object.keys(moveApplies) as MoveRuleId[])
    .filter((rule) => moveApplies[rule].applies)
    .slice(0, MAX_FIRST_MOVES)
    .map((rule) => {
      const { text, reason } = FIRST_MOVES[rule]
      const job = moveApplies[rule].job
      return { rule, text: job ? text.replace('{job}', job.shortLabel) : text, reason }
    })
  rulesFired.push(...firstMoves.map((m) => m.rule))

  // Go further: links into the other tools.
  const goFurther: GoFurtherLink[] = []
  const addLink = (id: GoFurtherLink['id']) => goFurther.push({ id, ...GO_FURTHER[id] })
  if (jobs.some((j) => j.notes.some((n) => n.linksToChecker))) addLink('compliance-checker')
  if ((answers.suppliers && answers.suppliers !== 'easily') || answers.sector === 'making_things') addLink('supply-chain-mapper')
  addLink('scenario-modeler')
  if (answers.where.includes('eu') && answers.where.includes('us')) addLink('policy-stress-test')

  return {
    version: pack.version,
    answers,
    things,
    links,
    highlightedLinks,
    markedThings,
    extraDetails,
    questions,
    ownQuestion: answers.ownQuestion.trim().slice(0, OWN_QUESTION_MAX),
    jobs,
    trimmed,
    coreOnly: answers.sector === 'something_else',
    stand: answers.switch ? STAND[answers.switch] : null,
    firstMoves,
    goFurther,
    rulesFired,
  }
}
