import type { Answers } from '../types'

/**
 * Worked examples shown under "What a result looks like". They are the
 * build specification's golden cases for the three phase-1 sectors. Each firm
 * is invented. The expected results are asserted independently in
 * `engine.test.ts`, so an example cannot drift from what the rules give.
 */
export const EXAMPLES: { id: string; title: string; summary: string; answers: Answers }[] = [
  {
    id: 'parts-maker',
    title: 'A maker of industrial parts',
    summary: 'Making things, 250 to 999 people, UK and EU, one supplier it could not replace.',
    answers: {
      sector: 'making_things',
      size: '250_999',
      offer: ['physical'],
      where: ['uk', 'eu'],
      questions: ['mt-single-source-part', 'q-supplier-stops'],
      ownQuestion: '',
      suppliers: 'could_not',
      jobs: {
        draft: 'doing_now',
        'read-documents': 'doing_now',
        'spot-problems': 'would_like',
        'choose-people': 'would_like',
      },
      switch: 'rely_on_it',
    },
  },
  {
    id: 'accountancy',
    title: 'An accountancy practice',
    summary: 'Professional services, 50 to 249 people, UK only, suppliers that are quick to replace.',
    answers: {
      sector: 'professional_services',
      size: '50_249',
      offer: ['services'],
      where: ['uk'],
      questions: ['ps-one-person-skill', 'q-contracts-ending'],
      ownQuestion: '',
      suppliers: 'easily',
      jobs: {
        draft: 'doing_now',
        find: 'doing_now',
        'staff-answers': 'would_like',
      },
      switch: 'some_effort',
    },
  },
  {
    id: 'hvac-service',
    title: 'A heating and ventilation service firm',
    summary: 'Field service, 50 to 249 people, UK and EU, service contracts, unsure about its AI supplier.',
    answers: {
      sector: 'field_service',
      size: '50_249',
      offer: ['services', 'subscriptions'],
      where: ['uk', 'eu'],
      questions: ['fs-no-visit-planned', 'fs-one-qualified'],
      ownQuestion: '',
      suppliers: 'with_effort',
      jobs: {
        'read-documents': 'doing_now',
        'fs-plan-visits': 'would_like',
        'fs-likely-fault': 'would_like',
        'fs-write-up-visit': 'would_like',
      },
      switch: 'not_sure',
    },
  },
]
