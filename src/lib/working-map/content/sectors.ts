import type { SectorPack } from '../types'

/**
 * Phase 1 sector packs. FIRST DRAFTS from the build specification v0.2,
 * written from general knowledge, not research, and not yet tested with a
 * firm in any of these sectors. Where the specification named a test question
 * but no link that lets the map answer it, a link has been added here and is
 * marked "added in build" so it can be reviewed.
 *
 * The Field service pack never uses the word "job" for field work: a firm in
 * that sector uses "job" for a call-out. A test enforces it.
 */
export const SECTOR_PACKS: SectorPack[] = [
  {
    id: 'making_things',
    things: [
      {
        id: 'part',
        name: 'Part',
        plural: 'parts',
        meaning: 'Something that goes into a product you make.',
        details: ['name', 'supplier', 'how many sources'],
        group: 'what_you_do',
        priority: 1,
        source: 'sector',
      },
      {
        id: 'batch',
        name: 'Batch',
        plural: 'batches',
        meaning: 'A quantity of a product made in one run.',
        details: ['product', 'date made', 'production line'],
        group: 'what_you_do',
        priority: 2,
        source: 'sector',
      },
      {
        id: 'certificate',
        name: 'Certificate',
        plural: 'certificates',
        meaning: 'A document saying a product, process or management system met a standard when it was checked.',
        details: ['what it covers', 'who issued it', 'date it runs out'],
        group: 'must_do',
        priority: 2,
        source: 'sector',
      },
      {
        id: 'production_line',
        name: 'Production line',
        plural: 'production lines',
        meaning: 'Where a product is made, step by step.',
        details: ['name', 'site', 'who runs it'],
        group: 'run_on',
        priority: 3,
        source: 'sector',
      },
    ],
    links: [
      { id: 'product-built-from-parts', things: ['product', 'part'], sentence: 'A product is built from parts.' },
      { id: 'part-from-supplier', things: ['part', 'supplier'], sentence: 'A part comes from a supplier.' },
      { id: 'batch-on-line', things: ['batch', 'production_line'], sentence: 'A batch is made on a production line.' },
      // added in build: lets "Which orders used a particular batch?" be answered
      { id: 'order-from-batch', things: ['order', 'batch'], sentence: 'An order is filled from one or more batches.' },
      // added in build: lets "Which certificates run out this year?" say what they cover
      { id: 'certificate-covers-product', things: ['certificate', 'product'], sentence: 'A certificate covers a product or a process.' },
      // added in build: lets "Which steps depend on one person?" be answered
      { id: 'team-runs-line', things: ['team', 'production_line'], sentence: 'A team runs a production line.' },
    ],
    questions: [
      {
        id: 'mt-single-source-part',
        text: 'Which products contain a part from only one supplier?',
        crosses: ['product', 'part', 'supplier'],
      },
      {
        id: 'mt-certificates',
        text: 'Which certificates run out this year, and what do they cover?',
        crosses: ['certificate', 'product'],
      },
      {
        id: 'mt-batch-orders',
        text: 'Which orders used a particular batch?',
        crosses: ['order', 'batch'],
      },
      {
        id: 'mt-one-person',
        text: 'Which steps on the production line depend on one person?',
        crosses: ['production_line', 'team', 'person'],
      },
    ],
    jobs: [],
  },
  {
    id: 'professional_services',
    things: [
      {
        id: 'client_project',
        name: 'Client project',
        plural: 'client projects',
        meaning: 'A piece of work you do for a client.',
        details: ['client', 'start date', 'who leads it'],
        group: 'what_you_do',
        priority: 1,
        source: 'sector',
      },
      {
        id: 'deliverable',
        name: 'Deliverable',
        plural: 'deliverables',
        meaning: 'Something you hand over to a client.',
        details: ['project', 'date due', 'who checks it'],
        group: 'what_you_do',
        priority: 2,
        source: 'sector',
      },
      {
        id: 'skill',
        name: 'Skill',
        plural: 'skills',
        meaning: 'Something a person can do well enough to be trusted with it.',
        details: ['name', 'who has it', 'how it is shown'],
        group: 'who',
        priority: 2,
        source: 'sector',
      },
    ],
    links: [
      { id: 'project-produces-deliverables', things: ['client_project', 'deliverable'], sentence: 'A client project produces deliverables.' },
      { id: 'person-has-skills', things: ['person', 'skill'], sentence: 'A person has skills.' },
      // added in build: the next four let the sector's test questions be answered
      { id: 'project-for-customer', things: ['client_project', 'customer'], sentence: 'A client project is for one of your customers.' },
      { id: 'project-under-contract', things: ['client_project', 'contract'], sentence: 'A client project is usually covered by a contract.' },
      { id: 'person-works-on-project', things: ['person', 'client_project'], sentence: 'A person works on client projects.' },
      { id: 'project-needs-skills', things: ['client_project', 'skill'], sentence: 'A client project needs skills.' },
    ],
    questions: [
      {
        id: 'ps-one-person-skill',
        text: 'Which projects depend on one person’s skill?',
        crosses: ['client_project', 'person', 'skill'],
      },
      {
        id: 'ps-no-contract',
        text: 'Which clients have work under way with no signed contract?',
        crosses: ['customer', 'client_project', 'contract'],
      },
      {
        id: 'ps-deliverables-ai',
        text: 'Which deliverables used AI?',
        crosses: ['deliverable', 'client_project'],
      },
      {
        id: 'ps-free-next-month',
        text: 'Who is free next month with the right skill?',
        crosses: ['person', 'skill', 'client_project'],
      },
    ],
    jobs: [],
  },
  {
    id: 'field_service',
    things: [
      {
        id: 'site',
        name: 'Site',
        plural: 'sites',
        meaning: 'A place where you do work for a customer.',
        details: ['address', 'which customer', 'how to get in'],
        group: 'who',
        priority: 1,
        source: 'sector',
      },
      {
        id: 'visit',
        name: 'Visit',
        plural: 'visits',
        meaning: 'One trip to a site to do a piece of work.',
        details: ['site', 'date', 'what was done'],
        group: 'what_you_do',
        priority: 1,
        source: 'sector',
      },
      {
        id: 'equipment',
        name: 'Equipment',
        plural: 'equipment',
        meaning: 'Something at a site that you install, maintain or repair.',
        details: ['make and model', 'where it is', 'date fitted'],
        group: 'what_you_do',
        priority: 1,
        source: 'sector',
      },
      {
        id: 'part',
        name: 'Part',
        plural: 'parts',
        meaning: 'Something you fit or replace during a visit.',
        details: ['name', 'supplier', 'where stock is held'],
        group: 'what_you_do',
        priority: 2,
        source: 'sector',
      },
      {
        id: 'qualification',
        name: 'Qualification',
        plural: 'qualifications',
        meaning: 'Proof that a person is trained, approved or allowed to do a kind of work.',
        details: ['what it covers', 'who holds it', 'date it runs out'],
        group: 'must_do',
        priority: 2,
        source: 'sector',
      },
    ],
    links: [
      { id: 'customer-has-sites', things: ['customer', 'site'], sentence: 'A customer has sites.' },
      { id: 'equipment-at-site', things: ['equipment', 'site'], sentence: 'Equipment is installed at a site.' },
      { id: 'contract-covers-equipment', things: ['contract', 'equipment'], sentence: 'A contract covers equipment.' },
      { id: 'visit-to-site', things: ['visit', 'site'], sentence: 'A visit is to a site.' },
      { id: 'visit-by-person', things: ['visit', 'person'], sentence: 'A visit is carried out by a person.' },
      { id: 'visit-on-equipment', things: ['visit', 'equipment'], sentence: 'A visit works on equipment.' },
      { id: 'visit-uses-parts', things: ['visit', 'part'], sentence: 'A visit uses parts.' },
      { id: 'part-from-supplier', things: ['part', 'supplier'], sentence: 'A part comes from a supplier.' },
      { id: 'person-holds-qualifications', things: ['person', 'qualification'], sentence: 'A person holds qualifications.' },
      { id: 'visit-needs-qualification', things: ['visit', 'qualification'], sentence: 'Some visits need a qualification.' },
      { id: 'order-leads-to-visit', things: ['order', 'visit'], sentence: 'An order usually leads to a visit.' },
      { id: 'order-for-parts', things: ['order', 'part'], sentence: 'An order can be for parts alone.' },
    ],
    questions: [
      {
        id: 'fs-no-visit-planned',
        text: 'Which equipment under contract has no visit planned before its service is due?',
        crosses: ['contract', 'equipment', 'site', 'visit'],
      },
      {
        id: 'fs-one-qualified',
        text: 'Which visits next month need a qualification that only one person holds?',
        crosses: ['visit', 'qualification', 'person'],
      },
      {
        id: 'fs-single-source-part',
        text: 'Which equipment we look after depends on a part from only one supplier?',
        crosses: ['equipment', 'part', 'supplier'],
      },
      {
        id: 'fs-repeat-visit',
        text: 'Which customers have had a second visit for the same fault?',
        crosses: ['customer', 'site', 'equipment', 'visit'],
      },
    ],
    jobs: [
      {
        id: 'fs-plan-visits',
        label: 'Plan who goes where, and when',
        shortLabel: 'planning who goes where',
        example: 'a suggested schedule for tomorrow’s visits',
        kind: 'suggest',
        needsThings: ['visit', 'person', 'site', 'qualification'],
        flags: {},
        humanCheck: 'The planner approves the schedule before it goes to engineers.',
      },
      {
        id: 'fs-likely-fault',
        label: 'Suggest the likely fault and the parts to take',
        shortLabel: 'suggesting the likely fault',
        example: 'a note to the engineer before a visit',
        kind: 'suggest',
        needsThings: ['equipment', 'part', 'visit'],
        flags: {},
        humanCheck: 'The engineer decides on site.',
      },
      {
        id: 'fs-write-up-visit',
        label: 'Write up the visit from an engineer’s notes and photos',
        shortLabel: 'writing up visits',
        example: 'a draft service report',
        kind: 'draft',
        needsThings: ['visit', 'equipment', 'site'],
        flags: {},
        humanCheck: 'The engineer reads and corrects it before it is filed or sent.',
      },
    ],
    trimOrder: ['qualification', 'part'],
  },
]
