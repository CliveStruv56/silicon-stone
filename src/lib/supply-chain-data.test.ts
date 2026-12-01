import { describe, expect, it } from 'vitest'
import {
  SUPPLY_CHAIN_NODES,
  SUPPLY_CHAIN_SCENARIOS,
  INDUSTRY_SECTOR_OPTIONS,
  getExposureBreakdown,
  getRunGuidance,
  getTopExposureNodes,
  rankNodesForExposure,
  scoreNodeForExposure,
  EDITORIAL_SCORE_NOTE,
  type ChipExposure,
  type ExposureProfile,
  type ScenarioId,
  type SourcingFlexibility,
} from './supply-chain-data'
import { supplyChainMapperMarkdown } from './tools-markdown'

const CHIPS: ChipExposure[] = ['ai-accelerators', 'automotive-mcus', 'industrial-control', 'networking', 'consumer-devices']
const SOURCING: SourcingFlexibility[] = ['single-source', 'dual-source', 'multi-source']
const FOOTPRINTS = ['europe', 'asia', 'global']
const SCENARIOS = SUPPLY_CHAIN_SCENARIOS.map(s => s.id)

function* everyProfile(): Generator<ExposureProfile> {
  for (const { value: industry } of INDUSTRY_SECTOR_OPTIONS)
    for (const chipExposure of CHIPS)
      for (const sourcingFlexibility of SOURCING)
        for (const geography of FOOTPRINTS)
          yield { industry, chipExposure, sourcingFlexibility, geography }
}

function* everyRun(): Generator<[ExposureProfile, ScenarioId]> {
  for (const profile of everyProfile()) for (const scenario of SCENARIOS) yield [profile, scenario]
}

const ids = (nodes: { id: string }[]) => nodes.map(n => n.id)

describe('supply chain mapper scoring', () => {
  it('keeps every score inside 0 to 10', () => {
    for (const [profile, scenario] of everyRun()) {
      for (const node of SUPPLY_CHAIN_NODES) {
        const score = scoreNodeForExposure(node, profile, scenario)
        expect(score).toBeGreaterThanOrEqual(0)
        expect(score).toBeLessThanOrEqual(10)
      }
    }
  })

  it('never ties a block of nodes at the top (at most two identical nodes share it)', () => {
    for (const [profile, scenario] of everyRun()) {
      const ranked = rankNodesForExposure(profile, scenario)
      const top = ranked[0].exposureScore
      const atTop = ranked.filter(n => Math.abs(n.exposureScore - top) < 1e-9)
      expect(atTop.length, `${scenario} ${JSON.stringify(profile)}`).toBeLessThanOrEqual(2)
      // and the shown (one-decimal) top five are not all one value
      const shown = new Set(ranked.slice(0, 5).map(n => n.exposureScore.toFixed(1)))
      expect(shown.size).toBeGreaterThan(1)
    }
  })

  it('ranks by the model, not by data-file order', () => {
    const reversed = [...SUPPLY_CHAIN_NODES].reverse()
    const shuffled = [...SUPPLY_CHAIN_NODES].sort((a, b) => a.name.length - b.name.length || b.id.localeCompare(a.id))
    for (const [profile, scenario] of everyRun()) {
      const base = ids(getTopExposureNodes(profile, scenario, 5))
      expect(ids(getTopExposureNodes(profile, scenario, 5, reversed))).toEqual(base)
      expect(ids(getTopExposureNodes(profile, scenario, 5, shuffled))).toEqual(base)
    }
  })

  it('brings HBM, advanced packaging and substrates to the top under an HBM shortage for AI and cloud buyers', () => {
    for (const profile of everyProfile()) {
      if (!['ai-infrastructure', 'cloud-data-center'].includes(profile.industry)) continue
      if (profile.chipExposure !== 'ai-accelerators') continue
      const top5 = ids(getTopExposureNodes(profile, 'hbm-shortage', 5))
      expect(top5, JSON.stringify(profile)).toEqual(expect.arrayContaining(['hbm-korea', 'tsmc-cowos', 'abf-substrates-japan']))
    }
  })

  it('leads with the Taiwan nodes under Taiwan disruption, whatever the profile', () => {
    for (const profile of everyProfile()) {
      const top3 = getTopExposureNodes(profile, 'taiwan-disruption', 3)
      expect(top3.map(n => n.country), JSON.stringify(profile)).toEqual(['Taiwan', 'Taiwan', 'Taiwan'])
    }
  })

  it('leads with ASML and its optics and laser suppliers under an EUV constraint, whatever the profile', () => {
    for (const profile of everyProfile()) {
      const top3 = ids(getTopExposureNodes(profile, 'euv-constraint', 3)).sort()
      expect(top3, JSON.stringify(profile)).toEqual(['asml-veldhoven', 'trumpf-germany', 'zeiss-oberkochen'])
    }
  })

  it('puts the export-control targets first under export-control escalation', () => {
    const targets = SUPPLY_CHAIN_SCENARIOS.find(s => s.id === 'export-controls')!.nodePressure
    const prime = Object.keys(targets).filter(id => (targets[id] ?? 0) >= 8)
    for (const profile of everyProfile()) {
      const top3 = ids(getTopExposureNodes(profile, 'export-controls', 3))
      for (const id of top3) expect(prime, JSON.stringify(profile)).toContain(id)
      expect(top3).toContain('eda-us')
    }
  })

  it('scores single-source at least as badly as dual-source, and dual at least as badly as multi-source', () => {
    for (const [profile, scenario] of everyRun()) {
      if (profile.sourcingFlexibility !== 'single-source') continue
      for (const node of SUPPLY_CHAIN_NODES) {
        const single = scoreNodeForExposure(node, profile, scenario)
        const dual = scoreNodeForExposure(node, { ...profile, sourcingFlexibility: 'dual-source' }, scenario)
        const multi = scoreNodeForExposure(node, { ...profile, sourcingFlexibility: 'multi-source' }, scenario)
        expect(single).toBeGreaterThanOrEqual(dual)
        expect(dual).toBeGreaterThanOrEqual(multi)
      }
    }
  })

  it('gives a sole-source node less relief from multi-sourcing than an easily replaced one', () => {
    const asml = SUPPLY_CHAIN_NODES.find(n => n.id === 'asml-veldhoven')!
    const amat = SUPPLY_CHAIN_NODES.find(n => n.id === 'amat-santaclara')!
    const profile: ExposureProfile = { industry: 'industrial-manufacturing', chipExposure: 'ai-accelerators', sourcingFlexibility: 'multi-source', geography: 'global' }
    expect(getExposureBreakdown(asml, profile, 'baseline').sourcingRelief)
      .toBeLessThan(getExposureBreakdown(amat, profile, 'baseline').sourcingRelief)
  })

  it('changes the result when industry, chip class or footprint changes', () => {
    const base: ExposureProfile = { industry: 'industrial-manufacturing', chipExposure: 'industrial-control', sourcingFlexibility: 'single-source', geography: 'europe' }
    const scores = (p: ExposureProfile) => rankNodesForExposure(p, 'baseline').map(n => `${n.id}:${n.exposureScore.toFixed(2)}`).join()
    const top5 = (p: ExposureProfile) => ids(getTopExposureNodes(p, 'baseline', 5)).join()
    expect(top5({ ...base, chipExposure: 'ai-accelerators' })).not.toEqual(top5(base))
    expect(top5({ ...base, industry: 'ai-infrastructure', chipExposure: 'ai-accelerators' }))
      .not.toEqual(top5({ ...base, chipExposure: 'ai-accelerators' }))
    expect(scores({ ...base, geography: 'asia' })).not.toEqual(scores(base))
    expect(scores({ ...base, industry: 'defence-aerospace' })).not.toEqual(scores(base))
  })
})

describe('supply chain mapper run guidance', () => {
  it('draws questions, mitigation moves and signals only from the nodes ranked top in that run', () => {
    for (const [profile, scenario] of everyRun()) {
      const top = getTopExposureNodes(profile, scenario, 5)
      const topIds = new Set(ids(top))
      const guidance = getRunGuidance(top)
      for (const list of [guidance.supplierQuestions, guidance.mitigationMoves, guidance.signalsToWatch]) {
        for (const item of list) {
          expect(topIds.has(item.nodeId)).toBe(true)
          const node = top.find(n => n.id === item.nodeId)!
          expect([...(node.supplierQuestions ?? []), ...(node.mitigationOptions ?? []), ...(node.signalsToWatch ?? [])]).toContain(item.text)
        }
      }
    }
  })

  it('does not take every question from one node when several top nodes have questions', () => {
    const profile: ExposureProfile = { industry: 'ai-infrastructure', chipExposure: 'ai-accelerators', sourcingFlexibility: 'dual-source', geography: 'global' }
    const guidance = getRunGuidance(getTopExposureNodes(profile, 'hbm-shortage', 5))
    expect(new Set(guidance.supplierQuestions.map(q => q.nodeId)).size).toBe(3)
    expect(guidance.supplierQuestions.map(q => q.nodeId)).not.toContain('tsmc-hsinchu')
  })
})

describe('supply chain mapper review stamps and sources', () => {
  const today = new Date().toISOString().slice(0, 10)

  it('gives every node its own valid review date, never in the future', () => {
    for (const node of SUPPLY_CHAIN_NODES) {
      expect(node.lastReviewed, node.id).toMatch(/^\d{4}-\d{2}-\d{2}$/)
      expect(Number.isNaN(Date.parse(node.lastReviewed))).toBe(false)
      expect(node.lastReviewed <= today).toBe(true)
    }
  })

  it('requires every per-claim source to name the claim, URL, publisher and date', () => {
    for (const node of SUPPLY_CHAIN_NODES) {
      for (const source of node.claimSources ?? []) {
        expect(source.claim.trim().length, node.id).toBeGreaterThan(0)
        expect(source.url).toMatch(/^https:\/\//)
        expect(source.publisher.trim().length).toBeGreaterThan(0)
        expect(source.date).toMatch(/^\d{4}(-\d{2}(-\d{2})?)?$/)
      }
    }
  })
})

describe('supply chain mapper export', () => {
  const args = () => {
    const profile: ExposureProfile = { industry: 'industrial-manufacturing', chipExposure: 'industrial-control', sourcingFlexibility: 'single-source', geography: 'europe' }
    const scenario = SUPPLY_CHAIN_SCENARIOS.find(s => s.id === 'taiwan-disruption')!
    const topNodes = getTopExposureNodes(profile, scenario.id, 5)
    return { profile, scenario, topNodes, selectedNode: topNodes[0], selectedNodeExposureScore: topNodes[0].exposureScore }
  }

  it('says the scores are editorial', () => {
    expect(supplyChainMapperMarkdown(args())).toContain(EDITORIAL_SCORE_NOTE)
  })

  it('prints the on-screen labels, not option codes', () => {
    const md = supplyChainMapperMarkdown(args())
    expect(md).toContain('Industrial control systems')
    expect(md).toContain('Single-source or unclear')
    expect(md).toContain('Europe-facing operations')
    expect(md).not.toMatch(/\*\*Sourcing posture:\*\* single-source/)
  })

  it('prints each node’s own review date', () => {
    const md = supplyChainMapperMarkdown(args())
    expect(md).toContain('Last reviewed: 11 May 2026')
  })
})
