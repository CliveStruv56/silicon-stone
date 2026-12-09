import { describe, expect, it } from 'vitest'
import { buildWorkingMap, DEFAULT_PACK, EMPTY_ANSWERS, offeredJobs, offeredQuestions, type MapPack } from './engine'
import { EXAMPLES } from './content/examples'
import { CORE_THINGS } from './content/core'
import { NEED_PHRASES } from './content/jobs'
import { MAP_PACK_VERSION } from './content/version'
import type { Answers, JobStatus, SectorId, SupplierAnswer, SwitchAnswer, Thing, WhereId } from './types'

const example = (id: string) => {
  const found = EXAMPLES.find((e) => e.id === id)
  if (!found) throw new Error(`no example ${id}`)
  return found.answers
}

const noteRules = (answers: Answers) =>
  buildWorkingMap(answers)
    .jobs.flatMap((j) => j.notes.map((n) => `${j.job.id}:${n.rule}`))
    .sort()

describe('golden cases (build specification v0.2, section 10)', () => {
  // Expected values are typed here from the specification, not read from the engine.
  it('a maker of industrial parts: core + Making things + AI things, J2 on the people job, F1 F2 F3', () => {
    const r = buildWorkingMap(example('parts-maker'))
    expect(r.things).toHaveLength(16)
    expect(r.things.filter((t) => t.source === 'sector').map((t) => t.id).sort()).toEqual(
      ['batch', 'certificate', 'part', 'production_line'],
    )
    expect(r.things.some((t) => t.id === 'ai_job') && r.things.some((t) => t.id === 'ai_tool')).toBe(true)
    expect(noteRules(example('parts-maker'))).toEqual(['choose-people:J2'])
    expect(r.firstMoves.map((m) => m.rule)).toEqual(['F1', 'F2', 'F3'])
  })

  it('an accountancy practice: core + Professional services + AI things, no notes, F5 F6', () => {
    const r = buildWorkingMap(example('accountancy'))
    expect(r.things).toHaveLength(15)
    expect(r.things.filter((t) => t.source === 'sector').map((t) => t.id).sort()).toEqual(
      ['client_project', 'deliverable', 'skill'],
    )
    expect(noteRules(example('accountancy'))).toEqual([])
    expect(r.firstMoves.map((m) => m.rule)).toEqual(['F5', 'F6'])
  })

  it('a heating and ventilation service firm: core + Field service + AI things, no notes, F2 F5 F6', () => {
    const r = buildWorkingMap(example('hvac-service'))
    expect(r.things).toHaveLength(17)
    expect(r.things.filter((t) => t.source === 'sector').map((t) => t.id).sort()).toEqual(
      ['equipment', 'part', 'qualification', 'site', 'visit'],
    )
    expect(noteRules(example('hvac-service'))).toEqual([])
    expect(r.firstMoves.map((m) => m.rule)).toEqual(['F2', 'F5', 'F6'])
    expect(r.trimmed).toEqual([])
  })

  it('the scheduling job carries the planner check only (Clive, 30 November 2026)', () => {
    const r = buildWorkingMap(example('hvac-service'))
    const plan = r.jobs.find((j) => j.job.id === 'fs-plan-visits')!
    expect(plan.notes).toEqual([])
    expect(plan.job.flags).toEqual({})
    expect(plan.job.humanCheck).toMatch(/planner approves/)
  })

  it('every result carries the pack version', () => {
    for (const e of EXAMPLES) expect(buildWorkingMap(e.answers).version).toBe(MAP_PACK_VERSION)
  })
})

describe('the rules', () => {
  const base: Answers = {
    ...EMPTY_ANSWERS,
    sector: 'something_else',
    size: 'under_50',
    where: ['uk'],
    suppliers: 'easily',
    switch: 'yes_easily',
  }

  it('Something else gives the core only, and says so', () => {
    const r = buildWorkingMap(base)
    expect(r.things.map((t) => t.id)).toEqual(CORE_THINGS.map((t) => t.id))
    expect(r.coreOnly).toBe(true)
    expect(r.rulesFired).not.toContain('S1')
  })

  it('S2 adds AI job and AI tool only when a job is chosen', () => {
    expect(buildWorkingMap(base).things.some((t) => t.source === 'jobs')).toBe(false)
    const r = buildWorkingMap({ ...base, jobs: { draft: 'would_like' } })
    expect(r.things.filter((t) => t.source === 'jobs').map((t) => t.id)).toEqual(['ai_job', 'ai_tool'])
    expect(r.links.find((l) => l.id === 'ai-job-works-on')?.sentence).toBe('An AI job works on people and records.')
  })

  it('S3 fires on "We could not" and "Not sure", adds the detail and highlights supplier links', () => {
    for (const suppliers of ['could_not', 'not_sure'] as SupplierAnswer[]) {
      const r = buildWorkingMap({ ...base, suppliers })
      expect(r.extraDetails.supplier).toEqual(['what we would do if they stopped'])
      expect(r.highlightedLinks.length).toBeGreaterThan(0)
      for (const id of r.highlightedLinks) expect(r.links.find((l) => l.id === id)!.things).toContain('supplier')
    }
    for (const suppliers of ['easily', 'with_effort'] as SupplierAnswer[]) {
      const r = buildWorkingMap({ ...base, suppliers })
      expect(r.extraDetails).toEqual({})
      expect(r.highlightedLinks).toEqual([])
    }
  })

  it('J2 and J3 need the EU; J4 and J5 do not', () => {
    const jobs: Record<string, JobStatus> = {
      'choose-people': 'doing_now',
      'customer-answers': 'doing_now',
      'inside-product': 'doing_now',
      'act-in-systems': 'doing_now',
    }
    expect(noteRules({ ...base, where: ['uk', 'us'], jobs })).toEqual(
      ['act-in-systems:J5', 'inside-product:J4'],
    )
    expect(noteRules({ ...base, where: ['eu'], jobs })).toEqual(
      ['act-in-systems:J5', 'choose-people:J2', 'customer-answers:J3', 'inside-product:J4'],
    )
  })

  it('jobs with no flags get no notes, wherever the firm works', () => {
    const plain = { draft: 'doing_now', find: 'doing_now', 'spot-problems': 'would_like' } as Record<string, JobStatus>
    expect(noteRules({ ...base, where: ['uk', 'eu', 'us', 'elsewhere'], jobs: plain })).toEqual([])
  })

  it('the UK or EU phrase needs people records and a UK or EU answer', () => {
    const jobs = { 'read-documents': 'doing_now' } as Record<string, JobStatus>
    const phrase = NEED_PHRASES.uk_eu
    expect(buildWorkingMap({ ...base, where: ['us'], jobs }).jobs[0].needs).not.toContain(phrase)
    expect(buildWorkingMap({ ...base, where: ['eu'], jobs }).jobs[0].needs).toContain(phrase)
    expect(buildWorkingMap({ ...base, where: ['uk'], jobs: { draft: 'doing_now' } }).jobs[0].needs).not.toContain(phrase)
  })

  it('first moves keep their order of preference and stop at three, with F6 as the fallback', () => {
    expect(buildWorkingMap(base).firstMoves.map((m) => m.rule)).toEqual(['F6'])
    const all = buildWorkingMap({
      ...base,
      switch: 'not_sure',
      suppliers: 'could_not',
      questions: ['q-supplier-stops'],
      jobs: { 'choose-people': 'doing_now', 'act-in-systems': 'doing_now' },
    })
    expect(all.firstMoves.map((m) => m.rule)).toEqual(['F1', 'F2', 'F3'])
    expect(all.firstMoves[0].text).toContain('choosing between people')
    const f4 = buildWorkingMap({ ...base, jobs: { 'act-in-systems': 'doing_now' } })
    expect(f4.firstMoves.map((m) => m.rule)).toEqual(['F4', 'F6'])
    expect(f4.firstMoves[0].text).toBe('For making changes in your systems, write down exactly what the AI may change, and what it may not.')
  })

  it('test questions: only those offered, at most five', () => {
    const many = offeredQuestions({ sector: 'field_service' }).map((q) => q.id)
    expect(many).toHaveLength(8)
    const r = buildWorkingMap({ ...base, sector: 'field_service', questions: [...many, 'not-a-question'] })
    expect(r.questions).toHaveLength(5)
    // A sector question is not carried over when the sector changes.
    const other = buildWorkingMap({ ...base, sector: 'making_things', questions: ['fs-repeat-visit'] })
    expect(other.questions).toEqual([])
  })

  it('a sector job is dropped when the sector changes', () => {
    const r = buildWorkingMap({ ...base, sector: 'making_things', jobs: { 'fs-plan-visits': 'doing_now' } })
    expect(r.jobs).toEqual([])
  })

  it('go-further links follow section 9', () => {
    const ids = (a: Answers) => buildWorkingMap(a).goFurther.map((g) => g.id)
    expect(ids(base)).toEqual(['scenario-modeler'])
    expect(ids({ ...base, where: ['eu', 'us'] })).toContain('policy-stress-test')
    expect(ids({ ...base, suppliers: 'with_effort' })).toContain('supply-chain-mapper')
    expect(ids({ ...base, sector: 'making_things' })).toContain('supply-chain-mapper')
    expect(ids({ ...base, jobs: { 'inside-product': 'doing_now' } })).toContain('compliance-checker')
    expect(ids({ ...base, jobs: { 'act-in-systems': 'doing_now' } })).not.toContain('compliance-checker')
  })

  it('the own question is shown back unchanged, trimmed to 200 characters', () => {
    const text = '  Which **sites** | cost most? <b>  '
    expect(buildWorkingMap({ ...base, ownQuestion: text }).ownQuestion).toBe('Which **sites** | cost most? <b>')
    expect(buildWorkingMap({ ...base, ownQuestion: 'x'.repeat(300) }).ownQuestion).toHaveLength(200)
  })
})

describe('S4: never more than 18 things, core never trimmed', () => {
  const extra = (id: string, priority: 1 | 2 | 3): Thing => ({
    id,
    name: id,
    plural: id,
    meaning: 'A test thing.',
    details: [],
    group: 'what_you_do',
    priority,
    source: 'sector',
  })
  const bigPack: MapPack = {
    ...DEFAULT_PACK,
    sectors: [
      {
        id: 'making_things',
        things: [extra('a', 1), extra('b', 3), extra('c', 2), extra('d', 1), extra('e', 3), extra('f', 2), extra('g', 1), extra('h', 1), extra('i', 1)],
        links: [{ id: 'l', things: ['b', 'customer'], sentence: 'A test link.' }],
        questions: [{ id: 'q', text: 'A test question?', crosses: ['b', 'customer'] }],
        jobs: [],
      },
    ],
  }
  const answers: Answers = { ...EMPTY_ANSWERS, sector: 'making_things', jobs: { draft: 'doing_now' }, questions: ['q'] }

  it('drops priority 3, then priority 2, and keeps core and AI things', () => {
    const r = buildWorkingMap(answers, bigPack) // 10 + 9 + 2 = 21
    expect(r.things).toHaveLength(18)
    expect(r.trimmed.sort()).toEqual(['b', 'e', 'f'])
    for (const t of CORE_THINGS) expect(r.things.map((x) => x.id)).toContain(t.id)
    expect(r.things.map((x) => x.id)).toEqual(expect.arrayContaining(['ai_job', 'ai_tool']))
    expect(r.rulesFired).toContain('S4')
    // A link or question crossing a dropped thing is not shown as crossing it.
    expect(r.links.some((l) => l.id === 'l')).toBe(false)
    expect(r.questions[0].crosses.map((t) => t.id)).toEqual(['customer'])
  })

  it('goes into priority 1 sector things rather than break the limit', () => {
    const many = Array.from({ length: 12 }, (_, i) => extra(`p${i}`, 1))
    const r = buildWorkingMap(answers, { ...bigPack, sectors: [{ ...bigPack.sectors[0], things: many }] })
    expect(r.things).toHaveLength(18)
    for (const t of CORE_THINGS) expect(r.things.map((x) => x.id)).toContain(t.id)
  })
})

describe('invariants across every answer combination that changes the result', () => {
  const sectors: SectorId[] = ['making_things', 'professional_services', 'field_service', 'something_else']
  const suppliers: SupplierAnswer[] = ['easily', 'with_effort', 'could_not', 'not_sure']
  const switches: SwitchAnswer[] = ['yes_easily', 'some_effort', 'rely_on_it', 'little_ai', 'not_sure']
  const wheres: WhereId[][] = [[], ['uk'], ['eu'], ['us'], ['uk', 'eu'], ['eu', 'us'], ['uk', 'eu', 'us', 'elsewhere']]

  function* everyJobSet(sector: SectorId) {
    const ids = offeredJobs({ sector }).map((j) => j.id)
    for (let mask = 0; mask < 1 << ids.length; mask++) {
      const jobs: Record<string, JobStatus> = {}
      ids.forEach((id, i) => {
        if (mask & (1 << i)) jobs[id] = i % 2 ? 'doing_now' : 'would_like'
      })
      yield jobs
    }
  }

  function check(a: Answers) {
    const r = buildWorkingMap(a)
    const present = new Set(r.things.map((t) => t.id))
    expect(r.things.length).toBeLessThanOrEqual(18)
    expect(present.size).toBe(r.things.length)
    for (const t of CORE_THINGS) expect(present.has(t.id)).toBe(true)
    for (const l of r.links) for (const id of l.things) expect(present.has(id)).toBe(true)
    for (const q of r.questions) for (const t of q.crosses) expect(present.has(t.id)).toBe(true)
    for (const j of r.jobs) for (const t of j.worksOn) expect(present.has(t.id)).toBe(true)
    for (const id of r.markedThings) expect(present.has(id)).toBe(true)
    expect(r.firstMoves.length).toBeGreaterThanOrEqual(1)
    expect(r.firstMoves.length).toBeLessThanOrEqual(3)
    for (const m of r.firstMoves) expect(m.text).not.toMatch(/\{|\}/)
    expect(r.version).toBe(MAP_PACK_VERSION)
  }

  it('holds for every set of AI jobs in every sector', () => {
    for (const sector of sectors) {
      for (const jobs of everyJobSet(sector)) {
        check({ ...EMPTY_ANSWERS, sector, where: ['uk', 'eu'], suppliers: 'not_sure', switch: 'not_sure', jobs })
      }
    }
  }, 60_000)

  it('holds for every sector, supplier, switch, region and question choice', () => {
    for (const sector of sectors) {
      const qs = offeredQuestions({ sector }).map((q) => q.id)
      for (const s of suppliers) for (const sw of switches) for (const where of wheres) {
        check({ ...EMPTY_ANSWERS, sector, suppliers: s, switch: sw, where, questions: qs.slice(0, 5), jobs: { draft: 'doing_now', 'choose-people': 'would_like' } })
        check({ ...EMPTY_ANSWERS, sector, suppliers: s, switch: sw, where })
      }
    }
  }, 60_000)

  it('is deterministic: the same answers give the same result', () => {
    for (const e of EXAMPLES) expect(buildWorkingMap(structuredClone(e.answers))).toEqual(buildWorkingMap(e.answers))
  })

  it('never notes the AI Act without a link to the Compliance Checker', () => {
    for (const sector of sectors) {
      for (const jobs of everyJobSet(sector)) {
        const r = buildWorkingMap({ ...EMPTY_ANSWERS, sector, where: ['eu'], jobs })
        for (const j of r.jobs) for (const n of j.notes) {
          if (/AI Act|dealing with AI|duties/.test(n.text)) expect(n.linksToChecker).toBe(true)
        }
        if (r.jobs.some((j) => j.notes.some((n) => n.linksToChecker))) {
          expect(r.goFurther.map((g) => g.id)).toContain('compliance-checker')
        }
      }
    }
  }, 60_000)
})
