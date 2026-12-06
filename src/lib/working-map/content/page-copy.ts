/**
 * Page copy for /tools/working-map-starter: metadata, hero, tiles, flow
 * buttons and the examples. Kept here, not in components, so it can be
 * checked and corrected in one place.
 */

export const TOOL_NAME = 'Working Map Starter'
export const TOOL_PATH = '/tools/working-map-starter'

export const META = {
  title: 'Working Map Starter | Silicon and Stone',
  description:
    'Nine plain questions, about five minutes. Leave with a one-page Working Map of how your business fits together and an AI Work Sheet that works with any AI tool.',
}

/** The card on /tools and the entry in site search. */
export const LISTING = {
  name: TOOL_NAME,
  description: 'Write a first map of how your business fits together, and the jobs AI does on it',
  cta: 'Use the free tool',
  searchKeywords: ['working map', 'map', 'ai jobs', 'ai work sheet', 'swap test', 'keeper', 'starter'],
}

export const HERO = {
  badge: 'Free tool',
  title: 'What does your business look like, written down?',
  intro:
    'Nine questions, about five minutes. You leave with a one-page Working Map of how your business fits together, and a list of the jobs AI can do on it. Both are yours, whichever AI you use.',
  point:
    'Choose the best AI tool for each job. Just make sure the job is written down in a way that would survive changing it.',
  disclaimer:
    'A starting point built from common patterns for businesses like yours, not a description of your business. Correct it with the people who run each part. It is not legal advice.',
  start: 'Start the nine questions',
}

export const TILES: [string, string][] = [
  ['About five minutes', 'Nine questions in plain English.'],
  ['No jargon', 'Things, links and jobs, in plain sentences.'],
  ['Works with any AI', 'The map and the job list do not depend on a supplier.'],
  ['Yours to keep', 'Print it or download it. Nothing is gated, and your answers stay in your browser.'],
]

export const METHOD = {
  title: 'The method behind it',
  intro: 'The tool is a five-minute version of a method you can carry on by hand. Five steps and one check.',
  steps: [
    ['Questions', 'Write down what the business cannot answer today without several people and a spreadsheet.'],
    ['Things', 'Name what the business deals in: customers, orders, suppliers.'],
    ['Links', 'Say how they connect, in plain sentences.'],
    ['Jobs', 'List where AI helps, and what each job needs, without naming a product.'],
    ['Keepers', 'Name one person who keeps each part true.'],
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
  intro: 'Load a worked example to see a full result. Each one is made up, and you can change any answer.',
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

export const PRIVACY_LINE =
  'Everything happens in your browser. We do not ask for your email, and your answers are not sent to us or saved.'

/** The Markdown download's file name. */
export const DOWNLOAD_FILENAME = 'working-map-{date}.md'
