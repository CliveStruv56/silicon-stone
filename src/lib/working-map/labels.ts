import { Q_OFFER, Q_SECTOR, Q_SIZE, Q_SUPPLIERS, Q_SWITCH, Q_WHERE, ANSWER_LABELS } from './content/questions'
import type { Option } from './content/questions'
import type { Answers } from './types'

function labelOf<T extends string>(options: Option<T>[], id: T | null): string {
  if (!id) return ANSWER_LABELS.none
  return options.find((o) => o.id === id)?.label ?? ANSWER_LABELS.none
}

function labelsOf<T extends string>(options: Option<T>[], ids: T[]): string {
  if (ids.length === 0) return ANSWER_LABELS.none
  return options.filter((o) => ids.includes(o.id)).map((o) => o.label).join(', ')
}

/** The visitor's answers as label/value pairs, for the result and the export. */
export function answerSummary(answers: Answers): [string, string][] {
  return [
    [ANSWER_LABELS.sector, labelOf(Q_SECTOR.options, answers.sector)],
    [ANSWER_LABELS.size, labelOf(Q_SIZE.options, answers.size)],
    [ANSWER_LABELS.offer, labelsOf(Q_OFFER.options, answers.offer)],
    [ANSWER_LABELS.where, labelsOf(Q_WHERE.options, answers.where)],
    [ANSWER_LABELS.suppliers, labelOf(Q_SUPPLIERS.options, answers.suppliers)],
    [ANSWER_LABELS.switch, labelOf(Q_SWITCH.options, answers.switch)],
  ]
}

/** Fill `{name}` placeholders in a content string. */
export function fill(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (whole, key: string) => (key in values ? String(values[key]) : whole))
}
