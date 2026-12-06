import type { OfferId, SectorId, SizeId, SupplierAnswer, SwitchAnswer, WhereId, JobStatus } from '../types'

/**
 * The nine questions on three screens. Every option carries a short example
 * in brackets where one helps, and every question a one-line "Why we ask"
 * note saying what the answer changes.
 */

export interface Option<T extends string> {
  id: T
  label: string
  hint?: string
}

export interface QuestionCopy<T extends string = string> {
  id: string
  label: string
  help?: string
  why: string
  options: Option<T>[]
}

export const SCREENS = [
  { id: 'business', title: 'Your business' },
  { id: 'cannot-see', title: 'What you cannot see today' },
  { id: 'ai', title: 'Where AI fits' },
] as const

export const Q_SECTOR: QuestionCopy<SectorId> = {
  id: 'sector',
  label: 'What kind of business is it?',
  why: 'Your answer adds a few things and test questions that firms like yours tend to need.',
  options: [
    { id: 'making_things', label: 'Making things', hint: 'factories, workshops, food producers' },
    { id: 'professional_services', label: 'Professional services', hint: 'accountants, lawyers, consultants, agencies' },
    { id: 'field_service', label: 'Field service', hint: "repairs, installation and maintenance at customers' sites" },
    { id: 'something_else', label: 'Something else', hint: 'you get the ten core things only' },
  ],
}

export const Q_SIZE: QuestionCopy<SizeId> = {
  id: 'size',
  label: 'How many people work there?',
  why: 'It is shown on your result for context. It does not change the map in this version.',
  options: [
    { id: 'under_50', label: 'Under 50' },
    { id: '50_249', label: '50 to 249' },
    { id: '250_999', label: '250 to 999' },
    { id: '1000_plus', label: '1,000 or more' },
  ],
}

export const Q_OFFER: QuestionCopy<OfferId> = {
  id: 'offer',
  label: 'What do you sell?',
  help: 'Pick all that apply.',
  why: 'It is shown on your result for context. It does not change the map in this version.',
  options: [
    { id: 'physical', label: 'Physical products', hint: 'goods you make or sell on' },
    { id: 'software', label: 'Software or apps' },
    { id: 'services', label: 'Services delivered by people', hint: 'consultancy, repairs, installation' },
    { id: 'subscriptions', label: 'Subscriptions or long contracts', hint: 'service plans, retainers' },
  ],
}

export const Q_WHERE: QuestionCopy<WhereId> = {
  id: 'where',
  label: 'Where do you work or sell?',
  help: 'Pick all that apply.',
  why: 'If you work in the UK or EU, some AI jobs get a note about where your information is kept. If you work in the EU, some get a note about the EU AI Act.',
  options: [
    { id: 'uk', label: 'UK' },
    { id: 'eu', label: 'EU' },
    { id: 'us', label: 'US' },
    { id: 'elsewhere', label: 'Elsewhere' },
  ],
}

export const Q_QUESTIONS = {
  id: 'questions',
  label: 'Which of these would take several people and a spreadsheet to answer?',
  help: 'Pick up to five.',
  why: 'Each question crosses several things. Your choices are marked on the map, so you can see which links matter most to you.',
  max: 5,
  limitReached: 'You have picked five. Untick one to choose another.',
  needsSector: 'Choose a kind of business on the first screen to see questions for your sector.',
}

export const Q_OWN_QUESTION = {
  id: 'own_question',
  label: 'Is there one question of your own you wish you could answer?',
  help: 'Optional. Up to 200 characters. It is shown back to you exactly as typed and is never read by the tool.',
  why: 'Your own question is often the best test of the map. You mark the things it needs yourself.',
  maxLength: 200,
  placeholder: 'For example: which of our sites cost us most to look after?',
}

export const Q_SUPPLIERS: QuestionCopy<SupplierAnswer> = {
  id: 'suppliers',
  label: 'If one of your key suppliers stopped tomorrow, how quickly could you replace them?',
  why: 'If you could not, or are not sure, the map adds a line to Supplier and highlights the links that run through it.',
  options: [
    { id: 'easily', label: 'Easily' },
    { id: 'with_effort', label: 'With effort' },
    { id: 'could_not', label: 'We could not' },
    { id: 'not_sure', label: 'Not sure' },
  ],
}

export const Q_JOBS = {
  id: 'jobs',
  label: 'Which jobs does AI do for you, or would you like it to?',
  help: 'Mark each one "Doing now" or "Would like". Leave the rest blank.',
  why: 'Each job you mark becomes a row on your AI Work Sheet, with what it needs and the check a person makes.',
  fieldServiceNote: 'Here, a job means a piece of work AI does for you, not a call-out.',
  status: {
    doing_now: 'Doing now',
    would_like: 'Would like',
  } satisfies Record<JobStatus, string>,
  exampleLead: 'For example:',
}

export const Q_SWITCH: QuestionCopy<SwitchAnswer> = {
  id: 'switch',
  label: 'If your main AI supplier doubled its price or withdrew a product tomorrow, could you move?',
  why: 'Your answer sets one short paragraph on where you appear to stand. It is drawn from this answer alone.',
  options: [
    { id: 'yes_easily', label: 'Yes, easily' },
    { id: 'some_effort', label: 'With some effort' },
    { id: 'rely_on_it', label: 'No, we rely on it' },
    { id: 'little_ai', label: 'We use very little AI' },
    { id: 'not_sure', label: 'Not sure' },
  ],
}

/** Short labels used on the result's "Your answers" line and in the Markdown export. */
export const ANSWER_LABELS = {
  sector: 'Kind of business',
  size: 'People',
  offer: 'What you sell',
  where: 'Where you work or sell',
  suppliers: 'Replacing a key supplier',
  switch: 'Moving AI supplier',
  none: 'Not answered',
}
