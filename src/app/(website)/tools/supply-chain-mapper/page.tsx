'use client'

import { useState, useMemo, useCallback, useEffect, useRef } from 'react'
import Link from 'next/link'
import dynamic from 'next/dynamic'
import { motion, AnimatePresence } from 'framer-motion'
import type { FeatureCollection, Feature, LineString } from 'geojson'
import { Tooltip } from 'react-tooltip'
import { Header, Footer } from '@/components/layout'
import { FollowOnModule } from '@/components/advisory/FollowOnModule'
import { FollowOnBriefing } from '@/components/advisory/FollowOnBriefing'
import { EmailGateOverlay } from '@/components/tools/EmailGateOverlay'
import { usePrintGate } from '@/components/tools/usePrintGate'
import { CopyMarkdownButton } from '@/components/tools/CopyMarkdownButton'
import { ToolSubscribeCard } from '@/components/tools/ToolSubscribeCard'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { MapFilters } from '@/components/tools/MapFilters'
import { UnplacedNodesPill } from '@/components/tools/UnplacedNodesPill'
import {
  SUPPLY_CHAIN_NODES,
  SUPPLY_CHAIN_CONNECTIONS,
  SUPPLY_CHAIN_SCENARIOS,
  INDUSTRY_SECTOR_OPTIONS,
  getIndustrySectorLabel,
  getNodeById,
  getConnectionsForNode,
  getUpstreamNodes,
  getDownstreamNodes,
  getNodeRiskProfile,
  getExposureBreakdown,
  getTopExposureNodes,
  getRunGuidance,
  formatScore,
  formatReviewDate,
  CHIP_EXPOSURE_OPTIONS,
  SOURCING_OPTIONS,
  GEOGRAPHY_OPTIONS,
  EDITORIAL_SCORE_NOTE,
  PANEL_SOURCE_FOOTER,
  NODE_COLORS,
  RISK_COLORS,
  CONNECTION_COLORS,
  NODE_TYPE_OPTIONS,
  RISK_LEVEL_OPTIONS,
  type SupplyChainNode,
  type NodeType,
  type RiskLevel,
  type ScenarioId,
  type ExposureProfile,
  type ChipExposure,
  type IndustrySector,
  type SourcingFlexibility,
} from '@/lib/supply-chain-data'
import { HowTheScoresWork } from '@/components/tools/SupplyChainScoreNote'
import { supplyChainMapperMarkdown } from '@/lib/tools-markdown'
import { MODULES } from '@/lib/offering'
import {
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  Network,
  X,
  Gauge,
  ClipboardList,
  Activity,
  ExternalLink,
  ShieldCheck,
  FileText,
  Mail,
} from 'lucide-react'

// maplibre-gl is this route's heaviest dependency — load it client-side only,
// after the rest of the page has painted.
const SupplyChainMap = dynamic(
  () => import('@/components/tools/SupplyChainMap').then((mod) => mod.SupplyChainMap),
  {
    ssr: false,
    loading: () => (
      <div className="h-full w-full animate-pulse bg-stone-charcoal/60 flex items-center justify-center text-sm text-text-muted">
        Loading map…
      </div>
    ),
  }
)

/**
 * The paid step up from this tool, read from the catalogue so the hero, the
 * snapshot footer and the button cannot name or link it differently from
 * `/pricing`. The band beneath the tool (`FollowOnModule`) does the same lookup.
 */
const FOLLOW_ON_MODULE = MODULES.find(m => m.id === 'manufacturing-exposure')!

const HOW_IT_WORKS = [
  { title: 'Set your context', body: 'Industry, critical chip class, sourcing posture and supply footprint.' },
  { title: 'Choose a scenario', body: 'Baseline, Taiwan supply interruption, EUV constraint, HBM shortage or export-control escalation.' },
  { title: 'Read the ranking', body: 'The chokepoints that matter most to your profile, scored and linked to what they depend on.' },
  { title: 'Take the snapshot', body: 'Highest exposures, first response moves and procurement questions, copied or printed.' },
]

export default function SupplyChainMapperPage() {
  const [selectedNode, setSelectedNode] = useState<SupplyChainNode | null>(null)
  // Email gate is now triggered only by the "Email me the brief" export action.
  // The interactive map and node detail are free to use.
  const { showGate, requestBrief, unlock, dismiss } = usePrintGate()
  const [selectedScenarioId, setSelectedScenarioId] = useState<ScenarioId>('baseline')
  const [exposureProfile, setExposureProfile] = useState<ExposureProfile>({
    industry: 'industrial-manufacturing',
    chipExposure: 'ai-accelerators',
    sourcingFlexibility: 'single-source',
    geography: 'europe',
  })

  /* The node detail opens under the map, full width, so a click on the map or
     the Top Exposure list can land the panel below the fold. `nearest` scrolls
     only when it is actually out of view. */
  const detailRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (selectedNode) detailRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [selectedNode])

  const handleSelectNode = useCallback((node: SupplyChainNode) => {
    setSelectedNode(node)
  }, [])

  const [activeNodeTypes, setActiveNodeTypes] = useState<NodeType[]>(
    NODE_TYPE_OPTIONS.map(opt => opt.value)
  )
  const [activeRiskLevels, setActiveRiskLevels] = useState<RiskLevel[]>(
    RISK_LEVEL_OPTIONS.map(opt => opt.value)
  )
  const [showConnections, setShowConnections] = useState(true)

  const selectedScenario = SUPPLY_CHAIN_SCENARIOS.find(
    scenario => scenario.id === selectedScenarioId
  ) ?? SUPPLY_CHAIN_SCENARIOS[0]

  const topExposureNodes = useMemo(() => {
    return getTopExposureNodes(exposureProfile, selectedScenarioId, 5)
  }, [exposureProfile, selectedScenarioId])

  /* Questions, mitigation moves and signals come from the nodes that rank top
     in this run, taken in turn, so the snapshot follows the scenario and the
     profile rather than repeating the first node's list. */
  const runGuidance = useMemo(() => getRunGuidance(topExposureNodes, 3), [topExposureNodes])
  const topNodeIds = useMemo(() => topExposureNodes.map(node => node.id), [topExposureNodes])

  const selectedNodeRiskProfile = selectedNode ? getNodeRiskProfile(selectedNode) : null
  const selectedNodeBreakdown = selectedNode
    ? getExposureBreakdown(selectedNode, exposureProfile, selectedScenarioId)
    : null
  const selectedNodeExposureScore = selectedNodeBreakdown?.score ?? null

  // Filter nodes based on active filters
  const filteredNodes = useMemo(() => {
    return SUPPLY_CHAIN_NODES.filter(
      node => activeNodeTypes.includes(node.type) && activeRiskLevels.includes(node.risk)
    )
  }, [activeNodeTypes, activeRiskLevels])

  // Get connections for visible nodes
  const visibleConnections = useMemo(() => {
    if (!showConnections) return []
    const nodeIds = new Set(filteredNodes.map(n => n.id))
    return SUPPLY_CHAIN_CONNECTIONS.filter(
      conn => nodeIds.has(conn.from) && nodeIds.has(conn.to)
    )
  }, [filteredNodes, showConnections])

  // Highlight connections when a node is selected
  const highlightedConnections = useMemo(() => {
    if (!selectedNode) return new Set<string>()
    const connections = getConnectionsForNode(selectedNode.id)
    const ids = new Set<string>()
    connections.forEach(conn => {
      ids.add(`${conn.from}-${conn.to}`)
    })
    return ids
  }, [selectedNode])

  // Connected node IDs for highlighting
  const connectedNodeIds = useMemo(() => {
    if (!selectedNode) return new Set<string>()
    const connections = getConnectionsForNode(selectedNode.id)
    const ids = new Set<string>()
    connections.forEach(conn => {
      ids.add(conn.from)
      ids.add(conn.to)
    })
    return ids
  }, [selectedNode])

  // Create GeoJSON for connection lines
  const connectionsGeoJSON: FeatureCollection<LineString> = useMemo(() => {
    const features: Feature<LineString>[] = []

    for (const conn of visibleConnections) {
      const fromNode = getNodeById(conn.from)
      const toNode = getNodeById(conn.to)
      if (!fromNode?.coordinates || !toNode?.coordinates) continue // a non-geographic node has no line on the map

      const isHighlighted = highlightedConnections.has(`${conn.from}-${conn.to}`)

      features.push({
        type: 'Feature',
        properties: {
          id: `${conn.from}-${conn.to}`,
          from: conn.from,
          to: conn.to,
          type: conn.type,
          highlighted: isHighlighted,
          color: CONNECTION_COLORS[conn.type],
          opacity: selectedNode ? (isHighlighted ? 0.8 : 0.15) : 0.4,
          width: isHighlighted ? 2 : 1,
        },
        geometry: {
          type: 'LineString',
          coordinates: [
            fromNode.coordinates,
            toNode.coordinates,
          ],
        },
      })
    }

    return {
      type: 'FeatureCollection',
      features,
    }
  }, [visibleConnections, highlightedConnections, selectedNode])

  const handleToggleNodeType = useCallback((type: NodeType) => {
    setActiveNodeTypes(prev =>
      prev.includes(type)
        ? prev.filter(t => t !== type)
        : [...prev, type]
    )
  }, [])

  const handleToggleRiskLevel = useCallback((level: RiskLevel) => {
    setActiveRiskLevels(prev =>
      prev.includes(level)
        ? prev.filter(l => l !== level)
        : [...prev, level]
    )
  }, [])

  const handleResetFilters = useCallback(() => {
    setActiveNodeTypes(NODE_TYPE_OPTIONS.map(opt => opt.value))
    setActiveRiskLevels(RISK_LEVEL_OPTIONS.map(opt => opt.value))
    setShowConnections(true)
  }, [])

  const upstreamNodes = selectedNode ? getUpstreamNodes(selectedNode.id) : []
  const downstreamNodes = selectedNode ? getDownstreamNodes(selectedNode.id) : []

  return (
    <div className="min-h-screen flex flex-col">
      <Header />

      <main className="flex-1 bg-background">
        {/* Hero Section */}
        <section className="bg-slate-deep border-b border-border-subtle py-8 lg:py-12">
          <div className="mx-auto max-w-7xl px-6 lg:px-8">
            <Badge variant="outline" className="mb-4 border-silicon-amber text-silicon-amber-strong">
              Interactive Tool
            </Badge>
            <h1 className="text-3xl font-bold text-text-primary sm:text-4xl mb-4">
              Supply Chain Mapper
            </h1>
            <p className="text-lg text-text-muted max-w-3xl">
              Mapping the physical vulnerability of the digital world. The tool models
              {' '}{SUPPLY_CHAIN_NODES.length} named chokepoints across {NODE_TYPE_OPTIONS.length} layers of the
              semiconductor supply chain — fabrication, materials, equipment, design, advanced
              packaging and the IP and EDA toolchain — and how each depends on the others.
            </p>
            {/* The counts are read from the data, not typed: a node added to the
                model must not leave the introduction understating it. */}
            <p className="mt-4 max-w-3xl leading-relaxed text-text-muted">
              Set your industry, the chip class you depend on, your sourcing posture and your
              supply footprint, then choose one of {SUPPLY_CHAIN_SCENARIOS.length} stress scenarios.
              The map ranks the chokepoints that matter most to that profile, scores each on
              exposure, substitution difficulty, lead-time pressure and geopolitical pressure,
              and closes with a snapshot you can take into a meeting: the highest exposures,
              the first response moves and the questions to put to procurement.
            </p>
            {/* The step up to the paid module is said here, before the reader
                has invested time, so it arrives at the end as the natural next
                step rather than a pitch appended to a free tool. */}
            <p className="mt-4 max-w-3xl leading-relaxed text-text-muted">
              It works at the level of an industry. When you need the same picture drawn
              against your own suppliers and product lines, with the evidence recorded, that is
              the{' '}
              <Link href={FOLLOW_ON_MODULE.href} className="text-stone-teal underline underline-offset-4">
                {FOLLOW_ON_MODULE.name}
              </Link>
              .
            </p>

            <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {HOW_IT_WORKS.map((step, index) => (
                <li key={step.title} className="border-t border-border-subtle pt-4">
                  <div className="mb-1 font-mono text-xs uppercase tracking-wider text-stone-teal">Step {index + 1}</div>
                  <h2 className="mb-1 font-semibold text-text-primary">{step.title}</h2>
                  <p className="text-sm leading-relaxed text-text-muted">{step.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        {/* Main Content */}
        {/* Wider than the hero at 2xl so the map reads on a 1080p screen
            recording; below 2xl it keeps the site's usual width. */}
        <section className="mx-auto max-w-7xl px-6 py-8 lg:px-8 2xl:max-w-[1600px]">
          <div className="mb-6 grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
            <Card className="bg-stone-charcoal border-border-subtle py-5">
              <CardHeader className="pb-0">
                <CardTitle className="flex items-center gap-2 text-text-primary">
                  <ClipboardList className="w-5 h-5 text-stone-teal" />
                  Exposure Diagnostic
                </CardTitle>
                {/* Both descriptions carry the same min-height so the selects
                    below them share a baseline. The scenario summary opposite
                    is dynamic (96–114 chars) and can reach three lines at `lg`
                    but settles at two once max-w-7xl caps the column at `xl`,
                    so the floor steps down there rather than leaving a
                    permanent gap. The values are measured line heights (22px
                    per line), not round numbers — 40px looked right but sat
                    4px under a real two-line description and reintroduced the
                    misalignment at 1440. */}
                <CardDescription className="min-h-[66px] xl:min-h-[44px]">
                  Adjust the operating context to see which chokepoints matter most for this organisation.
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <label className="space-y-1.5">
                  <span className="block min-h-[44px] text-xs uppercase tracking-wider text-text-muted">Industry context</span>
                  <select
                    value={exposureProfile.industry}
                    onChange={(event) => setExposureProfile(prev => ({
                      ...prev,
                      industry: event.target.value as IndustrySector,
                    }))}
                    className="h-10 w-full rounded-md border border-border-subtle bg-slate-deep px-3 text-sm text-text-primary outline-none focus:ring-2 focus:ring-silicon-amber"
                  >
                    {INDUSTRY_SECTOR_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5">
                  <span className="block min-h-[44px] text-xs uppercase tracking-wider text-text-muted">Critical chip class</span>
                  <select
                    value={exposureProfile.chipExposure}
                    onChange={(event) => setExposureProfile(prev => ({
                      ...prev,
                      chipExposure: event.target.value as ChipExposure,
                    }))}
                    className="h-10 w-full rounded-md border border-border-subtle bg-slate-deep px-3 text-sm text-text-primary outline-none focus:ring-2 focus:ring-silicon-amber"
                  >
                    {CHIP_EXPOSURE_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5">
                  <span className="block min-h-[44px] text-xs uppercase tracking-wider text-text-muted">Sourcing posture</span>
                  <select
                    value={exposureProfile.sourcingFlexibility}
                    onChange={(event) => setExposureProfile(prev => ({
                      ...prev,
                      sourcingFlexibility: event.target.value as SourcingFlexibility,
                    }))}
                    className="h-10 w-full rounded-md border border-border-subtle bg-slate-deep px-3 text-sm text-text-primary outline-none focus:ring-2 focus:ring-silicon-amber"
                  >
                    {SOURCING_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1.5">
                  <span className="block min-h-[44px] text-xs uppercase tracking-wider text-text-muted">Supply footprint</span>
                  <select
                    value={exposureProfile.geography}
                    onChange={(event) => setExposureProfile(prev => ({
                      ...prev,
                      geography: event.target.value,
                    }))}
                    className="h-10 w-full rounded-md border border-border-subtle bg-slate-deep px-3 text-sm text-text-primary outline-none focus:ring-2 focus:ring-silicon-amber"
                  >
                    {GEOGRAPHY_OPTIONS.map(option => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label>
              </CardContent>
            </Card>

            <Card className="bg-stone-charcoal border-border-subtle py-5">
              <CardHeader className="pb-0">
                <CardTitle className="flex items-center gap-2 text-text-primary">
                  <Activity className="w-5 h-5 text-silicon-amber-strong" />
                  Stress Scenario
                </CardTitle>
                <CardDescription className="min-h-[66px] xl:min-h-[44px]">
                  {selectedScenario.summary}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* Captioned like the four selects opposite — without the span
                    this select sat ~18px higher than its neighbours. The
                    captions carry a two-line min-height (`min-h-[44px]`) so
                    every select in the row shares a baseline: "Critical chip
                    class" wraps even at 1440, and all four left captions wrap
                    at `lg`, while "Scenario" never does. */}
                <label className="block space-y-1.5">
                  <span className="block min-h-[44px] text-xs uppercase tracking-wider text-text-muted">Scenario</span>
                  <select
                    value={selectedScenarioId}
                    onChange={(event) => setSelectedScenarioId(event.target.value as ScenarioId)}
                    className="h-10 w-full rounded-md border border-border-subtle bg-slate-deep px-3 text-sm text-text-primary outline-none focus:ring-2 focus:ring-silicon-amber"
                  >
                    {SUPPLY_CHAIN_SCENARIOS.map(scenario => (
                      <option key={scenario.id} value={scenario.id}>{scenario.name}</option>
                    ))}
                  </select>
                </label>
                <div className="grid gap-2 sm:grid-cols-3">
                  {selectedScenario.responseMoves.slice(0, 3).map(move => (
                    <div key={move} className="rounded-md border border-border-subtle bg-surface-elevated px-3 py-2 text-xs text-text-muted">
                      {move}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Filters — one plain row sitting directly on the map */}
          <div className="mb-3 px-1">
            <MapFilters
              activeNodeTypes={activeNodeTypes}
              activeRiskLevels={activeRiskLevels}
              showConnections={showConnections}
              onToggleNodeType={handleToggleNodeType}
              onToggleRiskLevel={handleToggleRiskLevel}
              onToggleConnections={() => setShowConnections(prev => !prev)}
              onReset={handleResetFilters}
            />
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
            {/* Map Container. The filter row above doubles as the legend (type
                colours and risk rings), so no legend box sits on the map: on a
                phone it used to cover half of it. */}
            <div className="bg-stone-charcoal/50 border border-border-subtle rounded-xl overflow-hidden relative h-[420px] md:h-[600px] 2xl:h-[680px]">
              <SupplyChainMap
                connectionsGeoJSON={connectionsGeoJSON}
                filteredNodes={filteredNodes}
                selectedNode={selectedNode}
                connectedNodeIds={connectedNodeIds}
                exposureProfile={exposureProfile}
                selectedScenarioId={selectedScenarioId}
                labelledNodeIds={topNodeIds}
                onSelectNode={handleSelectNode}
              />
              <Tooltip id="map-tooltip" />
              <UnplacedNodesPill nodes={filteredNodes} onSelectNode={handleSelectNode} />

              {/* Stats */}
              <div className="absolute top-4 left-4 bg-stone-charcoal/90 rounded-lg px-3 py-2 text-xs text-text-muted">
                <span className="text-text-primary font-medium">{filteredNodes.length}</span> nodes shown
                {showConnections && (
                  <> &middot; <span className="text-text-primary font-medium">{connectionsGeoJSON.features.length}</span> connections</>
                )}
              </div>
            </div>

            {/* Details Panel */}
            <div>
              <Card className="mb-4 bg-stone-charcoal border-border-subtle py-5">
                <CardHeader className="pb-0">
                  <CardTitle className="flex items-center gap-2 text-sm uppercase tracking-wider text-text-muted">
                    <Gauge className="w-4 h-4 text-silicon-amber-strong" />
                    Top Exposure Nodes
                  </CardTitle>
                  <CardDescription>
                    {getIndustrySectorLabel(exposureProfile.industry)} under {selectedScenario.name} conditions.
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-2">
                  {topExposureNodes.map(node => (
                    <button
                      key={node.id}
                      onClick={() => handleSelectNode(node)}
                      className="w-full rounded-md border border-border-subtle bg-surface-elevated px-3 py-2 text-left transition-colors hover:border-stone-teal/60 hover:bg-stone-teal/10"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium text-text-primary">{node.name}</span>
                        <span className="font-mono text-sm text-silicon-amber-strong">{formatScore(node.exposureScore)}/10</span>
                      </div>
                      <div className="mt-1 flex items-center gap-2 text-xs text-text-muted">
                        <span
                          className="h-2 w-2 rounded-full"
                          style={{ backgroundColor: NODE_COLORS[node.type] }}
                        />
                        {node.type} · {node.country}
                      </div>
                    </button>
                  ))}
                  <p className="pt-1 text-xs leading-relaxed text-text-muted">
                    {EDITORIAL_SCORE_NOTE}{' '}
                    <a href="#how-the-scores-work" className="text-stone-teal underline underline-offset-4">
                      How the scores work
                    </a>
                  </p>
                </CardContent>
              </Card>

              <AnimatePresence>
                {!selectedNode && (
                  <motion.div
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    /* No `h-full`. This sits *below* the Top Exposure Nodes card
                       inside a grid column that stretches to the 600px map beside
                       it, so `height: 100%` resolved to the whole column rather
                       than the space left under that card — and the panel
                       overflowed its column by exactly the card's height, landing
                       on top of the Exposure Report Snapshot below. `min-h`
                       gives it presence without claiming height it does not have.
                       (The selected-node detail no longer lives in this column at
                       all — it renders full width under the map, below.) */
                    className="flex items-center justify-center text-center p-8 border border-dashed border-border-subtle rounded-xl text-text-muted min-h-[300px]"
                  >
                    <div>
                      <Network className="w-12 h-12 mx-auto mb-4 opacity-50" />
                      <p className="text-xl mb-2">Select a Node</p>
                      <p className="text-sm">
                        Click on any supply chain node on the map to analyse its strategic significance and dependencies.
                      </p>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>

          {/* Node detail — full width under the map, laid out in columns so it
              reads across rather than down. It used to sit under the Top
              Exposure list in the sidebar, which left the whole left column
              empty beneath the map once a node was selected. */}
          <div ref={detailRef} className="scroll-mt-24">
            <AnimatePresence mode="wait">
              {selectedNode && (
                <motion.div
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  key={selectedNode.id}
                  className="mt-6"
                >
                  <Card className="bg-stone-charcoal border-border-subtle">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-4">
                        <div>
                          <Badge
                            className="w-fit mb-2"
                            style={{
                              backgroundColor: `${RISK_COLORS[selectedNode.risk]}20`,
                              color: RISK_COLORS[selectedNode.risk],
                              borderColor: `${RISK_COLORS[selectedNode.risk]}40`,
                            }}
                          >
                            {selectedNode.risk} Risk
                          </Badge>
                          {selectedNode.riskReason && (
                            <p className="mb-2 max-w-prose text-sm leading-relaxed text-text-muted">{selectedNode.riskReason}</p>
                          )}
                          <CardTitle className="text-xl text-text-primary">{selectedNode.name}</CardTitle>
                          <div className="mt-1 flex items-center gap-2 text-text-muted font-mono text-sm">
                            <div
                              className="w-3 h-3 rounded-full"
                              style={{ backgroundColor: NODE_COLORS[selectedNode.type] }}
                            />
                            {selectedNode.type} &middot; {selectedNode.country}
                          </div>
                          {selectedNode.locationNote && (
                            <p className="mt-1 max-w-prose text-sm leading-relaxed text-text-muted">{selectedNode.locationNote}</p>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => setSelectedNode(null)}
                          aria-label="Close node detail"
                          className="h-6 w-6 shrink-0 text-text-muted hover:text-text-primary"
                        >
                          <X className="w-4 h-4" />
                        </Button>
                      </div>
                    </CardHeader>
                    <CardContent className="grid gap-6 lg:grid-cols-3">
                      {/* Column 1: what it is and how exposed you are */}
                      <div className="space-y-4">
                        <div>
                          <h4 className="text-sm font-semibold text-text-muted uppercase tracking-wider mb-2">
                            Analysis
                          </h4>
                          <p className="whitespace-pre-line text-text-primary">{selectedNode.details}</p>
                        </div>

                        {selectedNode.marketShare && (
                          <div className="bg-surface-elevated px-3 py-2 rounded-lg border border-border-subtle">
                            <span className="text-xs text-text-muted uppercase">Market Position</span>
                            <p className="text-silicon-amber-strong font-medium">{selectedNode.marketShare}</p>
                          </div>
                        )}

                        <div className="grid grid-cols-2 gap-2">
                          <div className="rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2">
                            <span className="text-xs uppercase text-text-muted">Scenario Pressure</span>
                            <p className="font-mono text-2xl text-silicon-amber-strong">
                              {selectedNodeBreakdown ? formatScore(selectedNodeBreakdown.scenarioPressure) : '–'}/10
                            </p>
                          </div>
                          <div className="rounded-lg border border-border-subtle bg-surface-elevated px-3 py-2">
                            <span className="text-xs uppercase text-text-muted">Your Exposure</span>
                            <p className="font-mono text-2xl text-stone-teal">
                              {selectedNodeExposureScore != null ? formatScore(selectedNodeExposureScore) : '–'}/10
                            </p>
                          </div>
                        </div>
                        <p className="text-xs leading-relaxed text-text-muted">
                          {EDITORIAL_SCORE_NOTE}{' '}
                          <a href="#how-the-scores-work" className="text-stone-teal underline underline-offset-4">
                            How the scores work
                          </a>
                        </p>

                        {selectedNodeRiskProfile && (
                          <div className="space-y-2 rounded-lg border border-border-subtle bg-surface-elevated p-3">
                            {[
                              ['Exposure', selectedNodeRiskProfile.exposure],
                              ['Substitution difficulty', selectedNodeRiskProfile.substitutability],
                              ['Lead-time pressure', selectedNodeRiskProfile.leadTime],
                              ['Geopolitical pressure', selectedNodeRiskProfile.geopolitical],
                            ].map(([label, value]) => (
                              <div key={label}>
                                <div className="mb-1 flex justify-between text-xs text-text-muted">
                                  <span>{label}</span>
                                  <span>{value}/10</span>
                                </div>
                                <div className="h-1.5 rounded-full bg-slate-deep">
                                  <div
                                    className="h-1.5 rounded-full bg-silicon-amber"
                                    style={{ width: `${Number(value) * 10}%` }}
                                  />
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Column 2: what happens if it fails and what to do */}
                      <div className="space-y-4">
                        {selectedNode.impact && (
                          <div className="bg-alert-red/10 border border-alert-red/20 p-4 rounded-lg">
                            <h4 className="text-sm font-semibold text-alert-red uppercase tracking-wider mb-2 flex items-center gap-2">
                              <AlertTriangle className="w-4 h-4" />
                              Failure Impact
                            </h4>
                            <p className="text-text-primary">{selectedNode.impact}</p>
                          </div>
                        )}

                        {(selectedNode.leadTime || selectedNode.substitutability) && (
                          <div className="grid gap-2">
                            {selectedNode.leadTime && (
                              <div className="rounded-lg border border-border-subtle bg-surface-elevated p-3">
                                <span className="text-xs uppercase text-text-muted">Lead-Time Reality</span>
                                <p className="mt-1 text-sm text-text-primary">{selectedNode.leadTime}</p>
                              </div>
                            )}
                            {selectedNode.substitutability && (
                              <div className="rounded-lg border border-border-subtle bg-surface-elevated p-3">
                                <span className="text-xs uppercase text-text-muted">Substitutability</span>
                                <p className="mt-1 text-sm text-text-primary">{selectedNode.substitutability}</p>
                              </div>
                            )}
                          </div>
                        )}

                        {selectedNode.mitigationOptions && (
                          <div>
                            <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-stone-teal">
                              <ShieldCheck className="w-4 h-4" />
                              Mitigation Moves
                            </h4>
                            <ul className="space-y-2">
                              {selectedNode.mitigationOptions.map(item => (
                                <li key={item} className="rounded-md bg-surface-elevated px-3 py-2 text-sm text-text-primary">
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      {/* Column 3: what to ask, watch, and where it sits in the chain */}
                      <div className="space-y-4">
                        {selectedNode.supplierQuestions && (
                          <div>
                            <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-silicon-amber-strong">
                              <FileText className="w-4 h-4" />
                              Supplier Questions
                            </h4>
                            <ul className="space-y-2">
                              {selectedNode.supplierQuestions.map(item => (
                                <li key={item} className="rounded-md border border-border-subtle px-3 py-2 text-sm text-text-primary">
                                  {item}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {selectedNode.signalsToWatch && (
                          <div>
                            <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-text-muted">
                              <Activity className="w-4 h-4" />
                              Signals To Watch
                            </h4>
                            <div className="flex flex-wrap gap-2">
                              {selectedNode.signalsToWatch.map(item => (
                                <Badge key={item} variant="outline" className="h-auto max-w-full shrink overflow-visible whitespace-normal rounded-lg border-border-subtle py-1 text-left text-text-muted">
                                  {item}
                                </Badge>
                              ))}
                            </div>
                          </div>
                        )}

                        {(upstreamNodes.length > 0 || downstreamNodes.length > 0) && (
                          <div>
                            <h4 className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-text-muted">
                              <Network className="w-4 h-4 text-stone-teal" />
                              Supply Chain Position
                            </h4>
                            <div className="space-y-4">
                              {upstreamNodes.length > 0 && (
                                <div>
                                  <div className="flex items-center gap-2 text-xs text-text-muted mb-2">
                                    <ArrowRight className="w-3 h-3" />
                                    Depends On
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {upstreamNodes.map(node => (
                                      <button
                                        key={node.id}
                                        onClick={() => handleSelectNode(node)}
                                        className="flex items-center gap-1.5 px-2 py-1 bg-surface-elevated rounded text-xs text-text-primary hover:bg-stone-teal/20 transition-colors"
                                      >
                                        <div
                                          className="w-2 h-2 rounded-full"
                                          style={{ backgroundColor: NODE_COLORS[node.type] }}
                                        />
                                        {node.name}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}

                              {downstreamNodes.length > 0 && (
                                <div>
                                  <div className="flex items-center gap-2 text-xs text-text-muted mb-2">
                                    <ArrowLeft className="w-3 h-3" />
                                    Supplies To
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    {downstreamNodes.map(node => (
                                      <button
                                        key={node.id}
                                        onClick={() => handleSelectNode(node)}
                                        className="flex items-center gap-1.5 px-2 py-1 bg-surface-elevated rounded text-xs text-text-primary hover:bg-stone-teal/20 transition-colors"
                                      >
                                        <div
                                          className="w-2 h-2 rounded-full"
                                          style={{ backgroundColor: NODE_COLORS[node.type] }}
                                        />
                                        {node.name}
                                      </button>
                                    ))}
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        )}

                        <div className="border-t border-border-subtle pt-3">
                          <div className="mb-2 flex items-center justify-between text-xs text-text-muted">
                            <span>Evidence</span>
                            {/* Each node's own date: re-checking one node moves only its stamp. */}
                            <span>{selectedNode.confidence ?? 'Medium'} confidence · last reviewed {formatReviewDate(selectedNode.lastReviewed)}</span>
                          </div>
                          {selectedNode.claimSources?.length ? (
                            <ul className="mb-2 space-y-1.5">
                              {selectedNode.claimSources.map(source => (
                                <li key={`${source.claim}-${source.url}`} className="text-xs text-text-muted">
                                  <span className="text-text-primary">{source.claim}</span>
                                  {' · '}
                                  <a
                                    href={source.url}
                                    target="_blank"
                                    rel="noreferrer"
                                    className="inline-flex items-center gap-1 text-stone-teal hover:text-silicon-amber-strong"
                                  >
                                    <ExternalLink className="w-3 h-3" />
                                    {source.title ?? source.publisher}
                                  </a>
                                  {source.title ? `, ${source.publisher}, ${source.date}` : `, ${source.date}`}
                                </li>
                              ))}
                            </ul>
                          ) : null}
                          {selectedNode.evidence?.length ? (
                            <div className="space-y-1">
                              {selectedNode.evidence.map(source => (
                                <a
                                  key={source.url}
                                  href={source.url}
                                  target="_blank"
                                  rel="noreferrer"
                                  className="flex items-center gap-1.5 text-xs text-stone-teal hover:text-silicon-amber-strong"
                                >
                                  <ExternalLink className="w-3 h-3" />
                                  {source.label}
                                </a>
                              ))}
                            </div>
                          ) : selectedNode.claimSources?.length ? null : (
                            <p className="text-xs text-text-muted">Curated Silicon & Stone assessment. Source references pending detailed review.</p>
                          )}
                          {selectedNode.claimSources?.length || selectedNode.panelFooter ? (
                            <p className="mt-3 text-xs leading-relaxed text-text-muted">{PANEL_SOURCE_FOOTER}</p>
                          ) : null}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              )}
            </AnimatePresence>
          </div>

          <Card className="mt-6 bg-stone-charcoal border-border-subtle">
            <CardHeader>
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <CardTitle className="text-text-primary">Exposure Report Snapshot</CardTitle>
                  <CardDescription>
                    A concise starting point for the supply-chain conversation. Scores are editorial judgements by Silicon & Stone, not measurements.
                  </CardDescription>
                  <p className="mt-2 text-sm text-text-muted">
                    {EDITORIAL_SCORE_NOTE}{' '}
                    <a href="#how-the-scores-work" className="text-stone-teal underline underline-offset-4">
                      How the scores work
                    </a>
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <CopyMarkdownButton
                    toolName="Supply Chain Mapper"
                    filename={`supply-chain-snapshot-${new Date().toISOString().slice(0, 10)}.md`}
                    getMarkdown={() => supplyChainMapperMarkdown({
                      profile: exposureProfile,
                      scenario: selectedScenario,
                      topNodes: topExposureNodes,
                      selectedNode,
                      selectedNodeExposureScore,
                    })}
                  />
                  <Button
                    variant="outline"
                    onClick={requestBrief}
                    className="border-silicon-amber text-silicon-amber-strong hover:bg-silicon-amber/10"
                  >
                    <Mail className="w-4 h-4" />
                    Email me the brief
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="grid gap-4 lg:grid-cols-3">
              <div>
                <h3 className="mb-2 text-xs uppercase tracking-wider text-text-muted">Highest Exposure</h3>
                <div className="space-y-2">
                  {/* All five, so the snapshot matches the ranking list above. */}
                  {topExposureNodes.map(node => (
                    <div key={node.id} className="rounded-md border border-border-subtle bg-surface-elevated px-3 py-2">
                      <div className="flex items-center justify-between gap-3">
                        <span className="text-sm font-medium text-text-primary">{node.name}</span>
                        <span className="font-mono text-sm text-silicon-amber-strong">{formatScore(node.exposureScore)}/10</span>
                      </div>
                      {node.impact && <p className="mt-1 text-xs text-text-muted">{node.impact}</p>}
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <h3 className="mb-2 text-xs uppercase tracking-wider text-text-muted">First Response Moves</h3>
                  <ul className="space-y-2">
                    {selectedScenario.responseMoves.map(move => (
                      <li key={move} className="rounded-md border border-border-subtle px-3 py-2 text-sm text-text-primary">
                        {move}
                      </li>
                    ))}
                  </ul>
                </div>
                <div>
                  <h3 className="mb-2 text-xs uppercase tracking-wider text-text-muted">Mitigation Moves For These Nodes</h3>
                  <AttributedList items={runGuidance.mitigationMoves} />
                </div>
              </div>

              <div className="space-y-5">
                <div>
                  <h3 className="mb-2 text-xs uppercase tracking-wider text-text-muted">Questions For Procurement</h3>
                  <AttributedList items={runGuidance.supplierQuestions} filled />
                </div>
                <div>
                  <h3 className="mb-2 text-xs uppercase tracking-wider text-text-muted">Signals To Watch</h3>
                  <AttributedList items={runGuidance.signalsToWatch} />
                </div>
              </div>
            </CardContent>
            {/* The highest-intent placement on the page: the reader has a
                result in hand. The link is the catalogue's, never retyped. */}
            <div className="border-t border-border-subtle px-6 py-4 text-sm leading-relaxed text-text-muted">
              This snapshot works at industry level. To have it drawn against your own bill of
              materials and suppliers, with the evidence recorded, see the{' '}
              <Link href={FOLLOW_ON_MODULE.href} className="text-stone-teal underline underline-offset-4">
                {FOLLOW_ON_MODULE.name}
              </Link>
              .
            </div>
          </Card>
        </section>

        {/* The module band follows the snapshot directly. It used to sit below
            the subscribe card and a button that sent the reader to the Drift
            Retainer, so the one call to action visible after the result pointed
            at the wrong product and the right one was a screen further down. */}
        <section className="mx-auto max-w-7xl px-6 pb-8 lg:px-8 2xl:max-w-[1600px]">
          <HowTheScoresWork />
        </section>

        <FollowOnBriefing toolName="Supply Chain Mapper" />
        <FollowOnModule moduleId="manufacturing-exposure" />

        <section className="mx-auto max-w-7xl px-6 py-8 lg:px-8">
          <ToolSubscribeCard tool="supply-chain-mapper" />

          {/* CTA — kept at the owner's request, pointed at the module. */}
          <div className="flex justify-center pt-8">
            <Link href={FOLLOW_ON_MODULE.href}>
              <Button className="bg-accent-fill text-ink-on-accent hover:bg-accent-fill/90">
                Request Supply Chain Exposure Report
              </Button>
            </Link>
          </div>
        </section>
      </main>

      <Footer />
      <EmailGateOverlay
        tool="supply-chain-mapper"
        isOpen={showGate}
        onUnlock={unlock}
        onDismiss={dismiss}
        toolName="Supply Chain Mapper"
        resultLabel="the printable brief"
      />
    </div>
  )
}

/** A guidance list where each line names the top-ranked node it came from. */
function AttributedList({ items, filled = false }: { items: { text: string; nodeId: string; nodeName: string }[]; filled?: boolean }) {
  if (items.length === 0) {
    return (
      <p className="text-sm text-text-muted">
        The nodes ranked top here have no detailed notes yet. Start with second sources and allocation rights.
      </p>
    )
  }
  return (
    <ul className="space-y-2">
      {items.map(item => (
        <li
          key={`${item.nodeId}-${item.text}`}
          className={`rounded-md px-3 py-2 text-sm text-text-primary ${filled ? 'bg-surface-elevated' : 'border border-border-subtle'}`}
        >
          {item.text}
          <span className="mt-0.5 block text-xs text-text-muted">{item.nodeName}</span>
        </li>
      ))}
    </ul>
  )
}
