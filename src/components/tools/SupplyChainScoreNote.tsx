import {
  SUPPLY_CHAIN_NODES,
  SCORE_WEIGHTS,
  RELEVANCE_WEIGHTS,
  SOURCING_MAX_RELIEF,
  EDITORIAL_SCORE_NOTE,
} from '@/lib/supply-chain-data'

const pct = (n: number) => `${Math.round(n * 100)}%`

/**
 * "How the scores work", in plain words. Every weight and count is read from
 * the model in `supply-chain-data.ts`, so the note cannot drift from what the
 * tool computes. The model is editorial judgement; the note says so.
 */
export function HowTheScoresWork() {
  const handRated = SUPPLY_CHAIN_NODES.filter(node => node.riskProfile).length
  const total = SUPPLY_CHAIN_NODES.length

  return (
    <div id="how-the-scores-work" className="scroll-mt-24 rounded-xl border border-border-subtle bg-stone-charcoal p-6">
      <h2 className="mb-3 text-lg font-semibold text-text-primary">How the scores work</h2>
      <div className="grid gap-4 text-sm leading-relaxed text-text-muted md:grid-cols-2">
        <p>
          Each node starts from a <span className="text-text-primary">structural score</span>: the average of four
          ratings from 0 to 10 for exposure, substitution difficulty, lead-time pressure and geopolitical pressure.
          {' '}Of the {total} nodes, {handRated} have their own ratings; the other {total - handRated} take a standard set
          for their high, medium or low risk label.
        </p>
        <p>
          <span className="text-text-primary">Your exposure</span> blends three parts: the structural score
          ({pct(SCORE_WEIGHTS.structural)}), how directly the chosen scenario hits the node
          ({pct(SCORE_WEIGHTS.scenario)}), and how much the node matters to the profile you set
          ({pct(SCORE_WEIGHTS.relevance)}). That last part weighs your chip class ({pct(RELEVANCE_WEIGHTS.chipClass)}),
          industry ({pct(RELEVANCE_WEIGHTS.industry)}) and supply footprint ({pct(RELEVANCE_WEIGHTS.footprint)}).
        </p>
        <p>
          Sourcing posture comes last. Dual-sourcing can take up to {pct(SOURCING_MAX_RELIEF['dual-source'])} off a
          node&rsquo;s score and multi-sourcing up to {pct(SOURCING_MAX_RELIEF['multi-source'])}, scaled by how easily
          that node can be replaced. A node we rate as having no practical substitute gets almost no reduction.
        </p>
        <p>
          A score of 10 would mean a node at the top of every input. Scores are shown to one decimal place to separate
          the ranking, not because the model is that precise. {EDITORIAL_SCORE_NOTE} Use them to decide where to ask
          questions, not as a forecast.
        </p>
      </div>
    </div>
  )
}
