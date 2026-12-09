import type { Link, TestQuestion, Thing } from '../types'

/**
 * The ten core things every Working Map starts with. Core is never trimmed.
 * First draft from the build specification v0.2 (29 November 2026); not yet
 * reviewed by the people who will use it.
 */
export const CORE_THINGS: Thing[] = [
  {
    id: 'customer',
    name: 'Customer',
    plural: 'customers',
    meaning: 'Someone who buys from you (your clients, if you call them that).',
    details: ['name', 'type', 'who looks after them'],
    group: 'who',
    priority: 1,
    source: 'core',
  },
  {
    id: 'supplier',
    name: 'Supplier',
    plural: 'suppliers',
    meaning: 'Someone you buy from.',
    details: ['name', 'what they supply', 'how hard they are to replace'],
    group: 'who',
    priority: 1,
    source: 'core',
  },
  {
    id: 'person',
    name: 'Person',
    plural: 'people',
    meaning: 'Someone who works in or for the business.',
    details: ['name', 'role', 'team'],
    group: 'who',
    priority: 1,
    source: 'core',
  },
  {
    id: 'team',
    name: 'Team',
    plural: 'teams',
    meaning: 'A group of people with shared work.',
    details: ['name', 'who leads it'],
    group: 'who',
    priority: 1,
    source: 'core',
  },
  {
    id: 'product',
    name: 'Product or service',
    plural: 'products and services',
    meaning: 'Something you sell.',
    details: ['name', 'kind'],
    group: 'what_you_do',
    priority: 1,
    source: 'core',
  },
  {
    id: 'order',
    name: 'Order',
    plural: 'orders',
    meaning: 'A customer’s commitment to buy.',
    details: ['customer', 'what was ordered', 'date'],
    group: 'what_you_do',
    priority: 1,
    source: 'core',
  },
  {
    id: 'contract',
    name: 'Contract',
    plural: 'contracts',
    meaning: 'An agreement that binds both sides, often in writing.',
    details: ['with whom', 'start', 'end'],
    group: 'what_you_do',
    priority: 1,
    source: 'core',
  },
  {
    id: 'system',
    name: 'System',
    plural: 'systems',
    meaning: 'Software that holds your records.',
    details: ['name', 'supplier', 'keeper'],
    group: 'run_on',
    priority: 1,
    source: 'core',
  },
  {
    id: 'record',
    name: 'Record',
    plural: 'records',
    meaning: 'Information you keep, such as customer files or maintenance logs.',
    details: ['what it covers', 'where it lives', 'whether it is about people'],
    group: 'run_on',
    priority: 1,
    source: 'core',
  },
  {
    id: 'obligation',
    name: 'Obligation',
    plural: 'obligations',
    meaning: 'Something you must do by law or contract.',
    details: ['where it comes from', 'what it applies to', 'keeper'],
    group: 'must_do',
    priority: 1,
    source: 'core',
  },
]

export const CORE_LINKS: Link[] = [
  { id: 'customer-places-order', things: ['customer', 'order'], sentence: 'A customer places orders.' },
  { id: 'order-for-product', things: ['order', 'product'], sentence: 'An order is for a product or service.' },
  { id: 'product-depends-supplier', things: ['product', 'supplier'], sentence: 'A product or service depends on suppliers.' },
  { id: 'supplier-contract', things: ['supplier', 'contract'], sentence: 'A supplier is bound by a contract.' },
  { id: 'customer-contract', things: ['customer', 'contract'], sentence: 'A customer is bound by a contract.' },
  { id: 'person-team', things: ['person', 'team'], sentence: 'A person belongs to a team.' },
  { id: 'team-system', things: ['team', 'system'], sentence: 'A team runs systems.' },
  { id: 'system-record', things: ['system', 'record'], sentence: 'A system holds records.' },
  { id: 'system-supplier', things: ['system', 'supplier'], sentence: 'A system comes from a supplier.' },
  {
    id: 'obligation-applies',
    things: ['obligation', 'product', 'system', 'record'],
    sentence: 'An obligation applies to a product or service, a system or a record.',
  },
  { id: 'obligation-keeper', things: ['obligation', 'person'], sentence: 'Every obligation has a keeper.' },
]

/** Links that touch the Supplier; highlighted by rule S3. */
export const SUPPLIER_LINK_THING = 'supplier'

/** The four common test questions offered in Q5 for every sector. */
export const COMMON_QUESTIONS: TestQuestion[] = [
  {
    id: 'q-single-supplier',
    text: 'Which customers depend on something we buy from a single supplier?',
    crosses: ['customer', 'order', 'product', 'supplier'],
  },
  {
    id: 'q-contracts-ending',
    text: 'Which contracts end in the next three months, and who looks after each?',
    crosses: ['contract', 'person'],
  },
  {
    id: 'q-people-records',
    text: 'Which of our records are about people, and who is responsible for each?',
    crosses: ['record', 'system', 'person'],
  },
  {
    id: 'q-supplier-stops',
    text: 'If a named supplier stopped tomorrow, which orders would be hit?',
    crosses: ['supplier', 'product', 'order'],
  },
]

/** Rule S2: added when at least one AI job is chosen. */
export const AI_THINGS: Thing[] = [
  {
    id: 'ai_job',
    name: 'AI job',
    plural: 'AI jobs',
    meaning: 'A piece of work that AI does for you, described by what it needs.',
    details: ['what it needs', 'the check a person makes', 'keeper'],
    group: 'what_you_do',
    priority: 1,
    source: 'jobs',
  },
  {
    id: 'ai_tool',
    name: 'AI tool',
    plural: 'AI tools',
    meaning: 'The AI product or service that does an AI job today.',
    details: ['name', 'supplier', 'which AI jobs use it'],
    group: 'run_on',
    priority: 1,
    source: 'jobs',
  },
]

/**
 * Rule S2 links. `{things}` in the first is replaced with the things the
 * chosen jobs work on, written as a plain list ("customers, orders and records").
 */
export const AI_WORKS_ON_TEMPLATE = 'An AI job works on {things}.'
export const AI_LINKS: Link[] = [
  { id: 'ai-job-done-by-tool', things: ['ai_job', 'ai_tool'], sentence: 'An AI job is done by an AI tool.' },
  { id: 'ai-tool-supplier', things: ['ai_tool', 'supplier'], sentence: 'An AI tool comes from a supplier.' },
  { id: 'ai-job-keeper', things: ['ai_job', 'person'], sentence: 'Every AI job has a keeper.' },
]

/** Rule S3: the detail added to Supplier when a key supplier could not easily be replaced. */
export const SUPPLIER_STOP_DETAIL = 'what we would do if they stopped'

/** The largest map the tool will show. Core is never trimmed. */
export const MAX_THINGS = 18
