import { describe, expect, it } from 'vitest'

import type { AnswerRecordV2, AnswerState, AnswerValue } from '@/lib/compliance-v2/types'
import { makeAnswer } from '@/lib/compliance-v2/flow'
import { CORE_QUESTIONS, validateCatalogue } from '@/lib/compliance-v2/questions'
import { getRulePack } from '@/lib/rulepack'
import { evaluateExposure, milestone } from './engine'
import { EXPOSURE_QUESTIONS } from './questions'

const pack = getRulePack('2026-10-04')
const today = new Date('2026-10-04T12:00:00Z')

type Spec = Record<string, AnswerValue | { state: AnswerState }>

function answers(spec: Spec): AnswerRecordV2 {
  const record: AnswerRecordV2 = {}
  for (const [id, value] of Object.entries(spec)) {
    record[id] =
      value && typeof value === 'object' && !Array.isArray(value) && 'state' in value
        ? makeAnswer(id, value.state)
        : makeAnswer(id, 'answered', value as AnswerValue)
  }
  return record
}

const unknown = { state: 'unknown' as AnswerState }

const base: Spec = {
  organisation_establishment: 'uk',
  ai_market_connection: ['output_used_in_eu'],
  organisation_activity: ['used_internally_or_for_customers'],
  intended_use_family: ['chatbot_interaction'],
  employee_band: '10_49',
  system_count: '2_5',
  ai_inventory: 'no',
  ai_literacy_measures: 'no',
}

const ids = (result: ReturnType<typeof evaluateExposure>) => result.areas.map((area) => area.id)

describe('Exposure Check questions', () => {
  it('pass the v2 catalogue validator', () => {
    expect(validateCatalogue(EXPOSURE_QUESTIONS)).toEqual([])
  })

  it('keep every reused v2 question’s option values unchanged', () => {
    for (const question of EXPOSURE_QUESTIONS) {
      const original = CORE_QUESTIONS.find((item) => item.id === question.id)
      if (!original) continue
      expect(question.options?.map((option) => option.value)).toEqual(
        original.options?.map((option) => option.value),
      )
    }
  })

  it('ask no free-text question', () => {
    expect(EXPOSURE_QUESTIONS.some((question) => question.answerType === 'text')).toBe(false)
  })
})

describe('golden scenarios', () => {
  it('UK firm whose EU-facing chatbot output is used in the EU', () => {
    const result = evaluateExposure(answers(base), pack, today)
    expect(result.scope.outcome).toBe('in_scope')
    expect(result.confidence).toBe('high')
    expect(ids(result)).toEqual(['ai-literacy', 'prohibited-practices', 'transparency', 'size-relief'])
    expect(result.areas.find((area) => area.id === 'ai-literacy')?.kind).toBe('duty')
    expect(result.areas.find((area) => area.id === 'ai-literacy')?.milestoneStatus).toBe('in-force')
    expect(result.readiness).toHaveLength(2)
    expect(result.briefingFirst).toBe(false)
  })

  it('UK HR-screening deployer: a signal to check, never a classification', () => {
    const result = evaluateExposure(answers({ ...base, intended_use_family: ['employment'] }), pack, today)
    const area = result.areas.find((item) => item.id === 'possible-high-risk')
    expect(area?.kind).toBe('signal')
    expect(area?.checkFamilies).toEqual(['employment'])
    expect(area?.milestoneStatus).toBe('upcoming')
    expect(ids(result)).not.toContain('authorised-representative')
    expect(result.briefingFirst).toBe(true)
  })

  it('US provider selling an employment tool into the EU needs a representative', () => {
    const result = evaluateExposure(
      answers({
        ...base,
        organisation_establishment: 'us',
        ai_market_connection: ['placed_on_eu_market'],
        organisation_activity: ['supplied_under_own_name'],
        intended_use_family: ['employment'],
      }),
      pack,
      today,
    )
    const rep = result.areas.find((item) => item.id === 'authorised-representative')
    expect(rep?.kind).toBe('conditional')
    expect(rep?.extract).toBe('article-22-1')
    expect(result.roles[0]).toMatch(/^Provider/)
  })

  it('an EU-established provider needs no representative', () => {
    const result = evaluateExposure(
      answers({
        ...base,
        organisation_establishment: 'eu_eea',
        ai_market_connection: ['placed_on_eu_market'],
        organisation_activity: ['built_or_commissioned'],
        intended_use_family: ['employment'],
      }),
      pack,
      today,
    )
    expect(ids(result)).not.toContain('authorised-representative')
  })

  it('UK firm with no EU connection: no obligation of any kind', () => {
    const result = evaluateExposure(answers({ ...base, ai_market_connection: ['none'] }), pack, today)
    expect(result.scope.outcome).toBe('out_of_scope')
    expect(result.areas).toEqual([])
    expect(result.readiness).toEqual([])
    expect(result.revisitIf.length).toBeGreaterThan(0)
    expect(result.scope.explanation).not.toMatch(/the system/)
  })

  it('EU-established firm answering "none": uncertain, and nothing shown as owed', () => {
    const result = evaluateExposure(
      answers({ ...base, organisation_establishment: 'eu_eea', ai_market_connection: ['none'] }),
      pack,
      today,
    )
    expect(result.scope.outcome).toBe('scope_uncertain')
    expect(result.confidence).toBe('low')
    expect(result.areas.some((area) => area.kind === 'duty')).toBe(false)
  })

  it('a "not sure" on the EU connection lowers confidence and makes duties conditional', () => {
    const result = evaluateExposure(answers({ ...base, ai_market_connection: unknown }), pack, today)
    expect(result.confidence).toBe('low')
    expect(result.areas.find((area) => area.id === 'ai-literacy')?.kind).toBe('conditional')
  })

  it('large organisations get no size relief', () => {
    const result = evaluateExposure(answers({ ...base, employee_band: '750_plus' }), pack, today)
    expect(ids(result)).not.toContain('size-relief')
  })

  it('many systems leads with the Advisory Briefing', () => {
    expect(evaluateExposure(answers({ ...base, system_count: '20_plus' }), pack, today).briefingFirst).toBe(true)
  })
})

describe('invariants', () => {
  const scenarios: Spec[] = [
    base,
    { ...base, intended_use_family: ['employment', 'gpai_model', 'regulated_product', 'synthetic_content'] },
    { ...base, organisation_establishment: 'us', organisation_activity: ['built_or_commissioned'], intended_use_family: ['biometrics'] },
    { ...base, ai_market_connection: unknown },
    { ...base, organisation_establishment: unknown, ai_market_connection: unknown, organisation_activity: unknown },
  ]

  it('size relief is never a duty, and a signal never claims to be one', () => {
    for (const spec of scenarios) {
      const result = evaluateExposure(answers(spec), pack, today)
      expect(result.areas.find((area) => area.id === 'size-relief')?.kind ?? 'concession').toBe('concession')
      expect(result.areas.find((area) => area.id === 'possible-high-risk')?.kind ?? 'signal').toBe('signal')
    }
  })

  it('every dated area resolves to a milestone in the pack', () => {
    for (const spec of scenarios) {
      for (const area of evaluateExposure(answers(spec), pack, today).areas) {
        if (area.milestone) expect(pack.timeline).toContain(area.milestone)
      }
    }
  })

  it('every label the engine looks for exists in the pack', () => {
    for (const pattern of [/^Prohibited practices/i, /literacy/i, /^New prohibitions/i, /Article 50/, /^GPAI/, /^Standalone high-risk/i, /^Embedded/i]) {
      expect(() => milestone(pack, pattern)).not.toThrow()
    }
  })
})
