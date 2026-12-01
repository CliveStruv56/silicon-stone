// Supply Chain Mapper Data
// Global semiconductor supply chain nodes and connections

export type NodeType = 'Fab' | 'Material' | 'Equipment' | 'Design' | 'Packaging' | 'IP'
export type RiskLevel = 'High' | 'Medium' | 'Low'
export type ConnectionType = 'material' | 'equipment' | 'design' | 'product' | 'packaging' | 'ip'
export type ConfidenceLevel = 'High' | 'Medium' | 'Low'
export type ScenarioId = 'baseline' | 'taiwan-disruption' | 'euv-constraint' | 'hbm-shortage' | 'export-controls'
export type ChipExposure = 'ai-accelerators' | 'automotive-mcus' | 'industrial-control' | 'networking' | 'consumer-devices'
export type SourcingFlexibility = 'single-source' | 'dual-source' | 'multi-source'
export type IndustrySector =
  | 'industrial-manufacturing'
  | 'automotive'
  | 'ai-infrastructure'
  | 'cloud-data-center'
  | 'consumer-electronics'
  | 'defence-aerospace'
  | 'medical-devices'
  | 'telecom-networking'
  | 'energy-utilities'

/** A whole-report reference: supports the node in general, not one sentence. */
export interface EvidenceSource {
  label: string
  url: string
}

/**
 * A source tied to one specific claim on a node (a market share, a "sole
 * supplier" line). Nodes carry these once their text has been fact-checked
 * claim by claim; the panel and the Markdown export list them under the node.
 * Adding them to one node changes nothing on any other.
 */
export interface ClaimSource {
  /** The claim as it appears on screen, or the part of it this source supports. */
  claim: string
  url: string
  publisher: string
  /** Publication date of the source, ISO `YYYY-MM-DD` (or `YYYY-MM` / `YYYY` when that is all the source gives). */
  date: string
  /** Optional short title of the document. */
  title?: string
}

export interface NodeRiskProfile {
  exposure: number
  substitutability: number
  leadTime: number
  geopolitical: number
}

export interface SupplyChainNode {
  id: string
  name: string
  coordinates: [number, number] // [longitude, latitude]
  type: NodeType
  risk: RiskLevel
  details: string
  impact: string
  dependencies?: string[] // IDs of nodes this depends on
  marketShare?: string
  country: string
  riskProfile?: NodeRiskProfile
  leadTime?: string
  substitutability?: string
  mitigationOptions?: string[]
  supplierQuestions?: string[]
  signalsToWatch?: string[]
  evidence?: EvidenceSource[]
  /** Per-claim sources, added as each node's text is fact-checked. */
  claimSources?: ClaimSource[]
  /**
   * When this node's text and scores were last reviewed, ISO `YYYY-MM-DD`.
   * Required and per node: a node re-checked later gets its own date here,
   * and no other node's stamp moves with it.
   */
  lastReviewed: string
  confidence?: ConfidenceLevel
  affects?: ChipExposure[]
}

export interface SupplyChainConnection {
  from: string
  to: string
  type: ConnectionType
  label?: string
}

export interface SupplyChainScenario {
  id: ScenarioId
  name: string
  summary: string
  affectedCountries: string[]
  affectedTypes: NodeType[]
  /**
   * How directly the scenario hits a named node, 0 to 10. Nodes not named
   * here take a lower fallback from `affectedCountries` / `affectedTypes`
   * (see `getScenarioPressure`). Editorial judgement, not measured data.
   */
  nodePressure: Partial<Record<string, number>>
  responseMoves: string[]
}

export interface ExposureProfile {
  industry: IndustrySector
  chipExposure: ChipExposure
  sourcingFlexibility: SourcingFlexibility
  geography: string
}

export const INDUSTRY_SECTOR_OPTIONS: { value: IndustrySector; label: string }[] = [
  { value: 'industrial-manufacturing', label: 'Industrial manufacturing' },
  { value: 'automotive', label: 'Automotive / mobility' },
  { value: 'ai-infrastructure', label: 'AI infrastructure / accelerator buyer' },
  { value: 'cloud-data-center', label: 'Cloud / data centre' },
  { value: 'consumer-electronics', label: 'Consumer electronics' },
  { value: 'defence-aerospace', label: 'Defence / aerospace' },
  { value: 'medical-devices', label: 'Medical devices' },
  { value: 'telecom-networking', label: 'Telecom / networking' },
  { value: 'energy-utilities', label: 'Energy / utilities' },
]

export function getIndustrySectorLabel(value: IndustrySector): string {
  return INDUSTRY_SECTOR_OPTIONS.find((option) => option.value === value)?.label ?? value
}

export const CHIP_EXPOSURE_OPTIONS: { value: ChipExposure; label: string }[] = [
  { value: 'ai-accelerators', label: 'AI accelerators / GPUs' },
  { value: 'automotive-mcus', label: 'Automotive electronics' },
  { value: 'industrial-control', label: 'Industrial control systems' },
  { value: 'networking', label: 'Networking / infrastructure' },
  { value: 'consumer-devices', label: 'Consumer devices' },
]

export const SOURCING_OPTIONS: { value: SourcingFlexibility; label: string }[] = [
  { value: 'single-source', label: 'Single-source or unclear' },
  { value: 'dual-source', label: 'Dual-source for key parts' },
  { value: 'multi-source', label: 'Multi-source with qualified alternates' },
]

export const GEOGRAPHY_OPTIONS: { value: string; label: string }[] = [
  { value: 'europe', label: 'Europe-facing operations' },
  { value: 'asia', label: 'Asia-heavy supply base' },
  { value: 'global', label: 'Global / mixed exposure' },
]

/** The on-screen label for any profile option, so the export never prints a raw code. */
export function getProfileLabels(profile: ExposureProfile): Record<keyof ExposureProfile, string> {
  return {
    industry: getIndustrySectorLabel(profile.industry),
    chipExposure: CHIP_EXPOSURE_OPTIONS.find(o => o.value === profile.chipExposure)?.label ?? profile.chipExposure,
    sourcingFlexibility: SOURCING_OPTIONS.find(o => o.value === profile.sourcingFlexibility)?.label ?? profile.sourcingFlexibility,
    geography: GEOGRAPHY_OPTIONS.find(o => o.value === profile.geography)?.label ?? profile.geography,
  }
}

/** `2026-05-11` → `11 May 2026`. Formats only; never changes the date. */
export function formatReviewDate(iso: string): string {
  const [y, m, d] = iso.split('-').map(Number)
  if (!y || !m || !d) return iso
  const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December']
  return `${d} ${months[m - 1]} ${y}`
}

const SOURCE_OECD_2025: EvidenceSource = {
  label: 'OECD semiconductor value-chain mapping, 2025',
  url: 'https://www.oecd.org/en/publications/mapping-the-semiconductor-value-chain_4154cdbf-en.html',
}

const SOURCE_CSET: EvidenceSource = {
  label: 'CSET semiconductor supply chain assessment',
  url: 'https://cset.georgetown.edu/publication/the-semiconductor-supply-chain/',
}

const SOURCE_DELOITTE: EvidenceSource = {
  label: 'Deloitte semiconductor shortage analysis',
  url: 'https://www2.deloitte.com/us/en/insights/industry/technology/semiconductor-chip-shortage-supply-chain.html',
}

/**
 * The date the whole node set was last reviewed together (the data last
 * changed on 13 May 2026). Every node points at it through its own
 * `lastReviewed` field; when a node is re-checked on its own, give that node
 * a new date literal and leave this constant and the other nodes alone.
 */
const MAPPER_DATA_REVIEWED = '2026-05-11'

const RISK_DEFAULTS: Record<RiskLevel, NodeRiskProfile> = {
  High: { exposure: 9, substitutability: 8, leadTime: 8, geopolitical: 8 },
  Medium: { exposure: 6, substitutability: 5, leadTime: 5, geopolitical: 5 },
  Low: { exposure: 3, substitutability: 3, leadTime: 3, geopolitical: 3 },
}

// --- Node Locations ---

export const SUPPLY_CHAIN_NODES: SupplyChainNode[] = [
  // === FABS ===
  {
    id: 'tsmc-hsinchu',
    name: 'TSMC Hsinchu',
    coordinates: [120.9675, 24.8138],
    type: 'Fab',
    risk: 'High',
    details: "World's most advanced logic foundry. Produces over 90% of the world's most advanced chips (<7nm).",
    impact: 'Global shutdown of AI accelerators, smartphones, and advanced computing.',
    marketShare: '56% of global foundry market',
    country: 'Taiwan',
    dependencies: ['asml-veldhoven', 'neon-ukraine', 'sumco-japan'],
    riskProfile: { exposure: 10, substitutability: 9, leadTime: 9, geopolitical: 9 },
    leadTime: 'Meaningful alternative advanced-node capacity takes years, not quarters.',
    substitutability: 'Low for leading-edge logic and AI accelerator demand.',
    mitigationOptions: ['Identify package-level dependency on TSMC nodes', 'Separate mature-node and leading-edge exposure', 'Pre-negotiate allocation with design and EMS partners'],
    supplierQuestions: ['Which products depend on TSMC below 7nm?', 'Which second-source options are qualified today?', 'What allocation rights exist during foundry constraint?'],
    signalsToWatch: ['Taiwan Strait military activity', 'TSMC advanced-node capacity commentary', 'EUV tool delivery delays'],
    evidence: [SOURCE_OECD_2025, SOURCE_CSET],
    lastReviewed: MAPPER_DATA_REVIEWED,
    confidence: 'High',
    affects: ['ai-accelerators', 'consumer-devices', 'networking'],
  },
  {
    id: 'tsmc-tainan',
    name: 'TSMC Tainan (Fab 18)',
    coordinates: [120.2513, 22.9908],
    type: 'Fab',
    risk: 'High',
    details: 'Primary 5nm/3nm production facility. Key supplier for Apple, Nvidia, AMD.',
    impact: 'Critical shortage of leading-edge processors.',
    marketShare: 'Primary 3nm node globally',
    country: 'Taiwan',
    dependencies: ['asml-veldhoven', 'neon-ukraine'],
    riskProfile: { exposure: 10, substitutability: 9, leadTime: 9, geopolitical: 9 },
    leadTime: 'Advanced-node substitution requires redesign, qualification, and committed capacity.',
    substitutability: 'Low for 5nm/3nm products already designed around TSMC processes.',
    mitigationOptions: ['Inventory product lines by process node', 'Prioritise revenue-critical SKUs for allocation planning', 'Model redesign cost for alternative nodes'],
    supplierQuestions: ['Which SKUs are on 5nm/3nm?', 'What is the foundry allocation path during disruption?', 'Can any designs be ported to mature or alternative nodes?'],
    signalsToWatch: ['TSMC 3nm/2nm ramp news', 'Taiwan power/water constraints', 'Cross-strait insurance and shipping signals'],
    evidence: [SOURCE_OECD_2025, SOURCE_CSET],
    lastReviewed: MAPPER_DATA_REVIEWED,
    confidence: 'High',
    affects: ['ai-accelerators', 'consumer-devices'],
  },
  {
    id: 'samsung-pyeongtaek',
    name: 'Samsung Pyeongtaek',
    coordinates: [127.0892, 37.0892],
    type: 'Fab',
    risk: 'High',
    details: "World's largest semiconductor complex. Memory and logic production.",
    impact: 'DRAM/NAND shortage affecting data centres and consumer electronics.',
    marketShare: '40% of global DRAM',
    country: 'South Korea',
    dependencies: ['asml-veldhoven', 'neon-ukraine', 'palladium-russia'],
    riskProfile: { exposure: 8, substitutability: 6, leadTime: 7, geopolitical: 6 },
    leadTime: 'Memory supply can reprice quickly; qualified alternatives still depend on package and controller compatibility.',
    substitutability: 'Medium for standard memory, lower for advanced HBM-adjacent needs.',
    mitigationOptions: ['Segment commodity DRAM from HBM exposure', 'Confirm approved vendor list breadth', 'Track memory price and allocation triggers'],
    supplierQuestions: ['Which products require Samsung-specific DRAM or NAND?', 'What alternates are qualified?', 'What inventory buffer exists for memory components?'],
    signalsToWatch: ['Korean memory capex signals', 'HBM allocation announcements', 'EUV memory layer demand'],
    evidence: [SOURCE_CSET, SOURCE_OECD_2025],
    lastReviewed: MAPPER_DATA_REVIEWED,
    confidence: 'Medium',
    affects: ['ai-accelerators', 'consumer-devices', 'networking'],
  },
  {
    id: 'sk-hynix-icheon',
    name: 'SK Hynix Icheon',
    coordinates: [127.4350, 37.2795],
    type: 'Fab',
    risk: 'High',
    details: 'Major DRAM producer. Critical for HBM (High Bandwidth Memory) for AI.',
    impact: 'AI training hardware shortage, memory price spikes.',
    marketShare: '28% of global DRAM',
    country: 'South Korea',
    dependencies: ['asml-veldhoven', 'neon-ukraine'],
    riskProfile: { exposure: 9, substitutability: 7, leadTime: 8, geopolitical: 6 },
    leadTime: 'HBM commitments are capacity-constrained and usually locked far ahead of demand.',
    substitutability: 'Low for AI accelerator packages tied to specific HBM generations.',
    mitigationOptions: ['Map HBM generation exposure', 'Confirm allocation through accelerator vendor', 'Create fallbacks for non-HBM compute workloads'],
    supplierQuestions: ['Which accelerators require SK Hynix HBM?', 'Are HBM allocations committed or forecast-only?', 'What lower-memory alternatives preserve operations?'],
    signalsToWatch: ['HBM3E/HBM4 qualification news', 'Nvidia/SK Hynix supply agreements', 'Korean memory export and capex signals'],
    evidence: [SOURCE_OECD_2025],
    lastReviewed: MAPPER_DATA_REVIEWED,
    confidence: 'Medium',
    affects: ['ai-accelerators'],
  },
  {
    id: 'intel-ireland',
    name: 'Intel Leixlip',
    coordinates: [-6.4967, 53.3658],
    type: 'Fab',
    risk: 'Medium',
    details: "Intel's European manufacturing hub. Advanced logic production.",
    impact: 'EU chip supply disruption, Intel processor shortages.',
    marketShare: 'Key EU production node',
    country: 'Ireland',
    lastReviewed: MAPPER_DATA_REVIEWED,
    dependencies: ['asml-veldhoven', 'amat-santaclara'],
  },
  {
    id: 'intel-oregon',
    name: 'Intel Hillsboro',
    coordinates: [-122.9365, 45.5428],
    type: 'Fab',
    risk: 'Low',
    details: 'Intel D1X R&D fab. Process technology development.',
    impact: 'Slowed Intel node development, competitive disadvantage.',
    country: 'USA',
    lastReviewed: MAPPER_DATA_REVIEWED,
    dependencies: ['asml-veldhoven', 'amat-santaclara'],
  },
  {
    id: 'globalfoundries-dresden',
    name: 'GlobalFoundries Dresden',
    coordinates: [13.7373, 51.0504],
    type: 'Fab',
    risk: 'Medium',
    details: "EU's largest mature-node fab. Automotive and industrial chips.",
    impact: 'European automotive chip shortage.',
    marketShare: 'Key automotive supplier',
    country: 'Germany',
    lastReviewed: MAPPER_DATA_REVIEWED,
    dependencies: ['asml-veldhoven', 'amat-santaclara'],
  },
  {
    id: 'tsmc-arizona',
    name: 'TSMC Arizona',
    coordinates: [-112.0740, 33.4484],
    type: 'Fab',
    risk: 'Low',
    details: 'US reshoring initiative. 4nm production planned.',
    impact: 'Delayed US chip sovereignty timeline.',
    marketShare: 'Future capacity',
    country: 'USA',
    lastReviewed: MAPPER_DATA_REVIEWED,
    dependencies: ['asml-veldhoven', 'amat-santaclara'],
  },
  {
    id: 'micron-hiroshima',
    name: 'Micron Hiroshima',
    coordinates: [132.4553, 34.3853],
    type: 'Fab',
    risk: 'Medium',
    details: 'Advanced DRAM development and production facility.',
    impact: 'DRAM technology development slowdown.',
    country: 'Japan',
    lastReviewed: MAPPER_DATA_REVIEWED,
    dependencies: ['tokyo-electron', 'sumco-japan'],
  },

  // === MATERIALS ===
  {
    id: 'neon-ukraine',
    name: 'Neon Gas (Odessa/Mariupol)',
    coordinates: [30.7233, 46.4825],
    type: 'Material',
    risk: 'High',
    details: 'Critical noble gas for laser lithography. 50%+ of global supply pre-2022.',
    impact: 'Laser etching disruption, demonstrated in 2022 supply shock.',
    marketShare: '50% of purified neon (pre-war)',
    country: 'Ukraine',
    riskProfile: { exposure: 7, substitutability: 6, leadTime: 6, geopolitical: 9 },
    leadTime: 'Purification capacity can shift, but high-purity semiconductor qualification is not immediate.',
    substitutability: 'Medium; alternatives exist but require quality assurance and contract coverage.',
    mitigationOptions: ['Ask fabs about qualified noble gas sources', 'Confirm buffer stock assumptions', 'Track gas supplier geographic concentration'],
    supplierQuestions: ['Which noble gas suppliers support the fab process?', 'What purity and stockpile assumptions are in place?', 'Have alternate sources been qualified since 2022?'],
    signalsToWatch: ['Ukraine infrastructure disruptions', 'Rare gas price spikes', 'Fab notices on consumables'],
    evidence: [SOURCE_CSET, SOURCE_OECD_2025],
    lastReviewed: MAPPER_DATA_REVIEWED,
    confidence: 'Medium',
    affects: ['ai-accelerators', 'automotive-mcus', 'industrial-control', 'consumer-devices', 'networking'],
  },
  {
    id: 'palladium-russia',
    name: 'Palladium (Norilsk)',
    coordinates: [88.2090, 69.3535],
    type: 'Material',
    risk: 'High',
    details: 'Critical for MLCC (capacitors) and plating. 40% of global supply.',
    impact: 'Capacitor shortage affecting all electronics.',
    marketShare: '40% of global palladium',
    country: 'Russia',
    lastReviewed: MAPPER_DATA_REVIEWED,
  },
  {
    id: 'rare-earths-china',
    name: 'Rare Earth Processing',
    coordinates: [109.7813, 40.6584],
    type: 'Material',
    risk: 'High',
    details: 'Baotou refining. 60%+ of global rare earth processing.',
    impact: 'Magnet and electronics materials crisis.',
    marketShare: '60% of global processing',
    country: 'China',
    lastReviewed: MAPPER_DATA_REVIEWED,
  },
  {
    id: 'sumco-japan',
    name: 'SUMCO Silicon Wafers',
    coordinates: [130.4017, 33.5902],
    type: 'Material',
    risk: 'Medium',
    details: 'Major silicon wafer supplier. Critical substrate material.',
    impact: 'Fab production slowdown, wafer price increases.',
    marketShare: '25% of global wafers',
    country: 'Japan',
    lastReviewed: MAPPER_DATA_REVIEWED,
  },
  {
    id: 'photoresist-japan',
    name: 'JSR/TOK Photoresists',
    coordinates: [139.6917, 35.6895],
    type: 'Material',
    risk: 'High',
    details: 'EUV photoresist suppliers. Japan controls 90% of market.',
    impact: 'Advanced lithography halt, node development freeze.',
    marketShare: '90% of EUV photoresist',
    country: 'Japan',
    riskProfile: { exposure: 8, substitutability: 8, leadTime: 7, geopolitical: 4 },
    leadTime: 'Material qualification is slow because process recipes are tightly tuned.',
    substitutability: 'Low for advanced EUV processes.',
    mitigationOptions: ['Confirm resist supplier diversity through foundry partners', 'Track Japan/Taiwan local production moves', 'Separate EUV and non-EUV product exposure'],
    supplierQuestions: ['Which photoresist family is used for critical layers?', 'Are second sources process-qualified?', 'What is the fab response plan for chemical allocation?'],
    signalsToWatch: ['Japanese chemical export rules', 'Photoresist capacity announcements', 'High-NA EUV material readiness'],
    evidence: [SOURCE_OECD_2025, SOURCE_CSET],
    lastReviewed: MAPPER_DATA_REVIEWED,
    confidence: 'Medium',
    affects: ['ai-accelerators', 'consumer-devices', 'networking'],
  },
  {
    id: 'siltronic-germany',
    name: 'Siltronic Wafers',
    coordinates: [12.0958, 48.8777],
    type: 'Material',
    risk: 'Medium',
    details: 'Major European silicon wafer producer.',
    impact: 'European fab supply chain disruption.',
    marketShare: '15% of global wafers',
    country: 'Germany',
    lastReviewed: MAPPER_DATA_REVIEWED,
  },

  // === EQUIPMENT ===
  {
    id: 'asml-veldhoven',
    name: 'ASML Veldhoven',
    coordinates: [5.4100, 51.4100],
    type: 'Equipment',
    risk: 'High',
    details: 'Sole source for EUV lithography machines. No alternative exists.',
    impact: 'Complete halt of advanced node development globally.',
    marketShare: '100% of EUV systems',
    country: 'Netherlands',
    dependencies: ['zeiss-oberkochen', 'trumpf-germany'],
    riskProfile: { exposure: 10, substitutability: 10, leadTime: 10, geopolitical: 7 },
    leadTime: 'EUV capacity is governed by specialised machines, subcomponents, and long installation cycles.',
    substitutability: 'Very low; no practical alternative exists for advanced EUV lithography.',
    mitigationOptions: ['Separate EUV-dependent products from mature-node products', 'Track foundry tool allocation and install base', 'Model delayed node migration scenarios'],
    supplierQuestions: ['Which products require EUV layers?', 'What tool-capacity assumptions sit behind supplier forecasts?', 'What happens if node migration slips by 12-24 months?'],
    signalsToWatch: ['ASML backlog and shipment commentary', 'Export control changes', 'High-NA adoption timing'],
    evidence: [SOURCE_DELOITTE, SOURCE_OECD_2025],
    lastReviewed: MAPPER_DATA_REVIEWED,
    confidence: 'High',
    affects: ['ai-accelerators', 'consumer-devices', 'networking'],
  },
  {
    id: 'amat-santaclara',
    name: 'Applied Materials',
    coordinates: [-121.9552, 37.3861],
    type: 'Equipment',
    risk: 'Medium',
    details: 'Leading deposition and etch equipment supplier.',
    impact: 'Fab expansion and maintenance delays.',
    marketShare: '20% of wafer fab equipment',
    country: 'USA',
    lastReviewed: MAPPER_DATA_REVIEWED,
  },
  {
    id: 'lam-fremont',
    name: 'Lam Research',
    coordinates: [-121.9886, 37.5485],
    type: 'Equipment',
    risk: 'Medium',
    details: 'Leading etch and deposition equipment for memory.',
    impact: 'Memory fab capacity constraints.',
    marketShare: '15% of wafer fab equipment',
    country: 'USA',
    lastReviewed: MAPPER_DATA_REVIEWED,
  },
  {
    id: 'tokyo-electron',
    name: 'Tokyo Electron',
    coordinates: [139.7690, 35.6804],
    type: 'Equipment',
    risk: 'Medium',
    details: 'Major equipment supplier for coater/developer and etch.',
    impact: 'Fab tooling shortages.',
    marketShare: '15% of wafer fab equipment',
    country: 'Japan',
    lastReviewed: MAPPER_DATA_REVIEWED,
  },
  {
    id: 'zeiss-oberkochen',
    name: 'ZEISS Oberkochen',
    coordinates: [10.0958, 48.7837],
    type: 'Equipment',
    risk: 'High',
    details: 'Sole supplier of EUV optics for ASML. Extreme precision manufacturing.',
    impact: "ASML's EUV production halts without ZEISS optics.",
    marketShare: '100% of EUV optics',
    country: 'Germany',
    riskProfile: { exposure: 9, substitutability: 10, leadTime: 10, geopolitical: 3 },
    leadTime: 'Precision optics capacity cannot be duplicated quickly.',
    substitutability: 'Very low; effectively a sole-source EUV subsystem.',
    mitigationOptions: ['Treat ASML exposure as a sub-tier European dependency', 'Monitor optics capacity expansion', 'Avoid assuming foundry diversification removes EUV exposure'],
    supplierQuestions: ['Does foundry capacity rely on new EUV installs?', 'Which fabs are exposed to High-NA transition timing?', 'What mature-node fallback exists?'],
    signalsToWatch: ['ZEISS SMT capacity signals', 'ASML EUV shipment cadence', 'High-NA optics production updates'],
    evidence: [SOURCE_DELOITTE, SOURCE_OECD_2025],
    lastReviewed: MAPPER_DATA_REVIEWED,
    confidence: 'High',
    affects: ['ai-accelerators', 'consumer-devices', 'networking'],
  },
  {
    id: 'trumpf-germany',
    name: 'TRUMPF Lasers',
    coordinates: [9.1770, 48.7758],
    type: 'Equipment',
    risk: 'High',
    details: 'Sole supplier of EUV light source lasers for ASML.',
    impact: 'EUV system production impossible without TRUMPF lasers.',
    marketShare: '100% of EUV lasers',
    country: 'Germany',
    riskProfile: { exposure: 9, substitutability: 10, leadTime: 10, geopolitical: 3 },
    leadTime: 'EUV light-source production is a specialist bottleneck with long engineering cycles.',
    substitutability: 'Very low; EUV systems depend on specialised laser subsystems.',
    mitigationOptions: ['Include EUV subsystems in board-level risk narrative', 'Track laser supplier capacity and ASML install targets', 'Plan for tool delivery slippage'],
    supplierQuestions: ['Are supplier forecasts dependent on new EUV tools?', 'What lead-time assumptions are baked into capacity plans?', 'Which products can run on installed capacity only?'],
    signalsToWatch: ['TRUMPF laser production updates', 'ASML lead-time commentary', 'High-NA EUV ramp news'],
    evidence: [SOURCE_DELOITTE, SOURCE_OECD_2025],
    lastReviewed: MAPPER_DATA_REVIEWED,
    confidence: 'High',
    affects: ['ai-accelerators', 'consumer-devices', 'networking'],
  },

  // === DESIGN ===
  {
    id: 'nvidia-santaclara',
    name: 'Nvidia Santa Clara',
    coordinates: [-121.9681, 37.3541],
    type: 'Design',
    risk: 'Low',
    details: 'AI accelerator architecture monopoly. GPU and AI chip design.',
    impact: 'AI development slowdown, market volatility.',
    marketShare: '80%+ of AI accelerators',
    country: 'USA',
    lastReviewed: MAPPER_DATA_REVIEWED,
    dependencies: ['tsmc-hsinchu', 'sk-hynix-icheon'],
  },
  {
    id: 'amd-santaclara',
    name: 'AMD Santa Clara',
    coordinates: [-121.9778, 37.3818],
    type: 'Design',
    risk: 'Low',
    details: 'CPU and GPU design. Key competitor to Intel and Nvidia.',
    impact: 'Reduced competition in processor market.',
    country: 'USA',
    lastReviewed: MAPPER_DATA_REVIEWED,
    dependencies: ['tsmc-hsinchu'],
  },
  {
    id: 'arm-cambridge',
    name: 'ARM Cambridge',
    coordinates: [0.1218, 52.2053],
    type: 'Design',
    risk: 'Medium',
    details: 'Dominant mobile/embedded CPU architecture. 99% of smartphones.',
    impact: 'Mobile and IoT chip design disruption.',
    marketShare: '99% of mobile CPUs',
    country: 'UK',
    lastReviewed: MAPPER_DATA_REVIEWED,
  },
  {
    id: 'qualcomm-sandiego',
    name: 'Qualcomm San Diego',
    coordinates: [-117.1611, 32.7157],
    type: 'Design',
    risk: 'Low',
    details: 'Mobile SoC and modem design. 5G IP leader.',
    impact: 'Mobile connectivity and SoC supply issues.',
    marketShare: '30% of mobile SoCs',
    country: 'USA',
    lastReviewed: MAPPER_DATA_REVIEWED,
    dependencies: ['tsmc-hsinchu', 'samsung-pyeongtaek'],
  },
  {
    id: 'broadcom-sanjose',
    name: 'Broadcom San Jose',
    coordinates: [-121.8863, 37.3382],
    type: 'Design',
    risk: 'Low',
    details: 'Networking and infrastructure chip design.',
    impact: 'Data centre and networking equipment delays.',
    country: 'USA',
    lastReviewed: MAPPER_DATA_REVIEWED,
    dependencies: ['tsmc-hsinchu'],
  },

  // === PACKAGING AND SUBSTRATES ===
  {
    id: 'tsmc-cowos',
    name: 'TSMC CoWoS Packaging',
    coordinates: [120.6839, 24.1477],
    type: 'Packaging',
    risk: 'High',
    details: 'Advanced packaging capacity for AI accelerators. Logic dies and HBM are integrated here, making packaging throughput a direct AI hardware constraint.',
    impact: 'AI accelerator supply is constrained even when front-end wafer capacity is available.',
    marketShare: 'Dominant advanced AI packaging route',
    country: 'Taiwan',
    dependencies: ['tsmc-hsinchu', 'sk-hynix-icheon', 'abf-substrates-japan'],
    riskProfile: { exposure: 10, substitutability: 8, leadTime: 9, geopolitical: 9 },
    leadTime: 'Advanced packaging capacity expansion requires specialist tools, substrate supply, and customer qualification.',
    substitutability: 'Low for accelerator designs already qualified on CoWoS-like flows.',
    mitigationOptions: ['Map accelerator exposure to packaging technology', 'Ask vendors whether constraint is wafer, HBM, or packaging', 'Prioritise workloads that can run on non-CoWoS hardware'],
    supplierQuestions: ['Which package technology does the accelerator use?', 'Is delivery constrained by CoWoS capacity?', 'What is the committed allocation versus forecast demand?'],
    signalsToWatch: ['TSMC advanced packaging capex', 'Nvidia and AMD accelerator allocation', 'Substrate shortage commentary'],
    evidence: [SOURCE_OECD_2025],
    lastReviewed: MAPPER_DATA_REVIEWED,
    confidence: 'Medium',
    affects: ['ai-accelerators'],
  },
  {
    id: 'abf-substrates-japan',
    name: 'ABF Substrate Film',
    coordinates: [139.7671, 35.6812],
    type: 'Material',
    risk: 'High',
    details: 'Critical build-up film used in high-performance chip packages. Substrate shortages can throttle server CPUs, GPUs, and networking silicon.',
    impact: 'Packaging bottlenecks and delayed high-end compute/networking hardware.',
    marketShare: 'Highly concentrated specialist material',
    country: 'Japan',
    riskProfile: { exposure: 8, substitutability: 8, leadTime: 8, geopolitical: 4 },
    leadTime: 'Substrate material and package qualification normally move on multi-quarter timelines.',
    substitutability: 'Low for already-qualified high-performance packages.',
    mitigationOptions: ['Ask suppliers about package substrate allocation', 'Separate standard PCB risk from advanced package substrate risk', 'Monitor substrate vendor expansion'],
    supplierQuestions: ['Which package substrate is used?', 'Are alternative substrate suppliers qualified?', 'What is the substrate allocation policy under shortage?'],
    signalsToWatch: ['ABF substrate pricing', 'Package substrate capex', 'AI server lead-time changes'],
    evidence: [SOURCE_OECD_2025, SOURCE_CSET],
    lastReviewed: MAPPER_DATA_REVIEWED,
    confidence: 'Medium',
    affects: ['ai-accelerators', 'networking'],
  },
  {
    id: 'hbm-korea',
    name: 'HBM Supply Cluster',
    coordinates: [127.7669, 35.9078],
    type: 'Packaging',
    risk: 'High',
    details: 'High Bandwidth Memory supply is concentrated among a small number of memory vendors and tightly coupled to AI accelerator packaging.',
    impact: 'AI systems become memory-bound or unavailable even when logic dies are manufactured.',
    marketShare: 'Concentrated HBM supply base',
    country: 'South Korea',
    dependencies: ['sk-hynix-icheon', 'samsung-pyeongtaek', 'micron-hiroshima'],
    riskProfile: { exposure: 10, substitutability: 7, leadTime: 8, geopolitical: 6 },
    leadTime: 'HBM generation changes require design qualification and package integration.',
    substitutability: 'Low for specific accelerator SKUs; medium across broader compute strategy.',
    mitigationOptions: ['Avoid planning solely around one accelerator SKU', 'Confirm HBM generation and allocation', 'Create workload fallbacks for lower-bandwidth hardware'],
    supplierQuestions: ['Which HBM generation is used?', 'Who owns memory allocation risk?', 'Can the workload run on alternative accelerators?'],
    signalsToWatch: ['HBM3E/HBM4 supply agreements', 'Memory vendor capex', 'AI accelerator shipment revisions'],
    evidence: [SOURCE_OECD_2025],
    lastReviewed: MAPPER_DATA_REVIEWED,
    confidence: 'Medium',
    affects: ['ai-accelerators'],
  },

  // === IP AND DESIGN SOFTWARE ===
  {
    id: 'eda-us',
    name: 'EDA Software Stack',
    coordinates: [-121.8949, 37.3394],
    type: 'IP',
    risk: 'High',
    details: 'Chip design depends on specialised electronic design automation tools and IP ecosystems concentrated in a small supplier base.',
    impact: 'Design schedules slip, export-controlled customers lose access, and silicon respins become harder.',
    marketShare: 'Concentrated US-led EDA ecosystem',
    country: 'USA',
    riskProfile: { exposure: 7, substitutability: 8, leadTime: 8, geopolitical: 8 },
    leadTime: 'EDA migration is a deep engineering change, not a procurement swap.',
    substitutability: 'Low for complex chips already built around specific toolchains.',
    mitigationOptions: ['Inventory design-tool dependency in strategic suppliers', 'Track export-control exposure', 'Ask ASIC vendors about toolchain continuity'],
    supplierQuestions: ['Which EDA tools and IP blocks are used?', 'Could export controls affect access?', 'What is the validated fallback flow?'],
    signalsToWatch: ['US export-control updates', 'EDA vendor licensing changes', 'China substitution policy'],
    evidence: [SOURCE_CSET, SOURCE_OECD_2025],
    lastReviewed: MAPPER_DATA_REVIEWED,
    confidence: 'High',
    affects: ['ai-accelerators', 'automotive-mcus', 'industrial-control', 'networking', 'consumer-devices'],
  },
  {
    id: 'gallium-germanium-china',
    name: 'Gallium/Germanium Processing',
    coordinates: [116.4074, 39.9042],
    type: 'Material',
    risk: 'High',
    details: 'Export-controlled critical materials used across compound semiconductors, optoelectronics, and adjacent electronics supply chains.',
    impact: 'Pressure on power electronics, RF, optical components, and strategic materials pricing.',
    marketShare: 'China-dominant processing leverage',
    country: 'China',
    riskProfile: { exposure: 7, substitutability: 7, leadTime: 7, geopolitical: 9 },
    leadTime: 'Alternative refining and qualification can take multiple quarters or longer.',
    substitutability: 'Medium to low depending on component class.',
    mitigationOptions: ['Identify compound semiconductor exposure', 'Track supplier country-of-origin declarations', 'Pre-qualify non-China material channels where possible'],
    supplierQuestions: ['Do components use gallium or germanium inputs?', 'What country-of-origin controls apply?', 'Are alternate material suppliers qualified?'],
    signalsToWatch: ['China export licensing changes', 'Critical minerals price spikes', 'EU/US strategic stockpile announcements'],
    evidence: [SOURCE_OECD_2025],
    lastReviewed: MAPPER_DATA_REVIEWED,
    confidence: 'Medium',
    affects: ['automotive-mcus', 'industrial-control', 'networking'],
  },
]

// --- Supply Chain Connections ---

export const SUPPLY_CHAIN_CONNECTIONS: SupplyChainConnection[] = [
  // Materials to Fabs
  { from: 'neon-ukraine', to: 'tsmc-hsinchu', type: 'material', label: 'Neon gas' },
  { from: 'neon-ukraine', to: 'tsmc-tainan', type: 'material', label: 'Neon gas' },
  { from: 'neon-ukraine', to: 'samsung-pyeongtaek', type: 'material', label: 'Neon gas' },
  { from: 'neon-ukraine', to: 'sk-hynix-icheon', type: 'material', label: 'Neon gas' },
  { from: 'sumco-japan', to: 'tsmc-hsinchu', type: 'material', label: 'Silicon wafers' },
  { from: 'sumco-japan', to: 'micron-hiroshima', type: 'material', label: 'Silicon wafers' },
  { from: 'photoresist-japan', to: 'tsmc-hsinchu', type: 'material', label: 'EUV photoresist' },
  { from: 'photoresist-japan', to: 'samsung-pyeongtaek', type: 'material', label: 'EUV photoresist' },
  { from: 'siltronic-germany', to: 'globalfoundries-dresden', type: 'material', label: 'Silicon wafers' },
  { from: 'siltronic-germany', to: 'intel-ireland', type: 'material', label: 'Silicon wafers' },
  { from: 'palladium-russia', to: 'samsung-pyeongtaek', type: 'material', label: 'Palladium' },

  // Equipment to Fabs
  { from: 'asml-veldhoven', to: 'tsmc-hsinchu', type: 'equipment', label: 'EUV systems' },
  { from: 'asml-veldhoven', to: 'tsmc-tainan', type: 'equipment', label: 'EUV systems' },
  { from: 'asml-veldhoven', to: 'samsung-pyeongtaek', type: 'equipment', label: 'EUV systems' },
  { from: 'asml-veldhoven', to: 'intel-ireland', type: 'equipment', label: 'EUV systems' },
  { from: 'asml-veldhoven', to: 'intel-oregon', type: 'equipment', label: 'EUV systems' },
  { from: 'asml-veldhoven', to: 'sk-hynix-icheon', type: 'equipment', label: 'EUV systems' },
  { from: 'amat-santaclara', to: 'tsmc-hsinchu', type: 'equipment', label: 'Deposition/Etch' },
  { from: 'amat-santaclara', to: 'intel-ireland', type: 'equipment', label: 'Deposition/Etch' },
  { from: 'amat-santaclara', to: 'globalfoundries-dresden', type: 'equipment', label: 'Deposition/Etch' },
  { from: 'lam-fremont', to: 'samsung-pyeongtaek', type: 'equipment', label: 'Memory etch' },
  { from: 'lam-fremont', to: 'sk-hynix-icheon', type: 'equipment', label: 'Memory etch' },
  { from: 'lam-fremont', to: 'micron-hiroshima', type: 'equipment', label: 'Memory etch' },
  { from: 'tokyo-electron', to: 'tsmc-hsinchu', type: 'equipment', label: 'Coater/Developer' },
  { from: 'tokyo-electron', to: 'micron-hiroshima', type: 'equipment', label: 'Coater/Developer' },

  // ASML dependencies
  { from: 'zeiss-oberkochen', to: 'asml-veldhoven', type: 'equipment', label: 'EUV optics' },
  { from: 'trumpf-germany', to: 'asml-veldhoven', type: 'equipment', label: 'EUV lasers' },

  // Foundry and package capacity to design houses
  { from: 'tsmc-hsinchu', to: 'nvidia-santaclara', type: 'product', label: 'GPU foundry capacity' },
  { from: 'tsmc-cowos', to: 'nvidia-santaclara', type: 'packaging', label: 'AI accelerator packaging' },
  { from: 'tsmc-hsinchu', to: 'amd-santaclara', type: 'product', label: 'CPU/GPU foundry capacity' },
  { from: 'tsmc-hsinchu', to: 'qualcomm-sandiego', type: 'product', label: 'Mobile SoC foundry capacity' },
  { from: 'samsung-pyeongtaek', to: 'qualcomm-sandiego', type: 'product', label: 'Mobile SoC foundry capacity' },
  { from: 'tsmc-hsinchu', to: 'broadcom-sanjose', type: 'product', label: 'Networking chip foundry capacity' },

  // HBM supply chain
  { from: 'sk-hynix-icheon', to: 'nvidia-santaclara', type: 'product', label: 'HBM memory' },
  { from: 'sk-hynix-icheon', to: 'hbm-korea', type: 'product', label: 'HBM dies' },
  { from: 'samsung-pyeongtaek', to: 'hbm-korea', type: 'product', label: 'HBM dies' },
  { from: 'micron-hiroshima', to: 'hbm-korea', type: 'product', label: 'HBM dies' },
  { from: 'hbm-korea', to: 'tsmc-cowos', type: 'packaging', label: 'HBM stacks' },
  { from: 'tsmc-hsinchu', to: 'tsmc-cowos', type: 'product', label: 'Logic dies' },
  { from: 'abf-substrates-japan', to: 'tsmc-cowos', type: 'material', label: 'Package substrates' },
  { from: 'eda-us', to: 'nvidia-santaclara', type: 'ip', label: 'Design toolchain' },
  { from: 'eda-us', to: 'amd-santaclara', type: 'ip', label: 'Design toolchain' },
  { from: 'eda-us', to: 'qualcomm-sandiego', type: 'ip', label: 'Design toolchain' },
  { from: 'eda-us', to: 'broadcom-sanjose', type: 'ip', label: 'Design toolchain' },
]

// --- Utility Functions ---

export function getNodeById(id: string): SupplyChainNode | undefined {
  return SUPPLY_CHAIN_NODES.find(node => node.id === id)
}

export function getConnectionsForNode(nodeId: string): SupplyChainConnection[] {
  return SUPPLY_CHAIN_CONNECTIONS.filter(
    conn => conn.from === nodeId || conn.to === nodeId
  )
}

export function getConnectedNodeIds(nodeId: string): string[] {
  const connections = getConnectionsForNode(nodeId)
  const ids = new Set<string>()
  connections.forEach(conn => {
    if (conn.from === nodeId) ids.add(conn.to)
    if (conn.to === nodeId) ids.add(conn.from)
  })
  return Array.from(ids)
}

export function getUpstreamNodes(nodeId: string): SupplyChainNode[] {
  const connections = SUPPLY_CHAIN_CONNECTIONS.filter(conn => conn.to === nodeId)
  return connections
    .map(conn => getNodeById(conn.from))
    .filter((node): node is SupplyChainNode => node !== undefined)
}

export function getDownstreamNodes(nodeId: string): SupplyChainNode[] {
  const connections = SUPPLY_CHAIN_CONNECTIONS.filter(conn => conn.from === nodeId)
  return connections
    .map(conn => getNodeById(conn.to))
    .filter((node): node is SupplyChainNode => node !== undefined)
}

export function getNodeRiskProfile(node: SupplyChainNode): NodeRiskProfile {
  return node.riskProfile ?? RISK_DEFAULTS[node.risk]
}

// --- Scoring --------------------------------------------------------------
//
// Every number below is Silicon & Stone's editorial judgement of relative
// exposure, not measured data. The page says so next to the scores, and the
// "How the scores work" note on the page restates this model in plain words:
// if you change a weight here, change that note (it reads these constants).
//
// The score is a weighted average of three parts, each on 0 to 10, so it can
// never exceed 10 and nothing is clamped (clamping is what made 12 to 18 nodes
// tie at 10/10 and left the ranking to data-file order):
//
//   structural   average of the node's four 0-10 sub-scores
//   scenario     how directly the chosen stress scenario hits the node
//   relevance    how much the node matters to the profile (chip class,
//                industry, supply footprint)
//
// Sourcing posture then takes a share off, scaled by how replaceable the node
// is: a sole-source node gets almost no relief from dual- or multi-sourcing.

export const SCORE_WEIGHTS = {
  structural: 0.3,
  scenario: 0.4,
  relevance: 0.3,
} as const

/** Inside the relevance part: how much each profile input counts. */
export const RELEVANCE_WEIGHTS = {
  chipClass: 0.45,
  industry: 0.35,
  footprint: 0.2,
} as const

/** Largest share sourcing posture can take off a node's score. */
export const SOURCING_MAX_RELIEF: Record<SourcingFlexibility, number> = {
  'single-source': 0,
  'dual-source': 0.2,
  'multi-source': 0.4,
}

/**
 * Scenario pressure for a node the scenario does not name. Lower than any
 * named target, so a scenario's own nodes lead its ranking.
 */
export const SCENARIO_FALLBACK_PRESSURE = {
  countryAndType: 5,
  country: 4,
  type: 3,
  none: 1,
} as const

/** Chip-class relevance: tagged for this chip class, tagged for others only, or not yet tagged. */
export const CHIP_CLASS_RELEVANCE = {
  tagged: 10,
  untagged: 5,
  otherClassesOnly: 2,
} as const

/** Supply-footprint relevance: node in the region the footprint leans on, elsewhere, or a global footprint. */
export const FOOTPRINT_RELEVANCE = {
  match: 10,
  global: 7,
  elsewhere: 4,
} as const

const EUROPE_COUNTRIES = ['Netherlands', 'Germany', 'Ireland', 'UK']
const ASIA_COUNTRIES = ['Taiwan', 'South Korea', 'Japan', 'China']

/**
 * How much each industry leans on each layer of the chain, 0 to 10. Editorial.
 * A listed country adds one point (capped at 10) where an industry leans on it
 * disproportionately.
 */
const INDUSTRY_LAYER_RELEVANCE: Record<IndustrySector, Record<NodeType, number>> = {
  'industrial-manufacturing': { Fab: 7, Material: 8, Equipment: 6, Design: 4, Packaging: 5, IP: 5 },
  automotive: { Fab: 8, Material: 8, Equipment: 5, Design: 5, Packaging: 7, IP: 5 },
  'ai-infrastructure': { Fab: 9, Material: 5, Equipment: 5, Design: 8, Packaging: 10, IP: 6 },
  'cloud-data-center': { Fab: 9, Material: 5, Equipment: 5, Design: 8, Packaging: 9, IP: 5 },
  'consumer-electronics': { Fab: 8, Material: 6, Equipment: 5, Design: 7, Packaging: 7, IP: 5 },
  'defence-aerospace': { Fab: 6, Material: 9, Equipment: 7, Design: 6, Packaging: 5, IP: 8 },
  'medical-devices': { Fab: 7, Material: 7, Equipment: 6, Design: 5, Packaging: 5, IP: 5 },
  'telecom-networking': { Fab: 8, Material: 5, Equipment: 5, Design: 8, Packaging: 6, IP: 7 },
  'energy-utilities': { Fab: 6, Material: 8, Equipment: 7, Design: 4, Packaging: 4, IP: 4 },
}

const INDUSTRY_COUNTRY_EMPHASIS: Partial<Record<IndustrySector, string[]>> = {
  automotive: ['Germany', 'Japan'],
  'defence-aerospace': ['USA', 'Netherlands'],
  'ai-infrastructure': ['Taiwan', 'South Korea'],
  'cloud-data-center': ['Taiwan', 'South Korea'],
}

/** The four sub-scores, averaged. Unrounded: rounding happens only for display. */
export function getStructuralScore(node: SupplyChainNode): number {
  const p = getNodeRiskProfile(node)
  return (p.exposure + p.substitutability + p.leadTime + p.geopolitical) / 4
}

/** Kept for callers that want the rounded structural score. */
export function getNodeRiskScore(node: SupplyChainNode): number {
  return Math.round(getStructuralScore(node))
}

export function getScenario(scenarioId: ScenarioId): SupplyChainScenario {
  return SUPPLY_CHAIN_SCENARIOS.find(item => item.id === scenarioId) ?? SUPPLY_CHAIN_SCENARIOS[0]
}

/**
 * How directly the scenario hits this node, 0 to 10. In the baseline there is
 * no shock, so the pressure is the node's own structural score.
 */
export function getScenarioPressure(node: SupplyChainNode, scenarioId: ScenarioId): number {
  const scenario = getScenario(scenarioId)
  if (scenario.id === 'baseline') return getStructuralScore(node)
  const named = scenario.nodePressure[node.id]
  if (named !== undefined) return named
  const country = scenario.affectedCountries.includes(node.country)
  const type = scenario.affectedTypes.includes(node.type)
  if (country && type) return SCENARIO_FALLBACK_PRESSURE.countryAndType
  if (country) return SCENARIO_FALLBACK_PRESSURE.country
  if (type) return SCENARIO_FALLBACK_PRESSURE.type
  return SCENARIO_FALLBACK_PRESSURE.none
}

export function getChipClassRelevance(node: SupplyChainNode, chip: ChipExposure): number {
  if (!node.affects?.length) return CHIP_CLASS_RELEVANCE.untagged
  return node.affects.includes(chip) ? CHIP_CLASS_RELEVANCE.tagged : CHIP_CLASS_RELEVANCE.otherClassesOnly
}

export function getIndustryRelevance(node: SupplyChainNode, industry: IndustrySector): number {
  const base = INDUSTRY_LAYER_RELEVANCE[industry][node.type]
  const emphasis = INDUSTRY_COUNTRY_EMPHASIS[industry]?.includes(node.country) ? 1 : 0
  return Math.min(10, base + emphasis)
}

export function getFootprintRelevance(node: SupplyChainNode, geography: string): number {
  if (geography === 'europe') return EUROPE_COUNTRIES.includes(node.country) ? FOOTPRINT_RELEVANCE.match : FOOTPRINT_RELEVANCE.elsewhere
  if (geography === 'asia') return ASIA_COUNTRIES.includes(node.country) ? FOOTPRINT_RELEVANCE.match : FOOTPRINT_RELEVANCE.elsewhere
  return FOOTPRINT_RELEVANCE.global
}

export function getProfileRelevance(node: SupplyChainNode, profile: ExposureProfile): number {
  return (
    RELEVANCE_WEIGHTS.chipClass * getChipClassRelevance(node, profile.chipExposure) +
    RELEVANCE_WEIGHTS.industry * getIndustryRelevance(node, profile.industry) +
    RELEVANCE_WEIGHTS.footprint * getFootprintRelevance(node, profile.geography)
  )
}

/** Share of the score sourcing posture removes for this node (0 for single-source). */
export function getSourcingRelief(node: SupplyChainNode, sourcing: SourcingFlexibility): number {
  const replaceability = (11 - getNodeRiskProfile(node).substitutability) / 10 // 0.1 for a sole source, 1 for the easiest swap
  return SOURCING_MAX_RELIEF[sourcing] * Math.min(1, Math.max(0, replaceability))
}

export interface ExposureBreakdown {
  structural: number
  scenarioPressure: number
  relevance: number
  sourcingRelief: number
  /** 0 to 10, unrounded. Use `formatScore` to display. */
  score: number
}

export function getExposureBreakdown(
  node: SupplyChainNode,
  profile: ExposureProfile,
  scenarioId: ScenarioId
): ExposureBreakdown {
  const structural = getStructuralScore(node)
  const scenarioPressure = getScenarioPressure(node, scenarioId)
  const relevance = getProfileRelevance(node, profile)
  const sourcingRelief = getSourcingRelief(node, profile.sourcingFlexibility)
  const blended =
    SCORE_WEIGHTS.structural * structural +
    SCORE_WEIGHTS.scenario * scenarioPressure +
    SCORE_WEIGHTS.relevance * relevance
  return { structural, scenarioPressure, relevance, sourcingRelief, score: blended * (1 - sourcingRelief) }
}

export function scoreNodeForExposure(
  node: SupplyChainNode,
  profile: ExposureProfile,
  scenarioId: ScenarioId
): number {
  return getExposureBreakdown(node, profile, scenarioId).score
}

/** One decimal place: enough to separate nodes, no more precision than the model has. */
export function formatScore(score: number): string {
  return score.toFixed(1)
}

export type RankedNode = SupplyChainNode & { exposureScore: number; breakdown: ExposureBreakdown }

/**
 * Every node ranked by the model. Ties are broken by scenario pressure, then
 * structural score, then name, so the order never depends on where a node
 * sits in the data file.
 */
export function rankNodesForExposure(
  profile: ExposureProfile,
  scenarioId: ScenarioId,
  nodes: SupplyChainNode[] = SUPPLY_CHAIN_NODES
): RankedNode[] {
  return nodes
    .map(node => {
      const breakdown = getExposureBreakdown(node, profile, scenarioId)
      return { ...node, exposureScore: breakdown.score, breakdown }
    })
    .sort((a, b) =>
      b.exposureScore - a.exposureScore ||
      b.breakdown.scenarioPressure - a.breakdown.scenarioPressure ||
      b.breakdown.structural - a.breakdown.structural ||
      a.name.localeCompare(b.name)
    )
}

export function getTopExposureNodes(
  profile: ExposureProfile,
  scenarioId: ScenarioId,
  limit = 5,
  nodes: SupplyChainNode[] = SUPPLY_CHAIN_NODES
): RankedNode[] {
  return rankNodesForExposure(profile, scenarioId, nodes).slice(0, limit)
}

export interface AttributedItem {
  text: string
  nodeId: string
  nodeName: string
}

export interface RunGuidance {
  supplierQuestions: AttributedItem[]
  mitigationMoves: AttributedItem[]
  signalsToWatch: AttributedItem[]
}

/**
 * Questions, mitigation moves and signals for a run, drawn from the nodes that
 * rank top in that run and taken in turn (first item of each node, then the
 * second, ...), so one node cannot fill the list. Nodes without detailed text
 * are skipped. Each item says which node it came from.
 */
export function getRunGuidance(topNodes: SupplyChainNode[], perList = 3): RunGuidance {
  const roundRobin = (pick: (node: SupplyChainNode) => string[] | undefined): AttributedItem[] => {
    const lists = topNodes
      .map(node => ({ node, items: pick(node) ?? [] }))
      .filter(entry => entry.items.length > 0)
    const out: AttributedItem[] = []
    const seen = new Set<string>()
    for (let round = 0; out.length < perList && lists.some(entry => entry.items.length > round); round++) {
      for (const { node, items } of lists) {
        const text = items[round]
        if (text === undefined || seen.has(text)) continue
        seen.add(text)
        out.push({ text, nodeId: node.id, nodeName: node.name })
        if (out.length >= perList) break
      }
    }
    return out
  }
  return {
    supplierQuestions: roundRobin(node => node.supplierQuestions),
    mitigationMoves: roundRobin(node => node.mitigationOptions),
    signalsToWatch: roundRobin(node => node.signalsToWatch),
  }
}

/** The one-line caveat shown next to every set of scores, in the snapshot and in the export. */
export const EDITORIAL_SCORE_NOTE =
  'The 0 to 10 scores are Silicon & Stone’s editorial judgement of relative exposure, not measured data.'

export const SUPPLY_CHAIN_SCENARIOS: SupplyChainScenario[] = [
  {
    id: 'baseline',
    name: 'Baseline',
    summary: 'Normal volatility. Scores reflect structural concentration and substitution difficulty.',
    affectedCountries: [],
    affectedTypes: [],
    nodePressure: {},
    responseMoves: ['Map single-source parts', 'Confirm qualified alternates', 'Review allocation rights'],
  },
  {
    id: 'taiwan-disruption',
    name: 'Taiwan Disruption',
    summary: 'A Taiwan Strait shock affects advanced logic, packaging, shipping, insurance, and customer allocation.',
    affectedCountries: ['Taiwan'],
    affectedTypes: ['Fab', 'Packaging'],
    nodePressure: {
      'tsmc-hsinchu': 10,
      'tsmc-tainan': 10,
      'tsmc-cowos': 10,
      'nvidia-santaclara': 7,
      'amd-santaclara': 6,
      'qualcomm-sandiego': 5,
    },
    responseMoves: ['Rank products by Taiwan dependency', 'Separate front-end wafer and packaging exposure', 'Brief leadership on allocation and redesign options'],
  },
  {
    id: 'euv-constraint',
    name: 'EUV Constraint',
    summary: 'Lithography tool or subsystem constraints slow advanced-node capacity expansion and node migration.',
    affectedCountries: ['Netherlands', 'Germany'],
    affectedTypes: ['Equipment'],
    nodePressure: {
      'asml-veldhoven': 10,
      'zeiss-oberkochen': 10,
      'trumpf-germany': 10,
      'tsmc-hsinchu': 6,
      'tsmc-tainan': 6,
      'samsung-pyeongtaek': 5,
      'sk-hynix-icheon': 5,
    },
    responseMoves: ['Test 12-24 month node migration delays', 'Identify mature-node fallbacks', 'Track tool delivery exposure in supplier forecasts'],
  },
  {
    id: 'hbm-shortage',
    name: 'HBM Shortage',
    summary: 'AI hardware availability is limited by memory stacks and advanced package integration.',
    affectedCountries: ['South Korea', 'Taiwan', 'Japan'],
    affectedTypes: ['Packaging', 'Fab'],
    nodePressure: {
      'hbm-korea': 10,
      'tsmc-cowos': 10,
      'sk-hynix-icheon': 9,
      'abf-substrates-japan': 9,
      'samsung-pyeongtaek': 8,
      'micron-hiroshima': 8,
      'nvidia-santaclara': 7,
    },
    responseMoves: ['Classify workloads by HBM dependency', 'Ask accelerator vendors for allocation evidence', 'Create lower-bandwidth compute fallbacks'],
  },
  {
    id: 'export-controls',
    name: 'Export-Control Escalation',
    summary: 'Policy restrictions affect access to advanced tools, EDA, critical materials, or China-linked supply routes.',
    affectedCountries: ['China', 'USA', 'Netherlands'],
    affectedTypes: ['Equipment', 'IP', 'Material'],
    nodePressure: {
      'gallium-germanium-china': 10,
      'eda-us': 10,
      'rare-earths-china': 9,
      'asml-veldhoven': 8,
      'photoresist-japan': 6,
    },
    responseMoves: ['Screen supplier exposure to controlled countries', 'Confirm licence dependencies', 'Build an export-control watchlist for critical components'],
  },
]

// --- Filter Options ---

export const NODE_TYPE_OPTIONS: { value: NodeType; label: string; color: string }[] = [
  { value: 'Fab', label: 'Fabrication', color: '#8b5cf6' },       // purple
  { value: 'Material', label: 'Materials', color: '#f59e0b' },    // amber
  { value: 'Equipment', label: 'Equipment', color: '#14b8a6' },   // teal
  { value: 'Design', label: 'Design', color: '#6b7280' },         // gray
  { value: 'Packaging', label: 'Packaging', color: '#38bdf8' },   // sky
  { value: 'IP', label: 'IP/EDA', color: '#f43f5e' },             // rose
]

export const RISK_LEVEL_OPTIONS: { value: RiskLevel; label: string; color: string }[] = [
  { value: 'High', label: 'High Risk', color: '#ef4444' },
  { value: 'Medium', label: 'Medium Risk', color: '#f59e0b' },
  { value: 'Low', label: 'Low Risk', color: '#14b8a6' },
]

export const CONNECTION_COLORS: Record<ConnectionType, string> = {
  material: '#f59e0b',   // amber
  equipment: '#14b8a6',  // teal
  design: '#6b7280',     // gray
  product: '#8b5cf6',    // purple
  packaging: '#38bdf8',  // sky
  ip: '#f43f5e',         // rose
}

// Node colors by type
export const NODE_COLORS: Record<NodeType, string> = {
  Fab: '#8b5cf6',        // purple
  Material: '#f59e0b',   // amber
  Equipment: '#14b8a6',  // teal
  Design: '#6b7280',     // gray
  Packaging: '#38bdf8',  // sky
  IP: '#f43f5e',         // rose
}

// Risk indicator colors
export const RISK_COLORS: Record<RiskLevel, string> = {
  High: '#ef4444',
  Medium: '#f59e0b',
  Low: '#14b8a6',
}
