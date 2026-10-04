import { describe, expect, it } from 'vitest'

import { makeAnswer } from './flow'
import { sanitiseSessionV2 } from './session-schema'
import { sanitiseSession } from '@/lib/checker-session-schema'

const answers = {
  organisation_establishment: makeAnswer('organisation_establishment', 'answered', 'uk'),
  ai_market_connection: makeAnswer('ai_market_connection', 'unknown'),
}

describe('sanitiseSessionV2', () => {
  it('keeps valid answers, including a "not sure"', () => {
    const session = sanitiseSessionV2({ answers, index: 1, showResult: false })
    expect(session.schemaVersion).toBe(2)
    expect(session.answers.organisation_establishment.value).toBe('uk')
    expect(session.answers.ai_market_connection.state).toBe('unknown')
    expect(session.answers.ai_market_connection.value).toBeNull()
  })

  it('drops unknown question ids and malformed answers rather than storing them', () => {
    const session = sanitiseSessionV2({
      answers: { ...answers, not_a_question: makeAnswer('not_a_question', 'answered', 'x'), employee_band: 'oops' },
    })
    expect(Object.keys(session.answers).sort()).toEqual(['ai_market_connection', 'organisation_establishment'])
  })

  it('drops an answer outside the question’s options', () => {
    const session = sanitiseSessionV2({
      answers: { organisation_establishment: makeAnswer('organisation_establishment', 'answered', 'mars') },
    })
    expect(session.answers).toEqual({})
  })

  it('clamps the index and survives garbage', () => {
    expect(sanitiseSessionV2({ answers, index: 999 }).index).toBeLessThan(999)
    expect(sanitiseSessionV2({ answers, index: -4 }).index).toBe(0)
    expect(sanitiseSessionV2('nonsense')).toEqual({
      schemaVersion: 2,
      answers: {},
      historical: {},
      index: 0,
      showResult: false,
    })
  })
})

describe('the v1 session store', () => {
  it('stamps a new record as v1, whatever the v2 flag says', () => {
    expect(sanitiseSession({ answers: {} }).schemaVersion).toBe(1)
  })
})
