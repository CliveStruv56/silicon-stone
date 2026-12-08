import { offeringById } from './offering'
import { PAID_ROUTE as WORKING_MAP_ROUTE } from './working-map/content/page-copy'

/** The paid route from each free tool, shared by discovery and follow-on links. */
export const TOOL_JOURNEYS = {
  'compliance-checker': {
    offering: offeringById('advisory-briefing'),
    actionLabel: 'Understand your Checker result',
    intro: 'Which actions matter most, and what do you need to establish next? Work through your result with an independent adviser, grounded in how your business uses the system.',
  },
  'supply-chain-mapper': {
    offering: offeringById('manufacturing-exposure'),
    actionLabel: 'Map your actual supplier dependencies',
    intro: 'Which of your products depend on these chokepoints, and which alternatives are actually qualified? Commission a map of your own components and suppliers, with the evidence recorded and resilience actions prioritised.',
  },
  'scenario-modeler': {
    offering: offeringById('scenario-impact'),
    actionLabel: 'Quantify the impact on your business',
    intro: 'What would this shock do to your revenue and margin? Commission scenarios built around your business units, with value at stake, assumptions and the actions that would protect it.',
  },
  'policy-stress-test': {
    offering: offeringById('regulatory-friction'),
    actionLabel: 'Resolve friction across your operations',
    intro: 'Where do EU and US requirements create costs or delays in your operations? Commission a conflict map and a prioritised roadmap, with resolution costs, timing and owners.',
  },
  // Clive, 6 December 2026: the Working Map Starter leads to the Advisory Briefing.
  // Its words live in the tool's content pack, so they are fingerprinted and plain-words checked with the rest.
  'working-map-starter': {
    offering: offeringById('advisory-briefing'),
    actionLabel: WORKING_MAP_ROUTE.actionLabel,
    // Nothing renders a journey's intro today; it reuses the band's already-checked wording rather than a second string.
    intro: WORKING_MAP_ROUTE.bandIntro,
  },
} as const
