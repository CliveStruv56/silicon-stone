import type { Job, NeedId } from '../types'

/**
 * The ten common AI jobs offered in Q8 for every sector. Labels, kinds,
 * things and flags follow the build specification v0.2; the examples and the
 * checks a person makes were written in build and are first drafts.
 * No job names an AI product, model or vendor; a test enforces it.
 */
export const COMMON_JOBS: Job[] = [
  {
    id: 'draft',
    label: 'Draft emails, reports and summaries',
    shortLabel: 'drafting',
    example: 'a first draft of a monthly report',
    kind: 'draft',
    needsThings: ['person', 'record'],
    flags: {},
    humanCheck: 'A person reads and corrects it before it goes out.',
  },
  {
    id: 'find',
    label: 'Find things in our own documents',
    shortLabel: 'finding things in your documents',
    example: 'the latest version of a price list',
    kind: 'find',
    needsThings: ['record', 'system'],
    flags: {},
    humanCheck: 'A person checks the source before relying on it.',
  },
  {
    id: 'staff-answers',
    label: 'Answer staff questions about how we work',
    shortLabel: 'answering staff questions',
    example: 'how to book leave or raise a purchase order',
    kind: 'answer',
    needsThings: ['record', 'team', 'obligation'],
    flags: {},
    humanCheck: 'The person who looks after each topic checks a sample of answers regularly.',
  },
  {
    id: 'customer-answers',
    label: 'Answer customers’ questions',
    shortLabel: 'answering customers’ questions',
    example: 'a chat assistant on your website',
    kind: 'answer',
    needsThings: ['customer', 'product', 'record'],
    flags: { customerFacing: true },
    humanCheck: 'A person reviews a sample of answers each week, and customers can always reach a person.',
  },
  {
    id: 'read-documents',
    label: 'Read incoming documents (invoices, forms, orders)',
    shortLabel: 'reading incoming documents',
    example: 'taking the totals from supplier invoices',
    kind: 'read',
    needsThings: ['supplier', 'order', 'record'],
    flags: { usesPeopleRecords: true },
    humanCheck: 'A person checks anything the AI marks as unsure.',
  },
  {
    id: 'suggest-stock',
    label: 'Suggest what to stock, buy or schedule',
    shortLabel: 'suggesting what to buy',
    example: 'a suggested order for next week’s stock',
    kind: 'suggest',
    needsThings: ['product', 'order', 'supplier'],
    flags: {},
    humanCheck: 'A person approves the suggestion before anything is bought or booked.',
  },
  {
    id: 'spot-problems',
    label: 'Spot problems early (quality, fraud, faults)',
    shortLabel: 'spotting problems early',
    example: 'flagging an unusual payment',
    kind: 'suggest',
    needsThings: ['product', 'record'],
    flags: {},
    humanCheck: 'A person looks into each flag before acting on it.',
  },
  {
    id: 'choose-people',
    label: 'Help choose between people (hiring, lending, eligibility)',
    shortLabel: 'choosing between people',
    example: 'sorting applications for a vacancy',
    kind: 'decide',
    needsThings: ['person', 'record'],
    flags: { aboutPeople: true, usesPeopleRecords: true },
    humanCheck: 'A person makes the final decision and can explain it.',
  },
  {
    id: 'act-in-systems',
    label: 'Make changes in our systems for us',
    shortLabel: 'making changes in your systems',
    example: 'updating a customer record after a call',
    kind: 'act',
    needsThings: ['system', 'record', 'order'],
    flags: { actsInSystems: true },
    humanCheck: 'A person sets what it may change and reviews what it did.',
  },
  {
    id: 'inside-product',
    label: 'Work inside something we sell',
    shortLabel: 'running inside something you sell',
    example: 'a product feature that answers users’ questions',
    kind: 'varies',
    needsThings: ['product', 'customer', 'record'],
    flags: { insideProduct: true },
    humanCheck: 'A named person signs off each change before customers see it.',
  },
]

/**
 * What a job needs: a fixed list of plain phrases (rule J1). They describe
 * the job, so they hold whichever AI tool does it. They are prompts, not
 * legal findings.
 */
export const NEED_PHRASES: Record<NeedId, string> = {
  own_records: 'Must work from your own records, not general knowledge.',
  says_unknown: 'Must say when it does not know.',
  keeps_record: 'Must keep a record of what it did.',
  uk_eu: 'Must handle information about people within UK or EU data protection rules, including where it is sent.',
  person_checks: 'A person must check before anything goes out.',
  final_decision: 'A person makes the final decision.',
  only_written: 'Must only be allowed to do what is written down.',
  tell_ai: 'Should tell people they are dealing with AI, unless it is plain to them.',
  cheap: 'Cheap enough to run many times a day.',
  hard_cases: 'Good enough to be trusted with hard cases.',
}

/** Shown when no phrase applies to a job (for example a plain drafting job). */
export const NEED_NONE = 'Nothing beyond the check a person makes.'

/** The order phrases are listed in on a row. */
export const NEED_ORDER: NeedId[] = [
  'own_records',
  'says_unknown',
  'keeps_record',
  'uk_eu',
  'person_checks',
  'final_decision',
  'only_written',
  'tell_ai',
  'cheap',
  'hard_cases',
]
