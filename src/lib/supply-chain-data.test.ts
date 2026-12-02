import { describe, expect, it } from 'vitest'
import {
  SUPPLY_CHAIN_NODES,
  SUPPLY_CHAIN_CONNECTIONS,
  SUPPLY_CHAIN_SCENARIOS,
  PANEL_SOURCE_FOOTER,
  formatReviewDate,
  hasCoordinates,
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

  it('brings HBM and advanced packaging to the top five, and substrates to the top eight, under an HBM shortage for AI and cloud buyers', () => {
    for (const profile of everyProfile()) {
      if (!['ai-infrastructure', 'cloud-data-center'].includes(profile.industry)) continue
      if (profile.chipExposure !== 'ai-accelerators') continue
      const top5 = ids(getTopExposureNodes(profile, 'hbm-shortage', 5))
      expect(top5, JSON.stringify(profile)).toEqual(expect.arrayContaining(['hbm-korea', 'tsmc-cowos']))
      // Ajinomoto moved to the Medium default profile on 2 December 2026 (director's call), which took it out of the top five; it stays in the top eight.
      expect(ids(getTopExposureNodes(profile, 'hbm-shortage', 8)), JSON.stringify(profile)).toContain('abf-substrates-japan')
    }
  })

  it('leads with the Taiwan nodes under Taiwan supply interruption, whatever the profile', () => {
    for (const profile of everyProfile()) {
      const top3 = getTopExposureNodes(profile, 'taiwan-disruption', 3)
      expect(top3.map(n => n.country), JSON.stringify(profile)).toEqual(['Taiwan', 'Taiwan', 'Taiwan'])
    }
  })

  it('leads with ASML and Zeiss under an EUV constraint whatever the profile, and TRUMPF is third for the recording profile', () => {
    for (const profile of everyProfile()) {
      const top2 = ids(getTopExposureNodes(profile, 'euv-constraint', 2))
      expect(top2, JSON.stringify(profile)).toEqual(['asml-veldhoven', 'zeiss-oberkochen'])
    }
    const recording: ExposureProfile = { industry: 'ai-infrastructure', chipExposure: 'ai-accelerators', sourcingFlexibility: 'single-source', geography: 'europe' }
    expect(ids(getTopExposureNodes(recording, 'euv-constraint', 3))).toEqual(['asml-veldhoven', 'zeiss-oberkochen', 'trumpf-germany'])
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
    const { selectedNode } = args()
    const md = supplyChainMapperMarkdown(args())
    expect(md).toContain(`Last reviewed: ${formatReviewDate(selectedNode.lastReviewed)}`)
  })

  it('prints the source footer under a node that carries per-claim sources', () => {
    const hsinchu = SUPPLY_CHAIN_NODES.find(n => n.id === 'tsmc-hsinchu')!
    const md = supplyChainMapperMarkdown({ ...args(), selectedNode: hsinchu, topNodes: [hsinchu].map(n => ({ ...n, exposureScore: 9 })) })
    expect(md).toContain(PANEL_SOURCE_FOOTER)
  })
})

// The node-content spec of 1 December 2026 passed fact-check line by line. These
// hold the parts of it that the page can break without any text changing.
describe('supply chain mapper sourced content', () => {
  const REWRITTEN = [
    'tsmc-hsinchu', 'tsmc-tainan', 'tsmc-arizona', 'tsmc-cowos', 'samsung-pyeongtaek', 'sk-hynix-icheon',
    'micron-hiroshima', 'hbm-korea', 'abf-substrates-japan', 'ibiden', 'amkor-arizona',
    'other-nvidia-substrate-makers', 'asml-veldhoven', 'zeiss-oberkochen', 'nvidia-santaclara', 'trumpf-germany',
  ]
  const node = (id: string) => SUPPLY_CHAIN_NODES.find(n => n.id === id)!
  const edge = (from: string, to: string) => SUPPLY_CHAIN_CONNECTIONS.some(c => c.from === from && c.to === to)

  const REMAINING = [
    'intel-ireland', 'globalfoundries-dresden', 'neon-gas', 'rare-earths-china', 'sumco-japan', 'jsr-tokyo', 'tok-kawasaki',
    'siltronic-germany', 'amat-santaclara', 'lam-fremont', 'tokyo-electron', 'amd-santaclara', 'arm-cambridge',
    'qualcomm-sandiego', 'broadcom-sanjose', 'eda-us', 'gallium-germanium-china',
  ]

  it('stamps every rewritten node with the same review date, and leaves the others on theirs', () => {
    // TRUMPF was checked and rewritten a day later and carries its own date.
    const dates = new Set(REWRITTEN.filter(id => id !== 'trumpf-germany').map(id => node(id).lastReviewed))
    expect([...dates]).toEqual(['2026-12-01'])
    expect(node('trumpf-germany').lastReviewed).toBe('2026-12-02')
    // The second batch (2 December 2026) carries its own stamp.
    for (const id of REMAINING) expect(node(id).lastReviewed, id).toBe('2026-12-02')
    for (const n of SUPPLY_CHAIN_NODES) {
      if (!REWRITTEN.includes(n.id) && !REMAINING.includes(n.id)) expect(n.lastReviewed, n.id).toBe('2026-05-11')
    }
  })

  it('draws only the lines a verified row backs', () => {
    const allowed = [
      'tsmc-hsinchu>nvidia-santaclara', 'samsung-pyeongtaek>nvidia-santaclara', 'sk-hynix-icheon>nvidia-santaclara',
      'micron-hiroshima>nvidia-santaclara', 'tsmc-cowos>nvidia-santaclara', 'tsmc-arizona>tsmc-cowos',
      'tsmc-hsinchu>tsmc-cowos', 'tsmc-arizona>nvidia-santaclara', 'zeiss-oberkochen>asml-veldhoven',
      'ibiden>nvidia-santaclara', 'other-nvidia-substrate-makers>nvidia-santaclara',
      'hbm-korea>tsmc-cowos', 'asml-veldhoven>sk-hynix-icheon', 'trumpf-germany>asml-veldhoven', 'amkor-arizona>nvidia-santaclara',
      // second batch: the links the research pack supports that touch none of the PM03 film nodes
      'lam-fremont>samsung-pyeongtaek', 'lam-fremont>sk-hynix-icheon', 'lam-fremont>micron-hiroshima',
      'samsung-pyeongtaek>qualcomm-sandiego', 'siltronic-germany>samsung-pyeongtaek', 'arm-cambridge>nvidia-santaclara',
    ].sort()
    expect(SUPPLY_CHAIN_CONNECTIONS.map(c => `${c.from}>${c.to}`).sort()).toEqual(allowed)
  })

  it('never links ASML to a TSMC node, in either direction (no verified row; L14)', () => {
    for (const c of SUPPLY_CHAIN_CONNECTIONS) {
      const pair = [c.from, c.to]
      expect(pair.includes('asml-veldhoven') && pair.some(id => id.startsWith('tsmc-')), `${c.from}>${c.to}`).toBe(false)
    }
  })

  it('keeps node dependencies and connections in step', () => {
    for (const n of SUPPLY_CHAIN_NODES) {
      for (const dep of n.dependencies ?? []) expect(edge(dep, n.id), `${n.id} depends on ${dep}`).toBe(true)
    }
    for (const c of SUPPLY_CHAIN_CONNECTIONS) {
      expect(node(c.from), c.from).toBeDefined()
      expect(node(c.to), c.to).toBeDefined()
    }
  })

  it('keeps the HBM to CoWoS link only while the HBM node is non-geographic, has no coordinates and no named vendor links to it', () => {
    const hbm = node('hbm-korea')
    expect(hbm.name).toBe('HBM supply: three vendors in Counterpoint’s table')
    expect(hbm.country).toBe('Non-geographic')
    expect(edge('hbm-korea', 'tsmc-cowos')).toBe(true)
    for (const vendor of ['sk-hynix-icheon', 'samsung-pyeongtaek', 'micron-hiroshima']) {
      expect(edge(vendor, 'hbm-korea'), vendor).toBe(false)
      expect(edge(vendor, 'tsmc-cowos'), vendor).toBe(false)
    }
    expect(hasCoordinates(hbm), 'no marker, no map line').toBe(false)
  })

  it('names the Amkor node as under construction while its line to NVIDIA is drawn', () => {
    if (edge('amkor-arizona', 'nvidia-santaclara')) expect(node('amkor-arizona').name).toContain('under construction')
  })

  it('gives the grouped substrate node no marker and no line on the map', () => {
    const grouped = node('other-nvidia-substrate-makers')
    expect(hasCoordinates(grouped)).toBe(false)
    expect(grouped.country).not.toBe('Taiwan')
  })

  it('carries per-claim sources on every rewritten node, each with a date and a link', () => {
    for (const id of REWRITTEN) expect(node(id).claimSources?.length, id).toBeGreaterThan(0)
  })

  it('keeps removed unsourced claims off the rewritten nodes', () => {
    const text = (id: string) => JSON.stringify(node(id))
    expect(text('asml-veldhoven')).not.toMatch(/100% of EUV|No alternative exists|12-24 months/)
    expect(text('zeiss-oberkochen')).not.toMatch(/Sole supplier of EUV optics|100% of EUV optics/)
    expect(text('tsmc-hsinchu')).not.toMatch(/56%|90% of the world/)
    expect(text('samsung-pyeongtaek')).not.toMatch(/40% of global DRAM|largest semiconductor complex/)
    expect(text('sk-hynix-icheon')).not.toMatch(/28% of global DRAM/)
    expect(text('abf-substrates-japan')).not.toMatch(/30% ABF|price rise/)
    expect(text('tsmc-arizona')).not.toMatch(/4 December|groundbreaking/)
    expect(text('trumpf-germany')).not.toMatch(/Sole supplier|100% of EUV|impossible without/)
  })
})

// The second batch of nodes (content file of 2 December 2026, passed fact-check and brand voice).
describe('supply chain mapper remaining nodes', () => {
  const node = (id: string) => SUPPLY_CHAIN_NODES.find(n => n.id === id)
  const REMAINING = [
    'intel-ireland', 'globalfoundries-dresden', 'neon-gas', 'rare-earths-china', 'sumco-japan', 'jsr-tokyo', 'tok-kawasaki',
    'siltronic-germany', 'amat-santaclara', 'lam-fremont', 'tokyo-electron', 'amd-santaclara', 'arm-cambridge',
    'qualcomm-sandiego', 'broadcom-sanjose', 'eda-us', 'gallium-germanium-china',
  ]
  const FILM = ['tsmc-hsinchu', 'tsmc-cowos', 'asml-veldhoven', 'hbm-korea']

  it('has removed the Hillsboro and palladium nodes, and the old neon and photoresist ids', () => {
    for (const id of ['intel-oregon', 'palladium-russia', 'neon-ukraine', 'photoresist-japan']) expect(node(id), id).toBeUndefined()
    expect(new Set(SUPPLY_CHAIN_NODES.map(n => n.id)).size).toBe(SUPPLY_CHAIN_NODES.length)
  })

  it('gives every second-batch node a risk label reason, a location note, source links and the panel footer flag', () => {
    for (const id of REMAINING) {
      const n = node(id)!
      expect(n, id).toBeDefined()
      expect(n.riskReason?.trim().length, id).toBeGreaterThan(0)
      expect(n.locationNote?.trim().length, id).toBeGreaterThan(0)
      expect(n.evidence?.length, id).toBeGreaterThan(0)
      for (const e of n.evidence ?? []) expect(e.url, id).toMatch(/^https:\/\//)
      expect(n.panelFooter, id).toBe(true)
    }
  })

  it('shows neon and EDA as non-geographic, and rare earths and gallium and germanium at country level, with no marker', () => {
    for (const id of ['neon-gas', 'eda-us']) {
      expect(node(id)!.placement, id).toBe('none')
      expect(node(id)!.country, id).toBe('Non-geographic')
      expect(hasCoordinates(node(id)!), id).toBe(false)
    }
    for (const id of ['rare-earths-china', 'gallium-germanium-china']) {
      expect(node(id)!.placement, id).toBe('country')
      expect(node(id)!.country, id).toBe('China')
      expect(hasCoordinates(node(id)!), id).toBe(false)
    }
  })

  it('leaves the four PM03 film nodes without the new fields', () => {
    for (const id of FILM) {
      const n = node(id)!
      expect(n.placement, id).toBeUndefined()
      expect(n.locationNote, id).toBeUndefined()
      expect(n.riskReason, id).toBeUndefined()
      expect(n.panelFooter, id).toBeUndefined()
    }
  })

  it('draws every connection whose two ends both have a marker, and only the HBM and grouped-substrate links go undrawn', () => {
    const undrawn = SUPPLY_CHAIN_CONNECTIONS.filter(c => !hasCoordinates(node(c.from)!) || !hasCoordinates(node(c.to)!))
    expect(undrawn.map(c => `${c.from}>${c.to}`).sort()).toEqual(['hbm-korea>tsmc-cowos', 'other-nvidia-substrate-makers>nvidia-santaclara'])
  })

  it('keeps the recording profile ranking of the film nodes, and the top five of every scenario, as they were before this batch', () => {
    // AI infrastructure / accelerator buyer, AI accelerators / GPUs, single-source or unclear, Europe-facing.
    const recording: ExposureProfile = { industry: 'ai-infrastructure', chipExposure: 'ai-accelerators', sourcingFlexibility: 'single-source', geography: 'europe' }
    const top5: Record<ScenarioId, string[]> = {
      baseline: ['tsmc-hsinchu', 'tsmc-tainan', 'asml-veldhoven', 'tsmc-cowos', 'zeiss-oberkochen'],
      'taiwan-disruption': ['tsmc-hsinchu', 'tsmc-tainan', 'tsmc-cowos', 'hbm-korea', 'nvidia-santaclara'],
      'euv-constraint': ['asml-veldhoven', 'zeiss-oberkochen', 'trumpf-germany', 'tsmc-hsinchu', 'tsmc-tainan'],
      'hbm-shortage': ['tsmc-cowos', 'hbm-korea', 'sk-hynix-icheon', 'samsung-pyeongtaek', 'tsmc-hsinchu'],
      'export-controls': ['eda-us', 'asml-veldhoven', 'rare-earths-china', 'gallium-germanium-china', 'jsr-tokyo'],
    }
    for (const scenario of SCENARIOS) expect(ids(getTopExposureNodes(recording, scenario, 5)), scenario).toEqual(top5[scenario])
    const score = (id: string, scenario: ScenarioId) => scoreNodeForExposure(node(id)!, recording, scenario).toFixed(3)
    expect([score('tsmc-hsinchu', 'baseline'), score('tsmc-cowos', 'baseline'), score('asml-veldhoven', 'baseline'), score('hbm-korea', 'baseline')])
      .toEqual(['9.115', '8.940', '8.950', '8.065'])
    expect([score('asml-veldhoven', 'export-controls'), score('hbm-korea', 'euv-constraint'), score('hbm-korea', 'hbm-shortage')])
      .toEqual(['8.450', '5.365', '8.965'])
  })

  it('prints the reason and the location note in the export', () => {
    const n = node('rare-earths-china')!
    const topNodes = [{ ...n, exposureScore: 7 }]
    const md = supplyChainMapperMarkdown({
      profile: { industry: 'ai-infrastructure', chipExposure: 'ai-accelerators', sourcingFlexibility: 'single-source', geography: 'europe' },
      scenario: SUPPLY_CHAIN_SCENARIOS[0], topNodes, selectedNode: n, selectedNodeExposureScore: 7,
    })
    expect(md).toContain(n.riskReason!)
    expect(md).toContain(n.locationNote!)
    expect(md).toContain(PANEL_SOURCE_FOOTER)
  })
})
