import type { GoFurtherLink, GroupId, MoveRuleId, NoteRuleId, SwitchAnswer } from '../types'

/** The four group headings the things are shown under, in display order. */
export const GROUPS: { id: GroupId; title: string }[] = [
  { id: 'who', title: 'Who you deal with' },
  { id: 'what_you_do', title: 'What you do' },
  { id: 'run_on', title: 'What you run on' },
  { id: 'must_do', title: 'What you must do' },
]

/**
 * Job notes (rules J2 to J5). They say "may" and "check": the tool never
 * states that a law applies. J2 to J4 end with a link to the Compliance
 * Checker, whose text (CHECKER_LINK_TEXT) carries the action. J2 to J4 were
 * fact-checked against the consolidated AI Act on 6 December 2026
 * (fc-2026-12-06-ss-working-map-starter-content); re-check any change.
 */
export const JOB_NOTES: Record<NoteRuleId, { text: string; linksToChecker: boolean }> = {
  J2: {
    text: 'The EU AI Act may treat this job as high-risk.',
    linksToChecker: true,
  },
  J3: {
    text: 'People may need to be told they are dealing with AI.',
    linksToChecker: true,
  },
  J4: {
    text: 'When AI is part of what you sell, more of the duties may fall on you.',
    linksToChecker: true,
  },
  J5: {
    text: 'Write down exactly what it is allowed to do, and check that is all it can do.',
    linksToChecker: false,
  },
}

export const CHECKER_LINK_TEXT = 'Check it in the Compliance Checker'
export const CHECKER_HREF = '/tools/compliance-checker'

/**
 * First moves (rules F1 to F6). At most three are shown, in this order.
 * `{job}` is replaced with the short label of the first job the rule found.
 */
export const FIRST_MOVES: Record<MoveRuleId, { text: string; reason: string }> = {
  F1: {
    text: 'Name the person who makes the final decision on {job}, and check whether the EU AI Act applies to it.',
    reason: 'A decision about a person needs a named person behind it.',
  },
  F2: {
    text: 'Run the swap test on your most important AI job.',
    reason: 'It is a quick way to see how tied you are to one supplier.',
  },
  F3: {
    text: 'List the suppliers you could not replace, and what each one supplies.',
    reason: 'You cannot plan for a gap you have not written down.',
  },
  F4: {
    text: 'For {job}, write down exactly what the AI may change, and what it may not.',
    reason: 'An AI job that can change your records needs clear limits.',
  },
  F5: {
    text: 'Take your first test question to the two people who would have to answer it today. Ask what they would need written down.',
    reason: 'Their answers show which things and links your map is missing.',
  },
  F6: {
    text: 'Pick one keeper for the word “customer”. Ask three colleagues what it means and write down the differences.',
    reason: 'If three people give three answers, your map has found its first fix.',
  },
}

/** Where you appear to stand, set by Q9 alone. */
export const STAND: Record<SwitchAnswer, string> = {
  yes_easily: 'You appear able to change supplier without starting again. Writing each job down by what it needs helps keep it that way as you add jobs.',
  some_effort: 'You could switch, at a cost. Writing each job down by what it needs should bring that cost down.',
  rely_on_it: 'For now, one supplier decides what your AI can do and what it costs. Start with the swap test on your most important job.',
  little_ai: 'You are starting clean. Write the map and the jobs first, and choose tools second.',
  not_sure: 'Not knowing is a fair answer. The swap test above is a quick way to find out.',
}
export const STAND_NOTE = 'This is drawn from your answer to one question, so treat it as a first reading.'

/** The swap test: a checklist for the visitor, not a score. */
export const SWAP_TEST = [
  'Is your Working Map written down somewhere that is not inside an AI product?',
  'Is each job described by what it needs, not by the product that does it?',
  'Could you hand the same map and job description to a different AI tool tomorrow?',
  'Do you know what you would lose by switching (saved instructions, history, settings)?',
]

/** Suggestions offered in the "We would switch if" column. */
export const SWITCH_SUGGESTIONS = [
  'the price changes sharply',
  'it stops meeting a need in this row',
  'a better one appears for this job',
]

/** Links into the other tools (spec section 9), shown by the rules in the engine. */
export const GO_FURTHER: Record<GoFurtherLink['id'], { text: string; href: string }> = {
  'compliance-checker': { text: 'See where an AI job may sit under the EU AI Act', href: '/tools/compliance-checker' },
  'supply-chain-mapper': { text: 'See where chip and mineral supplies are concentrated', href: '/tools/supply-chain-mapper' },
  'scenario-modeler': { text: 'See what a geopolitical shock could do to a sector like yours', href: '/tools/scenario-modeler' },
  'policy-stress-test': { text: 'See where EU and US rules pull apart', href: '/tools/policy-stress-test' },
}

/** Headings, labels and fixed lines on the result page and in the Markdown export. */
export const RESULT_COPY = {
  firstDraft: 'This is a first draft. Correct it with the people who run each part of the business.',
  headline: 'Your starting Working Map: {things} things, {links} links, {jobs} AI jobs.',
  headlineOneJob: 'Your starting Working Map: {things} things, {links} links, 1 AI job.',
  headlineNoJobs: 'Your starting Working Map: {things} things, {links} links.',
  yourAnswers: 'Your answers',
  mapTitle: 'Your Working Map',
  mapIntro: 'Each card is a thing your business deals in. The sentences under each group are the links between them.',
  markedLegend: 'Marked: needed by a test question you chose.',
  markedBadge: 'Needed by your questions',
  highlightedLegend: 'Highlighted: a link through a supplier you said you could not replace, or were not sure you could.',
  detailsLabel: 'Details',
  keeperLabel: 'Keeper',
  keeperPlaceholder: 'Write a name',
  linksLabel: 'Links',
  coreOnly: 'You chose Something else, so no sector things were added to the ten core things.',
  trimmed: 'To keep the map to {max} things, these were left out: {things}.',
  questionsTitle: 'Your test questions',
  questionsNone: 'You did not choose any test questions. You can go back and pick some.',
  questionNeeds: 'To answer this you need to connect: {things}.',
  ownQuestionLabel: 'Your own question',
  ownQuestionNeeds: 'Which things would this need? Mark them on the map.',
  sheetTitle: 'Your AI Work Sheet',
  sheetIntro: 'One row for each AI job you marked. The tool fills in what each job needs and the check a person makes.',
  sheetNone: 'You did not mark any AI jobs, so the sheet is empty. You can go back and mark some.',
  pencilLine: 'Write the tool and switch columns in pencil. The job and what it needs should outlast whichever AI tool you use.',
  pencilPrivacy: 'What you type here is kept in this browser only, with your answers. It is not sent to us, and it does not change your map or job list.',
  colJob: 'Job',
  colStatus: 'Doing now, or would like',
  colWorksOn: 'Works on these things',
  colNeeds: 'What it needs',
  colCheck: 'The check a person makes',
  colTool: 'AI tool you use today',
  colSwitchIf: 'We would switch if…',
  colKeeper: 'Keeper',
  toolPlaceholder: 'Write in what you use',
  switchPlaceholder: 'Pick or write a reason',
  swapTitle: 'The swap test',
  swapIntro: 'Four checks for you to tick. They are not scored.',
  standTitle: 'Where you appear to stand',
  movesTitle: 'Three things to do next',
  movesTitleFew: 'Things to do next',
  whyLabel: 'Why:',
  keepersTitle: 'Who looks after what',
  keepersBody: 'Each thing needs one person who decides what it means and keeps it right. Write a name beside each.',
  notTitle: 'What this is not',
  notLines: [
    'It is a common pattern for businesses like yours, not a description of your business.',
    'It is a first draft, to be corrected by the people who run each part.',
    'It is not legal advice.',
  ],
  takeTitle: 'Take it with you',
  takeIntro: 'Print it or save it as a PDF from your browser, or download it as a plain text file.',
  printButton: 'Print or save as PDF',
  downloadButton: 'Download as a text file',
  rulesTitle: 'How this result was made',
  rulesIntro: 'The map comes from a fixed set of written rules, not from AI. The same answers always give the same map.',
  rulesFired: 'Rules that applied to your answers:',
  versionLabel: 'Version',
  furtherTitle: 'Go further',
  mdTitle: 'Working Map',
  mdMadeWith: 'Made with the free Working Map Starter from Silicon and Stone: {url}',
  mdDate: 'Date',
  mdColThing: 'Thing',
  mdColMeaning: 'Meaning',
  mdNotesLabel: 'Notes',
  mdSwapUnticked: 'Tick each check you can answer yes to.',
  startAgain: 'Clear my answers and start again',
  /** On a worked example, which is never saved: closing it leaves the visitor's own kept answers alone. */
  closeExample: 'Close this example',
  editAnswers: 'Change my answers',
}

/** Plain explanations of each rule id, shown under "How this result was made". */
export const RULE_EXPLANATIONS: Record<string, string> = {
  S1: 'Added the things, links and questions for your kind of business.',
  S2: 'Added AI job and AI tool because you marked at least one AI job.',
  S3: 'Added a line to Supplier and highlighted its links, from your supplier answer.',
  S4: 'Left out lower-priority sector things to keep the map to eighteen.',
  J1: 'Added what each AI job needs, from what kind of job it is.',
  J2: 'Added a note to jobs about people, because you work in the EU.',
  J3: 'Added a note to jobs that talk to customers, because you work in the EU.',
  J4: 'Added a note to jobs that run inside something you sell.',
  J5: 'Added a note to jobs that change your records.',
  F1: 'A first move about decisions on people.',
  F2: 'A first move about the swap test, from your AI supplier answer.',
  F3: 'A first move about suppliers you could not replace.',
  F4: 'A first move about what an AI job may change.',
  F5: 'A first move about your first test question.',
  F6: 'A first move about the word customer.',
}
