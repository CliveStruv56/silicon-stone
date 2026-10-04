import type { AnswerRecordV2 } from './types'
import { visibleQuestions } from './questions'
import { validateAnswers } from './validation/answers'

/**
 * Shape and validation for a saved, in-progress Compliance Checker v2 run.
 *
 * Owner decision, 4 October 2026 (spec §22.3): a reader may close the tab and
 * continue within 24 hours. The store, the cookie and the 24-hour expiry are
 * v1's (`checker-session.ts`), under a separate key prefix, so a v1 run and a
 * v2 run never read each other's answers.
 *
 * This is the trust boundary for an unauthenticated write endpoint, so the
 * answers go through `validateAnswers` — the same validator the report route
 * uses — and anything it rejects is dropped rather than stored. Answers that a
 * changed upstream answer has taken off the path are kept as `historical`, as
 * the flow keeps them in memory, so restoring a run restores that too.
 */

export interface CheckerSessionV2 {
  schemaVersion: 2
  answers: AnswerRecordV2
  historical: AnswerRecordV2
  /** Index into the visible questions the reader had reached. */
  index: number
  showResult: boolean
}

export function sanitiseSessionV2(input: unknown): CheckerSessionV2 {
  const source = (input && typeof input === 'object' ? input : {}) as Record<string, unknown>
  const { answers, historical: stranded } = validateAnswers(source.answers ?? {}, { retainHistorical: true })
  const kept = validateAnswers(source.historical ?? {}, { retainHistorical: true })
  const historical = { ...kept.answers, ...kept.historical, ...stranded }
  for (const id of Object.keys(answers)) delete historical[id]

  const visible = visibleQuestions(answers).length
  const index =
    typeof source.index === 'number' && Number.isFinite(source.index)
      ? Math.max(0, Math.min(Math.floor(source.index), Math.max(visible - 1, 0)))
      : 0

  return { schemaVersion: 2, answers, historical, index, showResult: source.showResult === true }
}
