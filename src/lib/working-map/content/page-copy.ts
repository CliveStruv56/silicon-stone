/**
 * Page copy for /tools/working-map-starter: metadata, hero, tiles, flow
 * buttons, the examples, the saved-answers controls and the paid-route band.
 * Kept here, not in components, so it can be checked and corrected in one
 * place.
 */

export const TOOL_NAME = 'Working Map Starter'
export const TOOL_PATH = '/tools/working-map-starter'

export const META = {
  title: 'Working Map Starter | Silicon and Stone',
  description:
    'Nine plain questions. Leave with a Working Map of how your business fits together, and an AI Work Sheet that is not tied to one AI supplier.',
}

/** The card on /tools and the entry in site search. */
export const LISTING = {
  name: TOOL_NAME,
  description: 'Write a first map of how your business fits together, and a sheet of the jobs AI could do for you',
  cta: 'Use the free tool',
  searchKeywords: ['working map', 'map', 'ai jobs', 'ai work sheet', 'swap test', 'keeper', 'starter'],
  /** The one-line note under the tool's box on /how-it-fits-together. */
  mapNote: 'how your business fits together',
}

/**
 * The paid route from this tool (Clive, 6 December 2026: the Advisory
 * Briefing). The offering's name, price and link come from `offering.ts`;
 * only these words are this tool's own. They must stay true of the Briefing
 * as sold there: a one-hour discussion and a written follow-up.
 */
export const PAID_ROUTE = {
  /** The link under the tool's card on /tools. */
  actionLabel: 'Go through your Working Map with an adviser',
  /** The band beneath the tool. */
  bandEyebrow: 'If you want a second opinion',
  bandIntro:
    'Bring your Working Map. An independent adviser goes through it with you, and you leave with priorities and next steps in writing.',
}

export const HERO = {
  badge: 'Free tool',
  title: 'Your business, written down.',
  intro:
    'Nine questions. You leave with a Working Map of how your business fits together, and an AI Work Sheet: the jobs AI could do for you. Both are yours, whichever AI you use.',
  use: 'Use it to find what you cannot answer today, and to keep your choice of AI open.',
  point: 'Choose whichever AI tool suits each job. Write the job down so it still makes sense if you change the tool.',
  disclaimer:
    'A starting point built from common patterns for businesses like yours, not a description of your business. Correct it with the people who run each part. It is not legal advice.',
  start: 'Start the nine questions',
}

export const TILES: [string, string][] = [
  ['Nine questions', 'On three screens.'],
  ['In plain words', 'Things, links and jobs, written as plain sentences.'],
  ['Not tied to one AI', 'The map and the job list do not depend on a supplier.'],
  ['Yours to keep', 'Print it or download it. Nothing is gated. Your answers are kept in this browser only.'],
]

export const METHOD = {
  title: 'The method behind it',
  intro: 'The tool is a short version of a method you can carry on by hand. Five steps and one check.',
  steps: [
    ['Questions', 'Write down what the business cannot answer today without several people and a spreadsheet.'],
    ['Things', 'Name what the business deals in: customers, orders, suppliers.'],
    ['Links', 'Say how they connect, in plain sentences.'],
    ['Jobs', 'List where AI helps, and what each job needs, without naming a product.'],
    ['Keepers', 'Name one person who looks after each part and decides what it means.'],
    ['The swap test', 'Ask: could we change the AI behind a job tomorrow without starting again?'],
  ] as [string, string][],
}

export const FLOW = {
  progress: 'Screen {n} of {total}',
  next: 'Next',
  back: 'Back',
  seeResult: 'See my Working Map',
  required: 'Answer the questions marked as needed to go on.',
  neededMark: 'needed',
  whyLabel: 'Why we ask',
  optionalMark: 'optional',
}

export const EXAMPLES = {
  title: 'What a result looks like',
  intro: 'Load an invented example to see a finished result: a map, test questions and an AI Work Sheet. Change any answer.',
  button: 'Load this example',
}

/** Small labels used by the controls. */
export const UI = {
  clearChoice: 'Clear',
  charactersLeft: '{n} characters left',
  highlightedBadge: 'Supplier link',
  markedShort: 'Marked',
  noteLabel: 'Note',
  jobExampleLead: 'For example:',
  keeperLine: 'Keeper:',
}

/**
 * Answers kept in this browser (Clive, 6 December 2026). The tool writes the
 * answers, the typed columns and the swap-test ticks to this browser's local
 * storage, so a refresh does not lose them. Nothing is sent to the server,
 * and the visitor can clear them at any time. Every line here is a privacy
 * claim and must stay exactly true of `saved-answers.ts`.
 */
export const SAVED = {
  /** Shown on the intro when this browser holds answers from an earlier visit. */
  found: 'Your answers are kept in this browser.',
  resume: 'Carry on where I left off',
  clear: 'Clear my answers',
  /** Shown once after clearing. */
  cleared: 'Your answers have been cleared from this browser.',
}

/**
 * Shown while a worked example the visitor has changed is on screen and this
 * browser already holds their own kept answers. Nothing is saved until they
 * choose (`session.ts`). "Keep my saved answers" closes the example and drops
 * the changes; "Replace my saved answers" saves what is on screen over them.
 */
export const REPLACE = {
  notice:
    'You have changed this example. Your own answers are still kept in this browser. Keeping them closes the example and drops your changes.',
  replace: 'Replace my saved answers',
  keep: 'Keep my saved answers',
}

/**
 * How many days kept answers last after the visitor's last change (Clive,
 * 9 December 2026). The one place the period is set: `saved-answers.ts`
 * works the expiry out from it, and every sentence that states it (here and
 * on the privacy page) is built from it, so the two cannot drift.
 */
export const KEPT_ANSWERS_DAYS = 30

export const PRIVACY_LINE = `Your answers are kept in this browser only, so a refresh does not lose them. If you make no change for ${KEPT_ANSWERS_DAYS} days, they are removed when you next open this tool. They are not sent to us, and you do not need to give your email.`

/** The Markdown download's file name. */
export const DOWNLOAD_FILENAME = 'working-map-{date}.md'
