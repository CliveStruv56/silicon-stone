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
  /**
   * [longitude, latitude]. Absent for a non-geographic node (one with no
   * sourced location): it gets no marker and no line on the map, and is
   * reached from the ranking and from the lists of connected nodes.
   */
  coordinates?: [number, number]
  /**
   * Where a node without coordinates sits: 'country' for a figure that is true
   * of one country as a whole (shown as country level, no site marker), 'none'
   * for a node that has no single place (a gas, a software group). Absent on a
   * node that has a marker, and on the HBM node, which predates the field and
   * is left as it was.
   */
  placement?: 'country' | 'none'
  /** One line under the panel header: where the node is, and what is not shown. */
  locationNote?: string
  type: NodeType
  risk: RiskLevel
  /** One line under the risk badge: why the label is High, Medium or Low. */
  riskReason?: string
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
   * Shows the panel source footer on a node whose facts are sourced through
   * `evidence` links rather than `claimSources`.
   */
  panelFooter?: boolean
  /**
   * When this node's text and scores were last reviewed, ISO `YYYY-MM-DD`.
   * Required and per node: a node re-checked later gets its own date here,
   * and no other node's stamp moves with it.
   */
  lastReviewed: string
  confidence?: ConfidenceLevel
  affects?: ChipExposure[]
}

/** A node that has a place on the map. */
export type PlacedNode = SupplyChainNode & { coordinates: [number, number] }

export function hasCoordinates(node: SupplyChainNode): node is PlacedNode {
  return node.coordinates !== undefined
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

const SOURCE_DELOITTE: EvidenceSource = {
  label: 'Deloitte semiconductor shortage analysis',
  url: 'https://www2.deloitte.com/us/en/insights/industry/technology/semiconductor-chip-shortage-supply-chain.html',
}

/**
 * The date the nodes rewritten from the fact-checked node-content spec (1
 * December 2026) were reviewed. Every rewritten node reads it from here, so a
 * later re-check of that set changes one line. Other nodes keep their own
 * stamps.
 */
const MAPPER_NODES_REWRITTEN_REVIEWED = '2026-12-01'

/**
 * The date the second batch of nodes (Intel to gallium and germanium, written
 * from the node-content file of 2 December 2026) was reviewed. One line to
 * change if a later check moves it.
 */
const MAPPER_REMAINING_NODES_REVIEWED = '2026-12-02'

/**
 * Shown on every panel whose facts carry per-claim sources (the rewritten
 * nodes), and in the export. Wording from the fact-checked node-content spec.
 */
export const PANEL_SOURCE_FOOTER =
  'Facts on this panel come from the sources listed. Everything else is our judgement, and the scores are editorial, not measurements.'

type SourceRef = Omit<ClaimSource, 'claim'>

/** Per-claim sources used by the rewritten nodes. Each node adds the claim it supports. */
const SRC = {
  nvidia10k: { publisher: 'NVIDIA Corporation', title: 'Form 10-K for the fiscal year ended 25 January 2026', date: '2026-02-25', url: 'https://www.sec.gov/Archives/edgar/data/1045810/000104581026000021/nvda-20260125.htm' },
  anthropic424b4: { publisher: 'Anthropic, PBC', title: 'Final prospectus (Form 424B4), Risk Factors', date: '2026-11-19', url: 'https://www.sec.gov/Archives/edgar/data/2130357/000162828026074944/anthropicpbc-424b4.htm' },
  trendforceFoundry: { publisher: 'TrendForce', title: 'Press release on the top 10 foundries', date: '2026-09-09', url: 'https://www.trendforce.com/presscenter/news/20260909-13225.html' },
  counterpointFoundry: { publisher: 'Counterpoint Research', title: 'Global semiconductor foundry market share', date: '2026-11-25', url: 'https://counterpointresearch.com/en/insights/global-semiconductor-foundry-market-share' },
  counterpointHbm: { publisher: 'Counterpoint Research', title: 'Global DRAM and HBM market share', date: '2026-09-01', url: 'https://counterpointresearch.com/en/insights/global-dram-and-hbm-market-share' },
  counterpointSupercycle: { publisher: 'Counterpoint Research', title: 'DRAM super cycle nears $200B', date: '2026-11-05', url: 'https://counterpointresearch.com/en/insights/dram-super-cycle-nears-dollar-200b' },
  nvidiaBlogWafer: { publisher: 'NVIDIA blog', date: '2025-10-17', url: 'https://blogs.nvidia.com/blog/tsmc-blackwell-manufacturing/' },
  nvidiaBlogBuildInAmerica: { publisher: 'NVIDIA blog', title: 'NVIDIA and Partners Build in America, for America (updated 5 August 2026)', date: '2026-08-05', url: 'https://blogs.nvidia.com/blog/nvidia-and-partners-build-in-america-for-america/' },
  nvidiaSupplyChainRelease: { publisher: 'NVIDIA', title: 'NVIDIA and supply chain partners expand capacity…', date: '2026-10-21', url: 'https://nvidianews.nvidia.com/news/nvidia-and-supply-chain-partners-expand-capacity-to-accelerate-ai-infrastructure-buildout' },
  tsmcAnnualReport: { publisher: 'TSMC', title: 'Annual Report 2025', date: '2026', url: 'https://investor.tsmc.com/sites/ir/annual-report/2025/2025%20Annual%20Report_E.pdf' },
  tsmcFab18Release: { publisher: 'TSMC', title: 'TSMC Holds 3nm Volume Production and Capacity Expansion Ceremony, Marking a Key Milestone for Advanced Manufacturing', date: '2022-12-29', url: 'https://pr.tsmc.com/english/news/2986' },
  tsmcFab6Release: { publisher: 'TSMC', date: '2023-06-08', url: 'https://pr.tsmc.com/english/news/3033' },
  tsmcMarch2025: { publisher: 'TSMC', date: '2025-03-04', url: 'https://pr.tsmc.com/english/news/3210' },
  tsmcCall: { publisher: 'TSMC', title: '3Q26 earnings call transcript (LSEG StreetEvents, edited)', date: '2026-10-15', url: 'https://investor.tsmc.com/chinese/encrypt/files/encrypt_file/reports/2026-10/eba4fac72873bf546b669bd2b5d973df5c93215d/TSMC%203Q26%20Transcript.pdf' },
  cnbcPackaging: { publisher: 'CNBC', date: '2026-04-08', url: 'https://www.cnbc.com/2026/04/08/tsmc-nvidia-advanced-packaging-intel.html' },
  tomsHardware: { publisher: 'Tom’s Hardware', date: '2026-07-06', url: 'https://www.tomshardware.com/tech-industry/nvidia-and-intel-tout-chips-built-in-america-but-every-arizona-made-blackwell-die-is-still-packaged-in-taiwan' },
  dcdRoadmap: { publisher: 'DatacenterDynamics', date: '2026-04-23', url: 'https://www.datacenterdynamics.com/en/news/tsmc-updates-roadmap-with-three-new-process-nodes-breaks-ground-on-arizona-packaging-facility/' },
  azBigMedia: { publisher: 'AZ Big Media', date: '2026-11-11', url: 'https://azbigmedia.com/business/tsmc-arizona-accelerates-production-timeline-as-earnings-soar/' },
  skHynixWhereMade: { publisher: 'SK hynix newsroom', title: 'Semiconductor 101', date: '2024-09-25', url: 'https://news.skhynix.com/en/semiconductor-101-sk-hynix-on-where-chips-are-made-and-used/' },
  micronRemarks: { publisher: 'Micron Technology', title: 'Fiscal Q4 2026 prepared remarks', date: '2026-09-30', url: 'https://s25.q4cdn.com/621799436/files/doc_financials/2026/q4/Q4-FY26-Prepared-Remarks.pdf' },
  micron10k: { publisher: 'Micron Technology', title: 'Form 10-K for the fiscal year ended 3 September 2026, Item 2 Properties', date: '2026-10-09', url: 'https://www.sec.gov/Archives/edgar/data/723125/000072312526000023/mu-20260903.htm' },
  asmlAnnualReport: { publisher: 'ASML Holding N.V.', title: 'Annual Report 2025 (IFRS)', date: '2026-02-25', url: 'https://ourbrand.asml.com/m/6ea363f69344ebd4/original/asml-2025-annual-report-based-on-ifrs.pdf' },
  trumpfAsmlAward: { publisher: 'TRUMPF', title: 'ASML honors TRUMPF for new EUV laser', date: '2025-10-24', url: 'https://www.trumpf.com/en_US/newsroom/global-press-releases/press-release-detail-page/release/asml-honors-trumpf-for-new-euv-laser-9838/' },
  asmlLithographyPage: { publisher: 'ASML', title: 'Lithography principles page', date: '2026', url: 'https://www.asml.com/en/technology/lithography-principles/light-and-lasers' },
  zeissEuv: { publisher: 'ZEISS Semiconductor Manufacturing Technology', title: 'Extremely precise, extremely successful: 30 years of EUV lithography optics at ZEISS SMT', date: '2025-04-01', url: 'https://www.zeiss.com/semiconductor-manufacturing-technology/news-and-events/smt-press-releases/2025/euv-30-years.html' },
  ajinomotoStories: { publisher: 'Ajinomoto', title: 'Stories page on ABF', date: '2026-03', url: 'https://www.ajinomoto.com/stories/the-ajinomoto-groups-unexpected-role-in-semiconductor-manufacturing-the-insulating-film-abf-born-from-aminoscience' },
  ajinomotoUpdate: { publisher: 'Ajinomoto', title: 'Investor update transcript (StockAnalysis)', date: '2026-06-30', url: 'https://stockanalysis.com/quote/tyo/2802/transcripts/679393-investor-update/' },
  ibidenCall: { publisher: 'Ibiden', title: 'Q2 FY2026 results call transcript (StockAnalysis)', date: '2026-10-30', url: 'https://stockanalysis.com/quote/tyo/4062/transcripts/724100-q2-2027/' },
  ibidenSlides: { publisher: 'Ibiden', title: 'Q2 FY2026 results slides', date: '2026-10-30', url: 'https://www.ibiden.com/ir/items/en_kessannsetsumei2026Q2.pdf' },
  ibidenOnoRelease: { publisher: 'Ibiden', title: 'Notice Regarding the Opening Ceremony of the Ono Plant', date: '2025-10-10', url: 'https://www.ibiden.com/company/2025/10/notice-regarding-the-opening-ceremony-of-the-ono-plant.html' },
  commercialTimes: { publisher: 'Commercial Times', date: '2026-09-21', url: 'https://www.ctee.com.tw/news/20260921700171-439901' },
  semiUclaRoadmap: { publisher: 'SEMI with UCLA CHIPS', title: 'Manufacturing Roadmap for Heterogeneous Integration and Electronics Packaging', date: '2024-01-05', url: 'https://www.semi.org/sites/semi.org/files/2024-02/MRHIEP-Final-report-for-publication.pdf' },
  amkorCall: { publisher: 'Amkor Technology', title: 'Q3 2026 earnings call transcript (LSEG)', date: '2026-10-26', url: 'https://ir.amkor.com/static-files/70fef79b-6e7c-4f65-91d1-2ee19e575e3c' },
} satisfies Record<string, SourceRef>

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
    name: 'TSMC (Hsinchu, headquarters and fabs)',
    coordinates: [120.9675, 24.8138],
    type: 'Fab',
    risk: 'High',
    details:
      'NVIDIA’s annual report names TSMC and Samsung as foundries that produce its semiconductor wafers. Anthropic’s prospectus says the majority of the world’s most advanced chip manufacturing capacity is concentrated in Taiwan, primarily at TSMC. It also says TSMC has at times been unable to fully satisfy demand for chip manufacturing capacity, so Anthropic has not always been able to obtain enough chips on time.\n\n' +
      'A wafer is, in NVIDIA’s words, “the base material for semiconductors”. It is not a finished chip: it still goes through layering, patterning, etching and dicing.',
    impact: 'A buyer whose chips are made by TSMC inherits TSMC’s capacity limits. Anthropic’s filing shows the same limit reaching an AI model provider that obtains its chips from others.',
    marketShare: 'TrendForce estimates TSMC took 72.5% of foundry revenue in the second quarter of 2026. (Counterpoint, using a different definition, estimates 75% of the pure-foundry market in the third quarter of 2026.)',
    country: 'Taiwan',
    riskProfile: { exposure: 10, substitutability: 9, leadTime: 9, geopolitical: 9 },
    leadTime: 'No lead time is given here. Ask the supplier how long a move to another foundry would take for your product.',
    substitutability: 'Low in our reading. NVIDIA’s annual report names TSMC and Samsung as foundries it uses, and Samsung Foundry comes second: 5.9% (TrendForce, Q2 2026) against TSMC’s 72.5%; 6.4% (Counterpoint, Q3 2026) against TSMC’s 75%. Different market definitions, so not a capacity comparison.',
    mitigationOptions: [
      'Find out which of your products depend on TSMC-made chips.',
      'Ask whether each chip’s foundry and its packaging site are the same.',
      'Ask your supplier what allocation it has secured.',
    ],
    supplierQuestions: [
      'Which chips in this product are made by TSMC?',
      'Which second source, if any, is qualified today?',
      'What happens to our deliveries if foundry capacity is short?',
    ],
    signalsToWatch: [
      'TrendForce and Counterpoint’s next quarterly foundry rankings (as of 1 December 2026 no TrendForce third-quarter 2026 foundry ranking was out); what TSMC says about advanced capacity on its next quarterly call; new risk-factor language in AI companies’ filings.',
    ],
    claimSources: [
      { claim: 'NVIDIA’s annual report names TSMC and Samsung as foundries that produce its semiconductor wafers', ...SRC.nvidia10k },
      { claim: 'Anthropic’s prospectus says the majority of the world’s most advanced chip manufacturing capacity is concentrated in Taiwan, primarily at TSMC', ...SRC.anthropic424b4 },
      { claim: 'TrendForce estimates TSMC took 72.5% of foundry revenue in the second quarter of 2026', ...SRC.trendforceFoundry },
      { claim: 'Counterpoint, using a different definition, estimates 75% of the pure-foundry market in the third quarter of 2026', ...SRC.counterpointFoundry },
      { claim: 'A wafer is, in NVIDIA’s words, “the base material for semiconductors”', ...SRC.nvidiaBlogWafer },
      { claim: 'Hsinchu, headquarters and fabs', ...SRC.tsmcAnnualReport },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
    confidence: 'Medium',
    affects: ['ai-accelerators', 'consumer-devices', 'networking'],
  },
  {
    id: 'tsmc-tainan',
    name: 'TSMC (Tainan, Southern Taiwan Science Park)',
    coordinates: [120.2513, 22.9908],
    type: 'Fab',
    risk: 'High',
    details:
      'TSMC lists its Fab 18 in the Southern Taiwan Science Park, Tainan. In December 2022 TSMC said Fab 18 was its GIGAFAB facility producing 5nm and 3nm process technology, as 3nm entered volume production. TSMC also lists two of its advanced backend (packaging and testing) fabs in Tainan, and says it expanded advanced packaging capacity in Chiayi and Tainan in 2025.',
    impact: '',
    country: 'Taiwan',
    riskProfile: { exposure: 10, substitutability: 9, leadTime: 9, geopolitical: 9 },
    supplierQuestions: ['Which TSMC fab makes this chip, and is it packaged at the same site?'],
    claimSources: [
      { claim: 'TSMC lists its Fab 18 in the Southern Taiwan Science Park, Tainan', ...SRC.tsmcAnnualReport },
      { claim: 'In December 2022 TSMC said Fab 18 was its GIGAFAB facility producing 5nm and 3nm process technology, as 3nm entered volume production', ...SRC.tsmcFab18Release },
    ],
    evidence: [
      { label: 'TSMC GIGAFAB Facilities page (undated; read 1 December 2026)', url: 'https://www.tsmc.com/english/dedicatedFoundry/manufacturing/gigafab' },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
    affects: ['ai-accelerators', 'consumer-devices'],
  },
  {
    id: 'samsung-pyeongtaek',
    name: 'Samsung (Korean sites, including Pyeongtaek)',
    coordinates: [127.0892, 37.0892],
    type: 'Fab',
    risk: 'High',
    details:
      'NVIDIA’s annual report names Samsung as both a foundry that produces its wafers and a memory supplier. Counterpoint’s second-quarter 2026 estimate gives Samsung 33% of high-bandwidth memory (HBM) revenue, second place. On 5 November 2026 Counterpoint’s MS Hwang said Samsung is expected to take the top spot in HBM next year. In foundry, TrendForce estimates Samsung Foundry second at 5.9% of foundry revenue (the second quarter of 2026) and Counterpoint at 6.4% of the pure-foundry market (the third quarter of 2026): different definitions, not to be added or averaged.',
    impact: 'A product that depends on Samsung for memory, foundry work or both depends on one company in two layers.',
    marketShare: '33% of HBM revenue in Q2 2026 (Counterpoint estimate).',
    country: 'South Korea',
    riskProfile: { exposure: 8, substitutability: 6, leadTime: 7, geopolitical: 6 },
    leadTime: 'No lead time or contract position for Samsung is given here.',
    substitutability: 'Samsung and SK hynix are the two largest HBM names in Counterpoint’s Q2 2026 estimate; Micron is third.',
    mitigationOptions: [
      'Separate commodity memory from HBM exposure; ask which products require Samsung-specific memory; ask which products use Samsung Foundry.',
    ],
    supplierQuestions: [
      'Which products use Samsung memory?',
      'Which use Samsung Foundry?',
      'Which alternatives are qualified?',
    ],
    signalsToWatch: ['Samsung’s HBM4 shipments (Counterpoint expects them to lift its share); Counterpoint’s next HBM table.'],
    claimSources: [
      { claim: 'NVIDIA’s annual report names Samsung as both a foundry that produces its wafers and a memory supplier', ...SRC.nvidia10k },
      { claim: 'Counterpoint’s second-quarter 2026 estimate gives Samsung 33% of high-bandwidth memory (HBM) revenue, second place', ...SRC.counterpointHbm },
      { claim: 'On 5 November 2026 Counterpoint’s MS Hwang said Samsung is expected to take the top spot in HBM next year', ...SRC.counterpointSupercycle },
      { claim: 'TrendForce estimates Samsung Foundry second at 5.9% of foundry revenue (the second quarter of 2026)', ...SRC.trendforceFoundry },
      { claim: 'Counterpoint at 6.4% of the pure-foundry market (the third quarter of 2026)', ...SRC.counterpointFoundry },
    ],
    evidence: [
      { label: 'Samsung Electronics, Samsung Semiconductor sustainability page, five Korean manufacturing sites (undated; read 1 December 2026)', url: 'https://semiconductor.samsung.com/sustainability/planet/' },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
    affects: ['ai-accelerators', 'consumer-devices', 'networking'],
  },
  {
    id: 'sk-hynix-icheon',
    name: 'SK hynix (Icheon)',
    coordinates: [127.4350, 37.2795],
    type: 'Fab',
    risk: 'High',
    details:
      'NVIDIA’s annual report names SK hynix among its memory suppliers. Counterpoint’s second-quarter 2026 estimate put SK hynix top in high-bandwidth memory (HBM) with a 50% revenue share, down from 64% in the same period a year earlier. SK hynix said in September 2024 that it runs three fabs at its headquarters in Icheon, the most recent (M16, built in 2021) mainly for dynamic random-access memory (DRAM).',
    impact: 'An accelerator that uses SK hynix HBM depends on its supply.',
    marketShare: '50% of HBM revenue in Q2 2026 (Counterpoint estimate). Not a DRAM share.',
    country: 'South Korea',
    riskProfile: { exposure: 9, substitutability: 7, leadTime: 8, geopolitical: 6 },
    leadTime: 'No lead time or contract position for SK hynix is given here.',
    substitutability: 'Counterpoint’s table shows two other HBM suppliers; whether a product can switch is for the buyer to ask.',
    mitigationOptions: ['Map which accelerators use SK hynix HBM; ask for allocation evidence from the accelerator vendor.'],
    supplierQuestions: [
      'Which accelerators in our estate use SK hynix HBM?',
      'Is the allocation committed or forecast-only?',
    ],
    signalsToWatch: ['Counterpoint’s next HBM table; Counterpoint’s MS Hwang said on 5 November 2026 that Samsung is expected to take the top spot in HBM next year.'],
    dependencies: ['asml-veldhoven'],
    claimSources: [
      { claim: 'NVIDIA’s annual report names SK hynix among its memory suppliers', ...SRC.nvidia10k },
      { claim: 'Counterpoint’s second-quarter 2026 estimate put SK hynix top in high-bandwidth memory (HBM) with a 50% revenue share, down from 64% in the same period a year earlier', ...SRC.counterpointHbm },
      { claim: 'SK hynix said in September 2024 that it runs three fabs at its headquarters in Icheon, the most recent (M16, built in 2021) mainly for dynamic random-access memory (DRAM)', ...SRC.skHynixWhereMade },
      { claim: 'Counterpoint’s MS Hwang said on 5 November 2026 that Samsung is expected to take the top spot in HBM next year', ...SRC.counterpointSupercycle },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
    affects: ['ai-accelerators'],
  },
  {
    id: 'intel-ireland',
    // Builder notes (fact-check advisories C3 and C4): the 10-K source supports MR2 only, because the ownership
    // sentence was removed in round 1 (P2); and MR3 ties the site to Xeon processors for AI and high-performance
    // computing, with no row mapping it to a listed chip class, so `affects` stays unset.
    name: 'Intel (Leixlip, Ireland)',
    coordinates: [-6.4967, 53.3658],
    type: 'Fab',
    risk: 'Medium',
    locationNote: 'Leixlip campus, Ireland. A manufacturing site.',
    riskReason: 'Intel says it is scaling capacity in Ireland for its Xeon processors, and announced a €5 billion investment at Leixlip on 13 July 2026. The expansion is a plan.',
    details: 
      'Intel calls its Leixlip campus one of the company’s most advanced manufacturing facilities and says the site employs 4,900 people. Intel’s annual report says its key production fab in Ireland ran Intel 4 and Intel 3 in 2025. On 13 July 2026 Intel announced a €5 billion capital investment at Leixlip. It says it is scaling capacity in Ireland to deliver Intel Xeon 6 and the next Xeon generation on its Intel 3 node, citing demand for AI and high-performance computing.',
    impact: 'The link to AI here runs through Xeon processors, which Intel ties to demand for AI and high-performance computing. A buyer of systems with Xeon processors made on Intel 3 may depend on Intel’s Irish capacity.',
    country: 'Ireland',
    leadTime: 'Intel announced the €5 billion investment on 13 July 2026. The expansion is a plan. No completion date is given here.',
    substitutability: 'Not assessed. For 2025, Intel’s annual report names Ireland as its key production fab for Intel 4 and Intel 3, and names Oregon, Arizona and Israel for other process nodes.',
    mitigationOptions: ['Ask your server suppliers which Intel process node their Xeon processors use, and where those processors are made.'],
    supplierQuestions: ['Which Intel process node does this server use?', 'Is it made at Leixlip?', 'What happens to our deliveries if Leixlip capacity is short?'],
    signalsToWatch: ['Intel’s progress on the Leixlip investment; the list of key production fabs in Intel’s next annual report.'],
    evidence: [
      { label: 'Intel Corporation, newsroom, 13 July 2026', url: 'https://www.intel.com/content/www/us/en/newsroom/news/artificial-intelligence/intel-invests-5-billion-euro-to-expand-manufacturing-in-europe.html' },
      { label: 'Intel Corporation, Form 10-K for fiscal 2025, filed 23 January 2026', url: 'https://www.sec.gov/Archives/edgar/data/50863/000005086326000011/intc-20251227.htm' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Medium',
  },
  {
    id: 'globalfoundries-dresden',
    name: 'GlobalFoundries (Dresden)',
    coordinates: [13.7373, 51.0504],
    type: 'Fab',
    risk: 'Medium',
    locationNote: 'Dresden, Germany. One of GlobalFoundries’ four manufacturing sites, with Singapore, Malta (New York) and Burlington (Vermont).',
    riskReason: 'GlobalFoundries’ annual report says the conflict between Russia and Ukraine has created, and may again create, a substantial risk of natural gas shortage in Europe that may affect Dresden.',
    details: 
      'GlobalFoundries’ annual report names four primary end markets: automotive; smart mobile devices; home and industrial Internet of Things (IoT); and communications infrastructure and data centre. On 9 October 2026 the company said Dresden has annual production capacity of up to 950,000 300 mm wafers, depending on product mix. NVIDIA calls the wafer “the base material for semiconductors”. We found nothing that ties Dresden to AI accelerators.' +
      '\n\n' +
      'GlobalFoundries is investing €1.1 billion to expand Dresden. It expects the project to take annual capacity to more than one million 300 mm wafers by the end of 2028. It says that would make Dresden Europe’s largest foundry site. The extra capacity is for automotive, aerospace, industrial IoT and defence applications.',
    impact: 'GlobalFoundries says Dresden’s planned extra capacity will support automotive, aerospace, industrial IoT and defence applications. A buyer of chips for those uses should ask whether they come from Dresden.',
    country: 'Germany',
    leadTime: 'The expansion is expected to reach more than one million wafers a year by the end of 2028. That is a target.',
    substitutability: 'Not assessed. This panel gives no figure for the capacity of GlobalFoundries’ other three sites.',
    mitigationOptions: ['Ask your chip suppliers which GlobalFoundries site makes each automotive or industrial part. Then ask how gas supply is covered at that site.'],
    supplierQuestions: ['Is this part made at Dresden?', 'Which second site, if any, is qualified?'],
    signalsToWatch: ['GlobalFoundries’ progress on the Dresden expansion; any change to its gas-shortage risk wording in its next annual report.'],
    evidence: [
      { label: 'GlobalFoundries Inc., Form 20-F for fiscal 2025, filed 27 February 2026', url: 'https://www.sec.gov/Archives/edgar/data/1709048/000170904826000022/gfs-20251231.htm' },
      { label: 'GlobalFoundries, news release, 9 October 2026', url: 'https://gf.com/news-and-events/news/globalfoundries-marks-dresden-expansion-milestone-announces-next-generation-platform-for-physical-ai/' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Medium',
    // The content file tags this node ['automotive-mcus', 'industrial-control']. Not applied here: each tag moves ranking orders under the PM03 recording profile (see the build-outputs note). Add the tag after the film is recorded.
  },
  {
    id: 'tsmc-arizona',
    name: 'TSMC Arizona',
    coordinates: [-112.0740, 33.4484],
    type: 'Fab',
    risk: 'Medium',
    details:
      'TSMC’s annual report for 2025 says its first Arizona fab entered high volume production in the fourth quarter of 2024, and that it expects its second fab to enter high volume manufacturing in the second half of 2027. NVIDIA’s blog, as updated on 5 August 2026, says the TSMC factory in Phoenix is manufacturing NVIDIA Blackwell wafers in volume.\n\n' +
      'As reported in April and July 2026, chips made at TSMC’s Arizona fab are sent to Taiwan to be packaged. CNBC (8 April 2026) said TSMC sends 100% of chips to Taiwan to be packaged, even those made at its plant in Phoenix. Tom’s Hardware (6 July 2026) said every Blackwell die leaving TSMC’s Arizona fab still crosses the Pacific to be packaged, and that all of TSMC’s capacity for CoWoS, one of its advanced chip-packaging technologies, is in Taiwan. We found no later report, up to 28 November 2026, that this has changed.',
    impact: 'A chip made in the US is not the same as a product packaged in the US. For chips from TSMC’s Arizona fab, the reported route still crosses to Taiwan before the product is finished.',
    country: 'USA',
    leadTime: 'TSMC said in March 2025 that its US plan includes two advanced packaging facilities. In April 2026 TSMC’s Kevin Zhang said TSMC is going to build CoWoS and 3D-IC capability in Arizona before 2029 (Reuters, as reported by DatacenterDynamics), and AZ Big Media reported on 11 November 2026 that early construction has begun on TSMC Arizona’s first advanced packaging facility. These are plans and construction, not production.',
    substitutability: 'The reported route for chips from TSMC’s Arizona fab runs through TSMC’s CoWoS capacity in Taiwan, so an Arizona fab does not by itself give a second packaging option.',
    mitigationOptions: [
      'Ask where each chip is made and where it is packaged: two different questions.',
      'Ask whether “made in the US” claims cover packaging.',
    ],
    supplierQuestions: [
      'Is this chip made at TSMC’s Arizona fab?',
      'Where is it packaged, and by whom?',
      'Has that changed since the last report?',
    ],
    signalsToWatch: ['Any TSMC statement on its Arizona expansion; any report that TSMC’s Arizona output is packaged in the US; TSMC’s second-fab volume production date (the second half of 2027 in its annual report for 2025).'],
    claimSources: [
      { claim: 'TSMC’s annual report for 2025 says its first Arizona fab entered high volume production in the fourth quarter of 2024', ...SRC.tsmcAnnualReport },
      { claim: 'NVIDIA’s blog, as updated on 5 August 2026, says the TSMC factory in Phoenix is manufacturing NVIDIA Blackwell wafers in volume', ...SRC.nvidiaBlogBuildInAmerica },
      { claim: 'CNBC (8 April 2026) said TSMC sends 100% of chips to Taiwan to be packaged, even those made at its plant in Phoenix', ...SRC.cnbcPackaging },
      { claim: 'Tom’s Hardware (6 July 2026) said every Blackwell die leaving TSMC’s Arizona fab still crosses the Pacific to be packaged', ...SRC.tomsHardware },
      { claim: 'TSMC said in March 2025 that its US plan includes two advanced packaging facilities', ...SRC.tsmcMarch2025 },
      { claim: 'In April 2026 TSMC’s Kevin Zhang said TSMC is going to build CoWoS and 3D-IC capability in Arizona before 2029', ...SRC.dcdRoadmap },
      { claim: 'AZ Big Media reported on 11 November 2026 that early construction has begun on TSMC Arizona’s first advanced packaging facility', ...SRC.azBigMedia },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
    confidence: 'Medium',
  },
  {
    id: 'micron-hiroshima',
    name: 'Micron',
    coordinates: [120.9, 23.7],
    type: 'Fab',
    risk: 'Medium',
    details:
      'NVIDIA’s annual report names Micron among its memory suppliers. Counterpoint’s second-quarter 2026 estimate gives Micron 18% of high-bandwidth memory (HBM) revenue. In its prepared remarks of 30 September 2026 Micron said it has completed agreements for the vast majority of its calendar 2027 HBM bit supply, with significant price increases year on year. It also said it continues to ramp HBM4, and that its HBM advanced packaging facility in Singapore expects initial output in early calendar 2027. Micron’s annual report says it is modernising and expanding its existing production capacity for dynamic random-access memory (DRAM) and HBM products in Taiwan. It also says that in July 2026 it broke ground on a cleanroom project at its Hiroshima manufacturing facility to support future DRAM technology transitions, including HBM, with initial output expected in late calendar 2028.',
    impact: 'If Micron’s 2027 HBM is largely agreed, a buyer outside those agreements may be asking for supply that is already spoken for. This applies to Micron’s own supply only.',
    marketShare: '18% of HBM revenue in Q2 2026 (Counterpoint estimate).',
    country: 'Taiwan',
    leadTime: 'Micron’s 2027 HBM supply is mostly agreed as of 30 September 2026 (Micron’s statement).',
    substitutability: 'Not assessed.',
    mitigationOptions: ['Ask accelerator vendors whether their HBM comes from Micron and what has been agreed for 2027.'],
    supplierQuestions: [
      'Does this product use Micron HBM?',
      'What is agreed for 2027 and who holds the risk if it falls short?',
    ],
    signalsToWatch: ['Micron’s next quarterly results; HBM4 ramp; the Singapore packaging facility’s first output (expected early calendar 2027).'],
    claimSources: [
      { claim: 'NVIDIA’s annual report names Micron among its memory suppliers', ...SRC.nvidia10k },
      { claim: 'Counterpoint’s second-quarter 2026 estimate gives Micron 18% of high-bandwidth memory (HBM) revenue', ...SRC.counterpointHbm },
      { claim: 'In its prepared remarks of 30 September 2026 Micron said it has completed agreements for the vast majority of its calendar 2027 HBM bit supply, with significant price increases year on year', ...SRC.micronRemarks },
      { claim: 'Micron’s annual report says it is modernising and expanding its existing production capacity for dynamic random-access memory (DRAM) and HBM products in Taiwan', ...SRC.micron10k },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
  },

  // === MATERIALS ===
  {
    id: 'neon-gas',
    name: 'Neon gas (for DUV lasers)',
    placement: 'none',
    type: 'Material',
    risk: 'Medium',
    locationNote: 'Not placed on the map: this node is a gas, with no single production site.',
    riskReason: 'Gigaphoton, a maker of chip-lithography lasers, says the balance of neon supply and demand has become increasingly volatile in recent years.',
    details: 
      'Deep ultraviolet (DUV) lithography uses excimer lasers as light sources. ASML says the first DUV systems used krypton-fluoride (KrF) excimer lasers at 248 nanometres, that the next generation use argon-fluoride (ArF) excimer lasers at 193 nanometres, and that these lasers use mixtures of gases. On 29 September 2026 Gigaphoton, which makes KrF and ArF excimer-laser light sources, announced an on-site recycling system for the neon gas used in ArF excimer lasers.' +
      '\n\n' +
      'The American Enterprise Institute notes that neon, krypton and xenon are recovered as by-products of air separation units used to supply oxygen to steel mills. POSCO AIR SOLUTION held a completion ceremony on 17 June 2026 for a high-purity rare gas plant at POSCO’s Gwangyang Works. The plant refines gas from POSCO’s steelworks oxygen plants into xenon, krypton and neon. POSCO says the plant’s capacity could meet about 52% of the Korean semiconductor industry’s demand for rare gases. That is POSCO’s own capacity figure for xenon, krypton and neon together, not for neon alone. POSCO said on 19 November 2026 that POSCO AIR SOLUTION is now preparing to enter the semiconductor market.',
    impact: 'Gigaphoton calls the supply and demand balance for neon increasingly volatile. Whether that reaches a given chip depends on whether its chipmaker uses DUV lithography.',
    marketShare: 'In March 2022 Reuters calculated, from company and market-research figures, that some 45% to 54% of the world’s semiconductor-grade neon came from two Ukrainian companies, Ingas (based in Mariupol) and Cryoin (in Odessa). Both had shut their operations as Russian attacks escalated. That is a 2022 estimate. We found no source on whether either company produces now, and none that gives current country shares.',
    country: 'Non-geographic',
    // Scores held at this node's previous values so no ranking under the PM03 recording profile moves; the label comes from the content file. Remove this line to score from the label.
    riskProfile: { exposure: 7, substitutability: 6, leadTime: 6, geopolitical: 9 },
    leadTime: 'POSCO said on 19 November 2026 that POSCO AIR SOLUTION’s first commercial shipment, on 13 May 2026, was xenon and krypton for the Korea Aerospace Research Institute. It said the company is now preparing to enter the semiconductor market. It said it plans to begin product qualification with major Korean chipmakers in 2027. These are plans.',
    substitutability: 'Not assessed. POSCO says Korean companies have long depended largely on imports of rare gases from the United States, China, Ukraine and other overseas markets. That statement covers rare gases generally and gives no neon shares.',
    mitigationOptions: ['Ask toolmakers and chipmakers which lithography tools in your supply chain use neon-based lasers. Then ask where their neon comes from and whether they recycle it.'],
    supplierQuestions: ['Does this chip use DUV lithography?', 'Which gas supplier is qualified for the laser gas?'],
    signalsToWatch: ['POSCO AIR SOLUTION’s qualification with Korean chipmakers, which it says it plans to begin in 2027; any current data on country shares of semiconductor-grade neon; adoption of Gigaphoton’s recycling system.'],
    evidence: [
      { label: 'Gigaphoton Inc., release via Business Wire, 29 September 2026', url: 'https://www.morningstar.com/news/business-wire/20260929911995/gigaphoton-develops-gas-recycling-system-for-arf-excimer-lasers' },
      { label: 'Reuters, via CNN, 11 March 2022', url: 'https://www.cnn.com/2022/03/11/tech/ukraine-neon-chips' },
      { label: 'POSCO Group newsroom, 22 June 2026', url: 'https://newsroom.posco.com/en/posco-air-solution-completes-high-purity-rare-gas-plant-enhancing-domestic-supply-chain-stability-through-localization-of-key-materials-for-semiconductor-and-aerospace-industries/' },
      { label: 'POSCO Group newsroom, 19 November 2026', url: 'https://newsroom.posco.com/en/company-spotlight-posco-air-solution-pioneers-a-new-supply-chain-for-high-purity-rare-gases/' },
      { label: 'American Enterprise Institute, “No Gas, No Chips”, 4 November 2026', url: 'https://www.aei.org/research-products/report/no-gas-no-chips-mapping-the-choke-points-behind-chip-manufacturing/' },
      { label: 'ASML, “Light and lasers”', url: 'https://www.asml.com/en/technology/lithography-principles/light-and-lasers' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Low',
    affects: ['ai-accelerators', 'automotive-mcus', 'industrial-control', 'consumer-devices', 'networking'],
  },
  {
    id: 'rare-earths-china',
    name: 'Rare earths (China)',
    placement: 'country',
    type: 'Material',
    risk: 'High',
    locationNote: 'Country level. The figures are for China as a whole, with no single site shown.',
    riskReason: 'The International Energy Agency (IEA) says China accounted for 91% of global refined output of magnet rare earths in 2024.',
    details: 
      'The IEA says that in 2024 China accounted for 60% of global mined production of magnet rare earths and 91% of global refined output. The IEA’s figures for “magnet rare earths” cover neodymium, praseodymium, dysprosium and terbium, the rare earth elements used in high-performance neodymium-iron-boron permanent magnets (mainly neodymium and praseodymium, often with dysprosium and terbium added). These are IEA estimates.' +
      '\n\n' +
      'On 9 October 2025 China’s commerce ministry set export controls on certain overseas rare-earth items. Applications to export those items are reviewed case by case where the end use is research or production of logic chips of 14 nanometres and below, memory chips of 256 layers and above, or the equipment, test equipment and materials for those processes, or artificial-intelligence research with potential military use. Those rules are suspended. A ministry and customs notice of 9 November 2026 keeps them suspended from 11 November 2026 to 10 January 2027.' +
      '\n\n' +
      'The US Geological Survey (USGS) recorded in its February 2026 summary that the October 2025 controls were suspended for one year in November 2025. It recorded that China’s April 2025 controls on samarium, gadolinium, terbium, dysprosium, lutetium, scandium and yttrium remained in effect, although China began to issue general export licences to selected exporters.',
    impact: 'A product that needs rare-earth magnets, or equipment and materials for logic chips of 14 nanometres and below or memory chips of 256 layers and above, is exposed to China’s rare-earth export rules. The October 2025 rules are suspended to 10 January 2027, and the sources behind this tool do not say what happens after that date. The April 2025 controls were still in effect in the USGS’s February 2026 summary.',
    country: 'China',
    leadTime: 'The suspension runs to 10 January 2027.',
    substitutability: 'Not assessed. This panel gives no figure for rare-earth refining outside China.',
    mitigationOptions: ['Ask your suppliers whether their magnets or equipment depend on Chinese rare-earth refining. Then ask what stock they hold against the suspension ending.'],
    supplierQuestions: ['Where are the rare earths in this product refined?', 'What changes for us if the suspended rules return?'],
    signalsToWatch: ['Any notice from China’s commerce ministry before 10 January 2027.'],
    evidence: [
      { label: 'International Energy Agency, “Rare Earth Elements”, executive summary, 2026', url: 'https://www.iea.org/reports/rare-earth-elements/executive-summary' },
      { label: 'Ministry of Commerce of the PRC, Announcement No. 61 of 2025, 9 October 2025', url: 'https://www.mofcom.gov.cn/zcfb/blgg/gg/2025/art/2025/art_e2587592fd774f23a62925ee51641071.html' },
      { label: 'Ministry of Commerce and General Administration of Customs, Announcement No. 58 of 2026, 9 November 2026', url: 'https://www.mofcom.gov.cn/zcfb/blgg/gg/2026/art/2026/art_a07d112c0b994050900d5de039df828a.html' },
      { label: 'US Geological Survey, Mineral Commodity Summaries 2026: Rare earths, February 2026', url: 'https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-rare-earths.pdf' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Medium',
  },
  {
    id: 'sumco-japan',
    name: 'SUMCO (Kyushu Factory)',
    coordinates: [129.8806, 33.2737],
    type: 'Material',
    risk: 'Medium',
    locationNote: 'Kyushu Factory, shown at Imari. SUMCO’s head office is in Minato-ku, Tokyo. As of 31 December 2025.',
    riskReason: 'SUMCO says it is focused on maintaining its high market share of leading-edge products, and gives no figure.',
    details: 
      'SUMCO’s head office is in Minato-ku, Tokyo. Its Kyushu Factory is in Imari-shi and Kohoku-machi in Saga and Omura-shi in Nagasaki. It also lists plants in Yonezawa, Chitose and Akita, and subsidiaries in the US and Taiwan. SUMCO says that in 2025 the market for 300 mm silicon wafers kept benefiting from strong demand for leading-edge products, thanks to production growth in semiconductors for AI. NVIDIA calls the wafer “the base material for semiconductors”.',
    impact: 'A chipmaker that buys leading-edge 300 mm wafers from SUMCO depends on SUMCO’s plants.',
    marketShare: 'SUMCO says it is focused on maintaining “its high market share of leading-edge products”. It gives no figure.',
    country: 'Japan',
    leadTime: 'SUMCO says it made capital investment to boost its production capacity for leading-edge 300 mm silicon wafers. No completion date is given here.',
    substitutability: 'Not assessed. Siltronic is another maker of wafers up to 300 mm (see its panel).',
    mitigationOptions: ['Ask your chip suppliers which wafer makers they use, and whether a second wafer source is qualified.'],
    supplierQuestions: ['Which wafer maker supplies this chip?', 'Is a second wafer source qualified?'],
    signalsToWatch: ['SUMCO’s next annual report and any further announcement on leading-edge 300 mm capacity.'],
    evidence: [
      { label: 'SUMCO Corporation, Notice of Convocation of the 27th Annual General Meeting, 6 March 2026', url: 'https://www.sumcosi.com/english/pdf/ir/library/shareholders/27/pdf/nc_e_27.pdf' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Medium',
  },
  {
    id: 'jsr-tokyo',
    name: 'JSR (Tokyo)',
    coordinates: [139.7454, 35.6586],
    type: 'Material',
    risk: 'Medium',
    locationNote: 'Head office, Minato-ku, Tokyo. Production sites are not shown.',
    riskReason: 'JSR’s ownership change is agreed but pending approvals, and JSR says the timing may change, or the transfer may not complete.',
    details: 
      'Tokyo Electron describes lithography as uniformly coating photoresist on the wafer, exposing the circuit pattern of the photomask by scanner, and then selectively removing the photoresist with a developer solution. That leaves the circuit pattern on the wafer.' +
      '\n\n' +
      'JSR’s head office is in Minato-ku, Tokyo. It says its core Electronic Materials Business includes photoresists for advanced semiconductor manufacturing. Inpria, which became a JSR company in 2021, calls itself the world leader in metal oxide photoresist design, development and manufacturing. Inpria sells extreme ultraviolet (EUV) metal oxide photoresists.' +
      '\n\n' +
      'On 9 November 2026 JSR announced that a fund managed by JIC Capital had agreed to transfer all its JSR shares to Mitsui Chemicals, with the Development Bank of Japan. Mitsui Chemicals would then hold 100% of JSR’s voting rights. Completion depends on competition, foreign-investment and other approvals. JSR says the timing may change, or the transfer may not complete.',
    impact: 'A chipmaker’s lithography step needs photoresist. A buyer whose chips use JSR resists depends on one supplier’s plants and, now, on a pending change of owner.',
    country: 'Japan',
    // Scores held at this node's previous values so no ranking under the PM03 recording profile moves; the label comes from the content file. Remove this line to score from the label.
    riskProfile: { exposure: 8, substitutability: 8, leadTime: 7, geopolitical: 4 },
    leadTime: 'No lead time is given here.',
    substitutability: 'Not assessed. This panel gives no figure for how easily a chipmaker can switch resist suppliers. TOK is another maker (see its panel).',
    mitigationOptions: ['Ask chipmakers which photoresist suppliers they qualify for each process, and whether a second supplier is qualified.'],
    supplierQuestions: ['Which photoresist does this process use?', 'Is a second source qualified?', 'Does the pending JSR ownership change affect our supply?'],
    signalsToWatch: ['Approvals for the Mitsui Chemicals transfer; any change to the stated timing.'],
    evidence: [
      { label: 'JSR Corporation, notice, 9 November 2026', url: 'https://www.jsr.co.jp/jsr_e/news/2026/20261109.html' },
      { label: 'Inpria Corporation (a JSR company), home page, read 2 December 2026', url: 'https://www.inpria.com/' },
      { label: 'Tokyo Electron Ltd., products page, read 2 December 2026', url: 'https://www.tel.com/product/' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Medium',
    affects: ['ai-accelerators', 'consumer-devices', 'networking'],
  },
  {
    id: 'tok-kawasaki',
    name: 'Tokyo Ohka Kogyo (TOK, Kawasaki)',
    coordinates: [139.6591, 35.5782],
    type: 'Material',
    risk: 'Medium',
    locationNote: 'Headquarters, Nakahara-ku, Kawasaki. Production sites are not shown.',
    riskReason: 'We found no market share figure and no customer list for TOK, so this label rests on its role: a maker of photoresists.',
    details: 
      'Tokyo Electron describes lithography as uniformly coating photoresist on the wafer, exposing the circuit pattern of the photomask by scanner, and then selectively removing the photoresist with a developer solution. That leaves the circuit pattern on the wafer.' +
      '\n\n' +
      'Tokyo Ohka Kogyo (TOK) is headquartered in Nakahara-ku, Kawasaki. Its business is mainly photoresists and high-purity chemicals for the photolithography process of semiconductors and displays, as its company outline states.',
    impact: 'A chipmaker that qualifies TOK resists for a process depends on TOK for that step.',
    country: 'Japan',
    leadTime: 'No lead time is given here.',
    substitutability: 'Not assessed. JSR is another photoresist maker (see its panel).',
    mitigationOptions: ['Ask chipmakers which photoresist suppliers they qualify for each process.'],
    supplierQuestions: ['Which photoresist does this process use?', 'Is a second source qualified?'],
    signalsToWatch: ['TOK’s next annual results.'],
    evidence: [
      { label: 'Tokyo Ohka Kogyo Co., Ltd., company outline, read 2 December 2026', url: 'https://www.tok.co.jp/eng/company/outline' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Low',
  },
  {
    id: 'siltronic-germany',
    name: 'Siltronic (Burghausen)',
    coordinates: [12.8297, 48.1669],
    type: 'Material',
    risk: 'Medium',
    locationNote: 'Burghausen, Bavaria: a 300 mm volume fab. The others are at Freiberg (Saxony) and in Singapore.',
    riskReason: 'Siltronic says its three largest customers in 2025 were Intel, Samsung Electronics and TSMC.',
    details: 
      'Siltronic calls itself one of the leading manufacturers of hyperpure silicon wafers. It says it has production sites at four locations in Asia, Germany and the US, making wafers up to 300 mm in diameter. Its 300 mm volume fabs are at its German sites in Freiberg (Saxony) and Burghausen (Bavaria), and in Singapore. NVIDIA calls the wafer “the base material for semiconductors”.' +
      '\n\n' +
      'Siltronic says its three largest customers in 2025 were, in alphabetical order, Intel, Samsung Electronics and TSMC.' +
      '\n\n' +
      'In its annual report Siltronic says it is “the only wafer manufacturer headquartered in the Western Hemisphere”, and that it contributes to Europe’s technological sovereignty and the resilience of European supply chains. That is Siltronic’s own claim, and we do not state it as fact.',
    impact: 'A chipmaker that buys 300 mm wafers from Siltronic depends on its three 300 mm volume fabs. Two of them are in Germany.',
    country: 'Germany',
    leadTime: 'No lead time is given here.',
    substitutability: 'Not assessed. SUMCO is another maker of 300 mm wafers (see its panel).',
    mitigationOptions: ['Ask your chip suppliers which wafer makers they use, and whether a second wafer source is qualified.'],
    supplierQuestions: ['Which wafer maker supplies this chip?', 'Which Siltronic fab, if any?'],
    signalsToWatch: ['Siltronic’s next annual report: its customer list and fab list.'],
    evidence: [
      { label: 'Siltronic AG, Annual Report 2025 (file dated 12 March 2026)', url: 'https://www.siltronic.com/fileadmin/investorrelations/Hauptversammlungen/HV_2026/03_260312_Siltronic_Annual_Report_2025_safe.pdf' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Medium',
  },

  // === EQUIPMENT ===
  {
    id: 'asml-veldhoven',
    name: 'ASML Veldhoven',
    coordinates: [5.4100, 51.4100],
    type: 'Equipment',
    risk: 'High',
    details:
      'ASML says extreme ultraviolet (EUV) lithography uses light with a wavelength of 13.5 nanometres, and that the shorter the wavelength, the smaller the microchip features that can be printed. In short, EUV lithography prints chip patterns onto a wafer using light.\n\n' +
      'ASML’s annual report for 2025 says ASML is currently the world’s only manufacturer of EUV lithography systems. Its own manufacturing includes Veldhoven, Netherlands. It calls Carl Zeiss SMT its sole supplier of lenses, mirrors, illuminators, collectors and other critical optical components, under an exclusive arrangement.',
    impact: 'A fab that needs EUV tools depends on this one maker for them.',
    marketShare: 'ASML: currently the world’s only manufacturer of EUV lithography systems (ASML’s own statement).',
    country: 'Netherlands',
    dependencies: ['zeiss-oberkochen', 'trumpf-germany'],
    riskProfile: { exposure: 10, substitutability: 10, leadTime: 10, geopolitical: 7 },
    leadTime: 'No lead time is given here. One supply limit that ASML names sits upstream, at Zeiss (see the Zeiss panel).',
    substitutability: 'ASML says it is currently the only EUV maker, so within EUV there is no second maker in ASML’s own account. Mature-node products that do not need EUV are a separate question.',
    mitigationOptions: [
      'Find which of your products need EUV-made chips.',
      'Separate those from mature-node products.',
      'Ask suppliers what happens to deliveries if a node migration slips.',
    ],
    supplierQuestions: [
      'Which of our products need EUV-made chips?',
      'What tool-capacity assumptions sit behind our supplier’s forecast?',
      'What if a node migration slips by a year?',
    ],
    signalsToWatch: ['ASML’s next annual report and quarterly results.'],
    claimSources: [
      { claim: 'ASML’s annual report for 2025 says ASML is currently the world’s only manufacturer of EUV lithography systems', ...SRC.asmlAnnualReport },
      { claim: 'It calls Carl Zeiss SMT its sole supplier of lenses, mirrors, illuminators, collectors and other critical optical components, under an exclusive arrangement', ...SRC.asmlAnnualReport },
      { claim: 'ASML says extreme ultraviolet (EUV) lithography uses light with a wavelength of 13.5 nanometres', ...SRC.asmlLithographyPage },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
    confidence: 'High',
    affects: ['ai-accelerators', 'consumer-devices', 'networking'],
  },
  {
    id: 'amat-santaclara',
    name: 'Applied Materials (Santa Clara)',
    coordinates: [-121.9552, 37.3861],
    type: 'Equipment',
    risk: 'Medium',
    locationNote: 'Headquarters, Santa Clara, California. Its products are made mainly in the United States, Singapore, Taiwan and Israel.',
    riskReason: 'In fiscal 2025 two customers, which Applied does not name, accounted for about 19% and 15% of its net revenue.',
    details: 
      'Applied Materials is headquartered in Santa Clara, California. Its annual report says its products are manufactured primarily in the United States, Singapore, Taiwan and Israel. Its Semiconductor Systems segment sells semiconductor capital equipment for materials engineering steps, including etch, deposition, metrology and inspection, wafer packaging and ion implantation, among others. Tokyo Electron, another equipment maker, describes deposition as laying thin insulating or metal films on the wafer surface before device structures and wiring are formed. It describes etch as the step that defines the fine circuit pattern, formed by lithography, on a thin film coated on a wafer.' +
      '\n\n' +
      'In fiscal 2025, two customers accounted for approximately 19% and 15% of Applied’s net revenue. The filing does not name them.',
    impact: 'A chipmaker that expands a fab needs equipment of this kind. Delays in such equipment would delay the expansion.',
    country: 'USA',
    leadTime: 'No lead time is given here.',
    substitutability: 'Not assessed. Lam Research and Tokyo Electron make deposition and etch equipment too (see their panels).',
    mitigationOptions: ['Ask chipmakers and fab operators which equipment makers each tool step depends on, and what the delivery schedule is.'],
    supplierQuestions: ['Which Applied tools does this fab line use?', 'What is the delivery and service schedule?'],
    signalsToWatch: ['Applied’s fiscal 2026 annual report (due around mid-December 2026): whether the customer shares change.'],
    evidence: [
      { label: 'Applied Materials, Inc., Form 10-K for fiscal 2025, filed 12 December 2025', url: 'https://www.sec.gov/Archives/edgar/data/6951/000162828025056742/amat-20251026.htm' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Medium',
  },
  {
    id: 'lam-fremont',
    name: 'Lam Research (Fremont)',
    coordinates: [-121.9886, 37.5485],
    type: 'Equipment',
    risk: 'Medium',
    locationNote: 'Headquarters, Fremont, California. Factories are not shown.',
    riskReason: 'In fiscal 2026, 54% of Lam’s equipment and upgrade revenue came from foundry and 39% from memory.',
    details: 
      'Lam Research is headquartered in Fremont, California. It describes itself as a global supplier of wafer fabrication equipment and services to the semiconductor industry. Its annual report lists deposition systems, including electrochemical, chemical vapour and atomic layer deposition, and etch systems, including conductor and dielectric etch. Tokyo Electron, another equipment maker, describes deposition as laying thin insulating or metal films on the wafer surface before device structures and wiring are formed. It describes etch as the step that defines the fine circuit pattern, formed by lithography, on a thin film coated on a wafer.' +
      '\n\n' +
      'Lam says its most significant customers in fiscal years 2024 to 2026 included Micron Technology, Samsung Electronics, SK hynix and TSMC.',
    impact: 'A memory or foundry maker that buys Lam tools depends on Lam’s delivery and service.',
    marketShare: 'In its fiscal year ended 28 June 2026, 54% of Lam’s leading- and non-leading-edge equipment and upgrade revenue came from foundry, 39% from memory and 7% from logic and integrated device manufacturing. A year earlier the shares were 45%, 42% and 13%. These are shares of Lam’s revenue. They are not market shares.',
    country: 'USA',
    leadTime: 'No lead time is given here.',
    substitutability: 'Not assessed. Applied Materials and Tokyo Electron also make deposition and etch equipment (see their panels).',
    mitigationOptions: ['Ask chipmakers which equipment makers each tool step depends on, and what the delivery schedule is.'],
    supplierQuestions: ['Which Lam tools does this fab line use?', 'What is the delivery and service schedule?'],
    signalsToWatch: ['Lam’s next annual report: whether the foundry and memory mix moves again.'],
    evidence: [
      { label: 'Lam Research Corporation, Form 10-K for fiscal 2026, filed 7 August 2026', url: 'https://www.sec.gov/Archives/edgar/data/707549/000070754926000037/lrcx-20260628.htm' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Medium',
  },
  {
    id: 'tokyo-electron',
    name: 'Tokyo Electron (headquarters)',
    coordinates: [139.769, 35.6804],
    type: 'Equipment',
    risk: 'Medium',
    locationNote: 'Headquarters, Akasaka, Tokyo. Its subsidiary Tokyo Electron Kyushu makes coater/developers, and Tokyo Electron Miyagi makes plasma etch systems. We do not show their towns.',
    riskReason: 'No dated share or customer figure for Tokyo Electron is given here. The label rests on its role in the coating and developing step of lithography.',
    details: 
      'Tokyo Electron describes lithography as uniformly coating photoresist on the wafer, exposing the circuit pattern of the photomask by scanner, and removing the photoresist selectively with a developer solution. It says these steps are often performed inline on one integrated system. A coater/developer is the machine for the coating and developing steps. Tokyo Electron also describes deposition as laying thin insulating or metal films on the wafer surface before device structures and wiring are formed. It describes etch as the step that defines the fine circuit pattern, formed by lithography, on a thin film coated on a wafer.' +
      '\n\n' +
      'Tokyo Electron’s products page lists deposition, lithography (coater/developer), etch and cleaning among its product categories. It says its latest coater/developer platform for 300 mm wafers supports extreme ultraviolet (EUV) process technologies. Its subsidiary Tokyo Electron Kyushu develops and makes coater/developers, cleaning systems and 3D packaging systems. Tokyo Electron Miyagi develops and makes plasma etch systems.',
    impact: 'A chipmaker’s lithography line that uses Tokyo Electron coater/developers depends on its Japanese plants and its support.',
    country: 'Japan',
    leadTime: 'No lead time is given here.',
    substitutability: 'Not assessed. This panel gives no figure for how easily a fab can switch coater/developer suppliers.',
    mitigationOptions: ['Ask chipmakers which coater/developer and etch suppliers each line depends on.'],
    supplierQuestions: ['Which Tokyo Electron tools does this line use?', 'What is the service and delivery schedule?'],
    signalsToWatch: ['Tokyo Electron’s next results and product announcements for EUV coater/developers.'],
    evidence: [
      { label: 'Tokyo Electron Ltd., company summary, read 2 December 2026', url: 'https://www.tel.com/about/summary/' },
      { label: 'Tokyo Electron Ltd., products page, read 2 December 2026', url: 'https://www.tel.com/product/' },
      { label: 'Tokyo Electron Ltd., locations page, read 2 December 2026', url: 'https://www.tel.com/about/locations/' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Medium',
  },
  {
    id: 'zeiss-oberkochen',
    name: 'Carl Zeiss SMT (Oberkochen, Wetzlar)',
    coordinates: [10.0958, 48.7837],
    type: 'Equipment',
    risk: 'High',
    details:
      'ASML’s annual report calls Carl Zeiss SMT its sole supplier of lenses, mirrors, illuminators, collectors and other critical optical components, under an exclusive arrangement. It says Carl Zeiss SMT is its single supplier of optical columns for lithography systems, with ASML its single customer, and that Zeiss can develop and produce these only in limited numbers and only through facilities in Oberkochen and Wetzlar, Germany. ' +
      'Zeiss says the extreme ultraviolet (EUV) lithography optics from its Semiconductor Manufacturing Technology segment, which it describes as the most precise mirrors with mechatronic systems, are a crucial part of the EUV systems built by ASML (1 April 2025).',
    impact: 'ASML names Zeiss as its only source of these optics, so ASML’s output depends partly on Zeiss’s output.',
    marketShare: 'Sole supplier of ASML’s critical optical components, per ASML’s annual report.',
    country: 'Germany',
    riskProfile: { exposure: 9, substitutability: 10, leadTime: 10, geopolitical: 3 },
    leadTime: 'Zeiss can produce optical columns only in limited numbers, at two sites (ASML’s statement). No lead time is given here.',
    substitutability: 'ASML calls Zeiss its sole supplier under an exclusive arrangement; this panel names no other source.',
    mitigationOptions: [
      'Treat ASML exposure as a dependency on a second company.',
      'Avoid assuming that diversifying foundries removes exposure to EUV tools.',
    ],
    supplierQuestions: ['Does our supplier’s capacity plan rely on new EUV tool installs?'],
    signalsToWatch: ['ASML’s statements on its optics supply; any change in the exclusive arrangement.'],
    claimSources: [
      { claim: 'ASML’s annual report calls Carl Zeiss SMT its sole supplier of lenses, mirrors, illuminators, collectors and other critical optical components, under an exclusive arrangement', ...SRC.asmlAnnualReport },
      { claim: 'Zeiss can develop and produce these only in limited numbers and only through facilities in Oberkochen and Wetzlar, Germany', ...SRC.asmlAnnualReport },
      { claim: 'Zeiss says the extreme ultraviolet (EUV) lithography optics from its Semiconductor Manufacturing Technology segment, which it describes as the most precise mirrors with mechatronic systems, are a crucial part of the EUV systems built by ASML (1 April 2025)', ...SRC.zeissEuv },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
    confidence: 'High',
    affects: ['ai-accelerators', 'consumer-devices', 'networking'],
  },
  {
    id: 'trumpf-germany',
    name: 'TRUMPF (Ditzingen)',
    // Ditzingen headquarters address point (Johann-Maus-Straße 2, 71254 Ditzingen) from OpenStreetMap/Nominatim.
    coordinates: [9.0699, 48.8186],
    type: 'Equipment',
    risk: 'High',
    details:
      'TRUMPF says the laser pulse that turns tin droplets into the plasma that gives off extreme ultraviolet (EUV) light comes from a CO2 laser system it developed, the TRUMPF Laser Amplifier. It says ASML served as integrator, delivering the droplet components and the scanner, and that the EUV optics were by Zeiss. ASML’s annual report refers to the CO2 drive laser in its EUV systems.\n\n' +
      'TRUMPF says it produces CO2 lasers at its headquarters in Ditzingen, Germany, and its 2025/26 fiscal-year page shows a high-performance EUV laser for ASML lithography systems being assembled there.\n\n' +
      'On 24 October 2025 TRUMPF said ASML had given it a Supplier Award for a new EUV high-energy laser, with series production scheduled to begin in 2026 and the first lasers scheduled for delivery to ASML in 2026. The release describes a “close and exclusive partnership with ASML”.',
    impact: 'The laser pulse that creates the EUV light in ASML’s machines comes from a TRUMPF CO2 laser system, and TRUMPF assembles EUV lasers for ASML in Ditzingen, Germany (TRUMPF’s statements).',
    country: 'Germany',
    riskProfile: { exposure: 9, substitutability: 9, leadTime: 10, geopolitical: 3 },
    leadTime: 'No lead time is given here. TRUMPF scheduled series production of its new EUV laser for 2026 (October 2025).',
    substitutability: 'TRUMPF calls its CO2 laser system one-of-a-kind. This panel names no other source, and none of the sources it cites says TRUMPF is ASML’s only supplier.',
    mitigationOptions: [
      'Treat EUV tool supply as depending on ASML’s own suppliers as well as ASML.',
      'Avoid assuming that diversifying foundries removes exposure to EUV tools.',
    ],
    supplierQuestions: ['Does our supplier’s capacity plan rely on new EUV tool installs?'],
    signalsToWatch: [
      'Whether TRUMPF’s new EUV laser reached series production and delivery in 2026, as scheduled.',
      'ASML’s statements on its EUV light source and drive laser.',
    ],
    claimSources: [
      { claim: 'ASML’s annual report refers to the CO2 drive laser in its EUV systems', ...SRC.asmlAnnualReport },
      { claim: 'On 24 October 2025 TRUMPF said ASML had given it a Supplier Award for a new EUV high-energy laser, with series production scheduled to begin in 2026 and the first lasers scheduled for delivery to ASML in 2026', ...SRC.trumpfAsmlAward },
      { claim: 'The release describes a “close and exclusive partnership with ASML”', ...SRC.trumpfAsmlAward },
    ],
    evidence: [
      { label: 'TRUMPF, “Generation of EUV radiation” (undated page, read 2 December 2026)', url: 'https://www.trumpf.com/en_GB/solutions/applications/euv-lithography/' },
      { label: 'TRUMPF, “Companies at location Ditzingen” (undated page)', url: 'https://www.trumpf.com/en_INT/company/profile/locations/site/ditzingen' },
      { label: 'TRUMPF, “TRUMPF 2025/26 Fiscal Year”', url: 'https://www.trumpf.com/en_INT/newsroom/fiscal-year-figures-2025-26' },
    ],
    lastReviewed: '2026-12-02',
    confidence: 'Medium',
    affects: ['ai-accelerators', 'consumer-devices', 'networking'],
  },

  // === DESIGN ===
  {
    id: 'nvidia-santaclara',
    name: 'NVIDIA (Santa Clara)',
    coordinates: [-121.9681, 37.3541],
    type: 'Design',
    risk: 'Medium',
    details:
      'NVIDIA describes a “fabless and contracting manufacturing strategy”. Its annual report names TSMC and Samsung as foundries that produce its wafers; SK hynix, Micron and Samsung as memory suppliers; and CoWoS (one of TSMC’s advanced chip-packaging technologies) as its packaging technology. It also names Hon Hai (Foxconn), Wistron and Fabrinet among the contract manufacturers that perform assembly, testing and packaging of final products. It says its supply chain is currently mainly concentrated in Asia and that it is expanding into the US and Latin America.\n\n' +
      'A wafer is, in NVIDIA’s words, “the base material for semiconductors”. It is not a finished chip: it still goes through layering, patterning, etching and dicing.',
    impact: 'The company that designs the chip is the one visible name; the layers below it are the ones this tool maps.',
    country: 'USA',
    dependencies: [
      'tsmc-hsinchu',
      'samsung-pyeongtaek',
      'sk-hynix-icheon',
      'micron-hiroshima',
      'tsmc-cowos',
      'tsmc-arizona',
      'ibiden',
      'other-nvidia-substrate-makers',
      'amkor-arizona',
    ],
    claimSources: [
      { claim: 'NVIDIA describes a “fabless and contracting manufacturing strategy”', ...SRC.nvidia10k },
      { claim: 'A wafer is, in NVIDIA’s words, “the base material for semiconductors”', ...SRC.nvidiaBlogWafer },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
  },
  {
    id: 'amd-santaclara',
    name: 'AMD (Santa Clara)',
    coordinates: [-121.9778, 37.3818],
    type: 'Design',
    risk: 'High',
    locationNote: 'Executive offices, Santa Clara, California. AMD uses outside foundries to make its chips.',
    riskReason: 'AMD relies on TSMC for all its microprocessor and graphics processing unit (GPU) wafers at 7 nanometres or smaller.',
    details: 
      'AMD’s annual report says it uses third-party wafer foundries to fabricate the silicon wafers for all its products. It relies on TSMC for all wafers for microprocessor and GPU products at 7 nanometres or smaller. It relies primarily on GlobalFoundries for wafers for those products at larger process nodes.' +
      '\n\n' +
      'AMD says demand for its data centre AI accelerators was strong in 2025 as hyperscale customers, original equipment manufacturers (OEMs) and original design manufacturers (ODMs) deployed its AMD Instinct MI350X Series GPUs.',
    impact: 'An AMD microprocessor or GPU made at 7 nanometres or smaller depends on TSMC.',
    country: 'USA',
    // Scores held at this node's previous values so no ranking under the PM03 recording profile moves; the label comes from the content file. Remove this line to score from the label.
    riskProfile: { exposure: 3, substitutability: 3, leadTime: 3, geopolitical: 3 },
    leadTime: 'No lead time is given here.',
    substitutability: 'Low for microprocessor and GPU wafers at 7 nanometres or smaller on AMD’s own account: it names only TSMC for them.',
    mitigationOptions: ['Ask AMD or your system supplier which AMD products depend on TSMC wafers and what allocation is secured.'],
    supplierQuestions: ['Which foundry makes this AMD part?', 'What happens to our deliveries if TSMC capacity is short?'],
    signalsToWatch: ['AMD’s next annual report: the foundry paragraph; and TSMC’s statements on advanced capacity.'],
    evidence: [
      { label: 'Advanced Micro Devices, Inc., Form 10-K for fiscal 2025, filed 4 February 2026', url: 'https://www.sec.gov/Archives/edgar/data/2488/000000248826000018/amd-20251227.htm' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'High',
    // The content file tags this node ['ai-accelerators']. Not applied here: each tag moves ranking orders under the PM03 recording profile (see the build-outputs note). Add the tag after the film is recorded.
  },
  {
    id: 'arm-cambridge',
    name: 'Arm (Cambridge)',
    coordinates: [0.1218, 52.2053],
    type: 'Design',
    risk: 'Medium',
    locationNote: 'Principal executive offices, Cambridge, United Kingdom.',
    riskReason: 'Arm says it has held more than 99% of the mobile applications processor market for many years. That is Arm’s own claim.',
    details: 
      'Arm Holdings says its primary business is licensing its intellectual property to semiconductor companies and others so they can design their chips. As of March 2026 it also offers its own silicon, the Arm AGI central processing unit (CPU).' +
      '\n\n' +
      'Arm says Arm-based chips have been gaining share in cloud compute as cloud service providers deploy Arm in their own in-house data centre chips. NVIDIA says its Grace CPU Superchip packs 144 Arm Neoverse V2 cores into a single module.' +
      '\n\n' +
      'Arm says its Neoverse V series processors meet or exceed US and UK export-control thresholds. It says that it needs export licences before it delivers them to customers in China.',
    impact: 'A chip that uses Arm cores depends on Arm’s licence terms. Where those cores are from Arm’s Neoverse V series, Arm says it needs US and UK export licences before it delivers them to customers in China.',
    marketShare: 'Arm says it has maintained a market share of more than 99% in the mobile applications processor market for many years, because all key mobile operating systems depend on Arm processors. Arm describes the mobile applications processor as the primary chip in a smartphone, which runs the operating system and applications and controls many of the device’s functions. This is Arm’s own claim, with no outside basis given.',
    country: 'United Kingdom',
    leadTime: 'No lead time is given here.',
    substitutability: 'Not assessed. This panel gives no figure for chips that use other designs.',
    mitigationOptions: ['Ask your chip suppliers which of their products use Arm designs, and whether any sales to China need export licences.'],
    supplierQuestions: ['Does this chip use Arm cores?', 'Which licence covers them?', 'Do export rules limit where it can ship?'],
    signalsToWatch: ['Changes to US or UK export rules for Arm’s processors; Arm’s next annual report.'],
    evidence: [
      { label: 'Arm Holdings plc, Form 20-F for the year ended 31 March 2026, filed 26 May 2026', url: 'https://www.sec.gov/Archives/edgar/data/1973239/000197323926000097/arm-20260331.htm' },
      { label: 'NVIDIA, Grace CPU page, read 2 December 2026', url: 'https://www.nvidia.com/en-us/data-center/grace-cpu/' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Medium',
  },
  {
    id: 'qualcomm-sandiego',
    name: 'Qualcomm (San Diego)',
    coordinates: [-117.1611, 32.7157],
    type: 'Design',
    risk: 'Medium',
    locationNote: 'Headquarters, San Diego, California.',
    riskReason: 'Qualcomm names TSMC, Samsung Electronics and GlobalFoundries as primary foundry suppliers.',
    details: 
      'Qualcomm’s annual report says its chip business uses a fabless production model, apart from certain radio-frequency front-end modules and radio-frequency filter products. Qualcomm explains that fabless means it does not own or operate the foundries that make the silicon wafers for its chips, and relies mainly on third parties for wafer fabrication, assembly, packaging and most testing. It names TSMC, Samsung Electronics and GlobalFoundries among the primary foundry suppliers for its digital, analogue and mixed-signal, radio-frequency and power-management integrated circuits.' +
      '\n\n' +
      'Qualcomm says its Dragonfly data centre products, including products currently in development, are engineered to give leading performance and power efficiency across central processing units (CPUs), AI accelerators and connectivity.',
    impact: 'A Qualcomm chip made under its fabless model depends on the outside foundry that makes it. Qualcomm’s primary foundry suppliers include TSMC, Samsung Electronics and GlobalFoundries.',
    country: 'USA',
    // Scores held at this node's previous values so no ranking under the PM03 recording profile moves; the label comes from the content file. Remove this line to score from the label.
    riskProfile: { exposure: 3, substitutability: 3, leadTime: 3, geopolitical: 3 },
    leadTime: 'No lead time is given here.',
    substitutability: 'Not assessed. This panel does not say which foundry makes which Qualcomm product.',
    mitigationOptions: ['Ask your supplier which foundry makes each Qualcomm part in your product.'],
    supplierQuestions: ['Which foundry makes this Qualcomm part?', 'What is the second source?'],
    signalsToWatch: ['Qualcomm’s next annual report: the foundry paragraph and the Dragonfly products’ status.'],
    evidence: [
      { label: 'QUALCOMM Incorporated, Form 10-K for fiscal 2026, filed 4 November 2026', url: 'https://www.sec.gov/Archives/edgar/data/804328/000080432826000128/qcom-20260927.htm' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Medium',
    // The content file tags this node ['consumer-devices', 'networking']. Not applied here: each tag moves ranking orders under the PM03 recording profile (see the build-outputs note). Add the tag after the film is recorded.
  },
  {
    id: 'broadcom-sanjose',
    name: 'Broadcom (Palo Alto)',
    coordinates: [-122.147, 37.3957],
    type: 'Design',
    risk: 'High',
    locationNote: 'Headquarters, Palo Alto, California.',
    riskReason: 'About 95% of the wafers its contract manufacturers made for Broadcom in fiscal 2025 were produced by TSMC.',
    details: 
      'Broadcom is headquartered in Palo Alto, California. Its annual report says its AI semiconductor solutions include custom accelerators (which it calls XPUs), Ethernet switching and routing silicon, Ethernet network interface cards, physical layer devices and optical components. It says customers of these solutions include hyperscalers and companies with AI frontier models.' +
      '\n\n' +
      'During fiscal year 2025, approximately 95% of the wafers manufactured by Broadcom’s contract manufacturers were produced by TSMC. Broadcom says TSMC could choose, or be required, to prioritise capacity for other customers, or to reduce or eliminate deliveries to Broadcom at short notice.',
    impact: 'A buyer of Broadcom AI chips or networking silicon inherits Broadcom’s dependence on TSMC.',
    country: 'USA',
    // Scores held at this node's previous values so no ranking under the PM03 recording profile moves; the label comes from the content file. Remove this line to score from the label.
    riskProfile: { exposure: 3, substitutability: 3, leadTime: 3, geopolitical: 3 },
    leadTime: 'No lead time is given here.',
    substitutability: 'Low on Broadcom’s own account: about 95% of the wafers its contract manufacturers made in fiscal 2025 came from one foundry.',
    mitigationOptions: ['Ask Broadcom or your system supplier what TSMC allocation is secured for the parts in your product.'],
    supplierQuestions: ['Which Broadcom parts in this product are made at TSMC?', 'What second source, if any, is qualified?'],
    signalsToWatch: ['Broadcom’s fiscal 2026 annual report (due around mid-December 2026): whether the TSMC share changes.'],
    evidence: [
      { label: 'Broadcom Inc., Form 10-K for fiscal 2025, filed 18 December 2025', url: 'https://www.sec.gov/Archives/edgar/data/1730168/000173016825000121/avgo-20251102.htm' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'High',
    // The content file tags this node ['ai-accelerators', 'networking']. Not applied here: each tag moves ranking orders under the PM03 recording profile (see the build-outputs note). Add the tag after the film is recorded.
  },

  // === PACKAGING AND SUBSTRATES ===
  {
    id: 'tsmc-cowos',
    name: 'TSMC CoWoS Packaging',
    coordinates: [120.8760, 24.6850],
    type: 'Packaging',
    risk: 'High',
    details:
      'NVIDIA’s annual report says it uses CoWoS, one of TSMC’s advanced chip-packaging technologies, for semiconductor packaging. On TSMC’s 15 October 2026 call, TSMC’s C.C. Wei said TSMC is in real-world production of 5x reticle-size packages and that he does not believe anybody else can do that today. He also said that “so far” CoWoS is still the number one choice for customers, although competitors offer a very competitive solution. As reported in July 2026, all of TSMC’s CoWoS capacity is in Taiwan. In June 2023 TSMC said its Advanced Backend Fab 6, in Zhunan Science Park, Miaoli, enables it to allocate capacity for CoWoS among other technologies.\n\n' +
      'Micron describes high-bandwidth memory (HBM) as stacked memory that is integrated into a package alongside the central processing unit (CPU) or graphics processing unit (GPU) through a silicon interposer. An interposer is a component that connects chips within a package, typically between the chips and the package substrate.',
    impact: 'If the chip’s wafers and its packaging come from different places or companies, ask about both.',
    marketShare: 'TSMC says that, so far, CoWoS is still its customers’ number one choice (call of 15 October 2026).',
    country: 'Taiwan',
    dependencies: ['tsmc-hsinchu', 'tsmc-arizona', 'hbm-korea'],
    riskProfile: { exposure: 10, substitutability: 8, leadTime: 9, geopolitical: 9 },
    leadTime: 'TSMC says it is building 13 leading-edge and advanced packaging fabs in Taiwan over the next several years.',
    substitutability: 'TSMC itself says competitors offer a very competitive solution, but that so far CoWoS is still its customers’ number one choice. In our reading, treat a switch as a project in its own right.',
    mitigationOptions: [
      'Ask which packaging technology each accelerator uses.',
      'Ask whether a delay would come from wafers, memory or packaging.',
      'Identify which workloads can run on hardware that does not use CoWoS.',
    ],
    supplierQuestions: [
      'Which package technology does this accelerator use?',
      'Is delivery limited by packaging capacity?',
      'What is committed to us, and what is forecast?',
    ],
    signalsToWatch: ['TSMC’s next call on packaging capacity and its overseas fabs; reports of US packaging for TSMC’s Arizona output; NVIDIA and Amkor’s joint interposer target for the end of 2028 (see Amkor).'],
    claimSources: [
      { claim: 'NVIDIA’s annual report says it uses CoWoS, one of TSMC’s advanced chip-packaging technologies, for semiconductor packaging', ...SRC.nvidia10k },
      { claim: 'On TSMC’s 15 October 2026 call, TSMC’s C.C. Wei said TSMC is in real-world production of 5x reticle-size packages', ...SRC.tsmcCall },
      { claim: 'As reported in July 2026, all of TSMC’s CoWoS capacity is in Taiwan', ...SRC.tomsHardware },
      { claim: 'In June 2023 TSMC said its Advanced Backend Fab 6, in Zhunan Science Park, Miaoli, enables it to allocate capacity for CoWoS among other technologies', ...SRC.tsmcFab6Release },
      { claim: 'An interposer is a component that connects chips within a package, typically between the chips and the package substrate', ...SRC.semiUclaRoadmap },
    ],
    evidence: [
      { label: 'Micron, HBM product page (undated; read 28 November 2026)', url: 'https://www.micron.com/products/memory/hbm' },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
    confidence: 'Medium',
    affects: ['ai-accelerators'],
  },
  {
    id: 'abf-substrates-japan',
    name: 'Ajinomoto (ABF film)',
    coordinates: [139.7029, 35.5308],
    type: 'Material',
    risk: 'Medium',
    details:
      'Ajinomoto says its ABF film has held a global market share of over 95% since its 1999 launch. At an investor update on 30 June 2026 it said it has no concerns about its supply system and can meet current demand with ample capacity to spare. It makes ABF varnish at two Japanese sites, Gunma and Kawasaki, on a single eight-hour shift, and plans a third base in Kani City, Gifu, for demand beyond 2030.\n\n' +
      'Ajinomoto describes Ajinomoto Build-up Film (ABF) as an insulating material: inside a package substrate are layers of wiring, and ABF is incorporated to cover this wiring. In short, it is the insulating film that covers the wiring layers inside a chip package’s substrate.\n\n' +
      'The SEMI and UCLA CHIPS roadmap says the package substrate traditionally served the functions of connecting the chips to the circuit-board motherboard and providing a stable base to assemble one or more components; with 2.5D architectures and chiplets, substrates in some cases also connect chips to each other.',
    impact: 'Almost all of one input to package substrates, by the maker’s own account, comes from one company. On 30 June 2026 the maker said it can meet current demand with ample capacity to spare.',
    marketShare: 'Ajinomoto says ABF has held a global market share of over 95% since its 1999 launch (Ajinomoto’s own figure).',
    country: 'Japan',
    leadTime: 'The planned third base is for demand beyond 2030. No other timing is given here.',
    substitutability: 'Not assessed. This panel does not say whether another film is qualified.',
    mitigationOptions: ['Ask substrate suppliers which film they use and whether a second film is qualified.'],
    supplierQuestions: [
      'Which substrate film does this package use?',
      'Is a second source qualified?',
    ],
    signalsToWatch: ['Ajinomoto’s next results presentation; progress on the Gifu third base.'],
    claimSources: [
      { claim: 'Ajinomoto says its ABF film has held a global market share of over 95% since its 1999 launch', ...SRC.ajinomotoStories },
      { claim: 'At an investor update on 30 June 2026 it said it has no concerns about its supply system and can meet current demand with ample capacity to spare', ...SRC.ajinomotoUpdate },
      { claim: 'Ajinomoto describes Ajinomoto Build-up Film (ABF) as an insulating material', ...SRC.ajinomotoStories },
      { claim: 'The SEMI and UCLA CHIPS roadmap says the package substrate traditionally served the functions of connecting the chips to the circuit-board motherboard', ...SRC.semiUclaRoadmap },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
    confidence: 'Medium',
    affects: ['ai-accelerators', 'networking'],
  },
  {
    id: 'hbm-korea',
    name: 'HBM supply: three vendors in Counterpoint’s table',
    // Non-geographic summary node: no coordinates, so no marker and no map line.
    // Its link to CoWoS stays in the data and shows in the panel lists.
    type: 'Packaging',
    risk: 'High',
    details:
      'High-bandwidth memory (HBM) is stacked memory: Micron describes it as multiple dynamic random-access memory (DRAM) dies stacked vertically, integrated alongside the central processing unit (CPU) or graphics processing unit (GPU) through a silicon interposer. NVIDIA’s annual report says it buys memory from SK hynix, Micron and Samsung.',
    impact: 'An accelerator needs memory as well as logic, so memory supply can set delivery as much as the chip’s own wafers.',
    marketShare: 'Counterpoint estimates HBM revenue shares in the second quarter of 2026 at SK hynix 50%, Samsung 33% and Micron 18% (as published; they add to 101). On 5 November 2026 Counterpoint’s MS Hwang said Samsung is expected to take the top spot in HBM next year.',
    country: 'Non-geographic',
    riskProfile: { exposure: 10, substitutability: 7, leadTime: 8, geopolitical: 6 },
    leadTime: 'Micron says it has completed agreements for the vast majority of its calendar 2027 HBM bit supply (30 September 2026). That is Micron’s own supply. No contract position for SK hynix or Samsung is given here.',
    substitutability: 'Three named suppliers in Counterpoint’s table. Whether a given accelerator can switch supplier depends on the product: ask.',
    mitigationOptions: [
      'Find out which HBM generation and which supplier each accelerator uses.',
      'Ask who holds the allocation risk.',
      'Identify workloads that could run on hardware with less memory bandwidth.',
    ],
    supplierQuestions: [
      'Which HBM generation does this accelerator use?',
      'Who owns the risk if memory supply falls short?',
      'Is our allocation committed or forecast?',
    ],
    signalsToWatch: ['Counterpoint’s next HBM share table (the public one, as of 1 December 2026, ends at Q2 2026); Micron’s next quarterly results; the HBM4 ramps; Micron’s Singapore packaging output, expected in early calendar 2027.'],
    claimSources: [
      { claim: 'Counterpoint estimates HBM revenue shares in the second quarter of 2026 at SK hynix 50%, Samsung 33% and Micron 18%', ...SRC.counterpointHbm },
      { claim: 'On 5 November 2026 Counterpoint’s MS Hwang said Samsung is expected to take the top spot in HBM next year', ...SRC.counterpointSupercycle },
      { claim: 'Micron says it has completed agreements for the vast majority of its calendar 2027 HBM bit supply (30 September 2026)', ...SRC.micronRemarks },
      { claim: 'NVIDIA’s annual report says it buys memory from SK hynix, Micron and Samsung', ...SRC.nvidia10k },
    ],
    evidence: [
      { label: 'Micron, HBM product page (undated; read 28 November 2026)', url: 'https://www.micron.com/products/memory/hbm' },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
    confidence: 'Medium',
    affects: ['ai-accelerators'],
  },
  {
    id: 'ibiden',
    name: 'Ibiden (Gifu Prefecture)',
    coordinates: [136.6, 35.47],
    type: 'Packaging',
    risk: 'High',
    details:
      'In its results call of 30 October 2026, Ibiden said it plans to double its capacity by 2030 against 2026 (its results slide labels this plan “Japan only”). It also said it would really need four to five times, so it expects supply to stay tight.\n\n' +
      'It said that in high-end AI substrates the combined capacity of all suppliers is far below market demand, and that with panel-level packaging not progressing well there is no alternative technology.\n\n' +
      'NVIDIA (21 October 2026) names Ibiden among the substrate suppliers whose agreements contribute to its plan to raise substrate capacity for its products by 2.5 times over three years.\n\n' +
      'JPMorgan, as relayed by Commercial Times on 21 September 2026, judges that substrates are becoming one of AI customers’ main supply bottlenecks alongside advanced process nodes.\n\n' +
      'The SEMI and UCLA CHIPS roadmap says the package substrate traditionally served the functions of connecting the chips to the circuit-board motherboard and providing a stable base to assemble one or more components; with 2.5D architectures and chiplets, substrates in some cases also connect chips to each other.',
    impact: 'In our reading, the substrate makers are where Ibiden’s own words place the squeeze.',
    country: 'Japan',
    // Editorial sub-scores, not from the spec: the High label is the spec's; geopolitical 4 matches the other Japan-based substrate node (Ajinomoto).
    riskProfile: { exposure: 8, substitutability: 7, leadTime: 8, geopolitical: 4 },
    leadTime: 'Ibiden’s capacity doubling is a plan for 2030. NVIDIA’s plan to raise substrate capacity for its products by 2.5 times runs over three years. Both are announced, not shipped.',
    substitutability: 'Ibiden says that, with panel-level packaging not progressing well, there is no alternative technology available. Other makers are named by NVIDIA (see the panel for the other NVIDIA-named substrate makers).',
    mitigationOptions: ['Ask which substrate maker supplies the package; ask whether supply is committed.'],
    supplierQuestions: [
      'Which substrate maker is used in this product?',
      'Are our units covered by a committed allocation?',
    ],
    signalsToWatch: ['Ibiden’s progress against the 2030 plan; NVIDIA’s updates on its 2.5 times substrate target; further analyst notes on substrate capacity.'],
    claimSources: [
      { claim: 'In its results call of 30 October 2026, Ibiden said it plans to double its capacity by 2030 against 2026', ...SRC.ibidenCall },
      { claim: 'its results slide labels this plan “Japan only”', ...SRC.ibidenSlides },
      { claim: 'NVIDIA (21 October 2026) names Ibiden among the substrate suppliers whose agreements contribute to its plan to raise substrate capacity for its products by 2.5 times over three years', ...SRC.nvidiaSupplyChainRelease },
      { claim: 'JPMorgan, as relayed by Commercial Times on 21 September 2026, judges that substrates are becoming one of AI customers’ main supply bottlenecks', ...SRC.commercialTimes },
      { claim: 'The SEMI and UCLA CHIPS roadmap says the package substrate traditionally served the functions of connecting the chips to the circuit-board motherboard', ...SRC.semiUclaRoadmap },
      { claim: 'Ibiden (Gifu Prefecture)', ...SRC.ibidenOnoRelease },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
    affects: ['ai-accelerators'],
  },
  {
    id: 'amkor-arizona',
    name: 'Amkor (Peoria, Arizona; under construction)',
    coordinates: [-112.25, 33.7],
    type: 'Packaging',
    risk: 'Medium',
    details:
      'Amkor says its Arizona facility, in north Peoria at the Peoria Innovation Core, will specialise in advanced packaging and test technologies. The City of Peoria says Amkor broke ground there on 6 October 2025 and, on 8 September 2026, announced phase 2 of its advanced packaging and test campus, raising its planned investment from $7 billion to $12 billion. On its 26 October 2026 call Amkor’s chief financial officer (CFO) said Phase 1 construction remains on schedule for completion by the end of 2027, and Amkor said Phase 2 is expected to break ground in late 2027.',
    impact: 'Until it is built and qualified, this campus does not change where chips from TSMC’s Arizona fab are packaged.',
    country: 'USA',
    leadTime: 'Phase 1 completion by the end of 2027 (Amkor’s CFO, 26 October 2026). In October 2025 Amkor had expected completion in mid-2027; Amkor now calls the end-2027 date on schedule.',
    substitutability: 'Not assessed. This panel gives no figure for Amkor’s current capacity.',
    supplierQuestions: ['Is any of this product’s packaging planned for Amkor’s Arizona campus, and from when?'],
    signalsToWatch: ['Phase 1 completion (end of 2027); Phase 2 groundbreaking (late 2027). Amkor’s chief executive officer said on its 26 October 2026 call that packaging is becoming one of the key bottlenecks, with customers working to secure capacity into 2027 and even 2028.'],
    claimSources: [
      { claim: 'On its 26 October 2026 call Amkor’s chief financial officer (CFO) said Phase 1 construction remains on schedule for completion by the end of 2027', ...SRC.amkorCall },
    ],
    evidence: [
      { label: 'Amkor, Arizona page (read 28 November 2026)', url: 'https://amkor.com/amkor-technology-arizona/' },
      { label: 'City of Peoria, Amkor page', url: 'https://www.peoriaaz.gov/government/mayor-and-city-council/priorities/economic-development/amkor-technology' },
      { label: 'Arizona Commerce Authority, Peoria profile', url: 'https://apps.azcommerce.com/profiles/96/Peoria' },
      { label: 'Amkor Q3 2026 call, 26 October 2026 (The Motley Fool’s transcript)', url: 'https://www.fool.com/earnings/call-transcripts/2026/10/26/amkor-amkr-q3-2026-earnings-call-transcript/' },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
    affects: ['ai-accelerators'],
  },
  {
    id: 'other-nvidia-substrate-makers',
    name: 'Other NVIDIA-named substrate makers: Samsung Electro-Mechanics, Unimicron',
    // Non-geographic: no location row exists for either company, so no marker.
    type: 'Packaging',
    risk: 'Medium',
    details:
      'NVIDIA (21 October 2026) names Samsung Electro-Mechanics and Unimicron, with Ibiden, among the substrate suppliers whose agreements contribute to its plan to raise substrate capacity for its products by 2.5 times over three years; it adds that more agreements are underway. That is a plan for NVIDIA’s products, not the whole market.\n\n' +
      'The SEMI and UCLA CHIPS roadmap says the package substrate traditionally served the functions of connecting the chips to the circuit-board motherboard and providing a stable base to assemble one or more components; with 2.5D architectures and chiplets, substrates in some cases also connect chips to each other.',
    impact: '',
    country: 'Multiple',
    claimSources: [
      { claim: 'NVIDIA (21 October 2026) names Samsung Electro-Mechanics and Unimicron, with Ibiden, among the substrate suppliers whose agreements contribute to its plan to raise substrate capacity for its products by 2.5 times over three years', ...SRC.nvidiaSupplyChainRelease },
      { claim: 'The SEMI and UCLA CHIPS roadmap says the package substrate traditionally served the functions of connecting the chips to the circuit-board motherboard', ...SRC.semiUclaRoadmap },
    ],
    lastReviewed: MAPPER_NODES_REWRITTEN_REVIEWED,
    affects: ['ai-accelerators'],
  },

  // === IP AND DESIGN SOFTWARE ===
  {
    id: 'eda-us',
    name: 'EDA software (Synopsys, Cadence, Siemens EDA)',
    placement: 'none',
    type: 'IP',
    risk: 'Medium',
    locationNote: 'Not placed on the map: this node groups software vendors. Synopsys is headquartered in Sunnyvale, California, and Cadence in San Jose, California.',
    riskReason: 'Synopsys says China export controls, including a licence requirement imposed on 29 May 2025 and rescinded on 2 July 2025, have negatively affected its business in China.',
    details: 
      'Synopsys describes electronic design automation (EDA) as the software that engineers use to design and test integrated circuits, also known as chips.' +
      '\n\n' +
      'Synopsys, headquartered in Sunnyvale, California, calls itself a global leader in supplying EDA software. Cadence, headquartered in San Jose, California, names Synopsys, Ansys (acquired by Synopsys) and Siemens EDA among its key competitors. It also lists emerging players in China, including Huada Empyrean and Primarius.' +
      '\n\n' +
      'On 29 May 2025 the US Bureau of Industry and Security (BIS) sent Synopsys a letter imposing a licence requirement for EDA software and technology where a party to the transaction is in China. BIS rescinded those restrictions on 2 July 2025. Synopsys also reports standing BIS rules that restrict exports of electronic computer-aided design software specially designed for certain integrated circuits, and control such software for advanced packaging involving multiple chips.',
    impact: 'A chip design flow runs on software from a small group of vendors, and US export rules on that software have changed within months.',
    country: 'Non-geographic',
    // Scores held at this node's previous values so no ranking under the PM03 recording profile moves; the label comes from the content file. Remove this line to score from the label.
    riskProfile: { exposure: 7, substitutability: 8, leadTime: 8, geopolitical: 8 },
    leadTime: 'No lead time is given here.',
    substitutability: 'Not assessed. Cadence lists emerging EDA players in China, and this panel says nothing about whether they could replace the vendors named here.',
    mitigationOptions: ['Ask your chip design suppliers which EDA vendors their flow depends on, and whether export rules could limit their access.'],
    supplierQuestions: ['Which EDA vendor does this design flow use?', 'Do export rules limit where it can run?'],
    signalsToWatch: ['New BIS rules on EDA software; Synopsys’s and Cadence’s next annual reports.'],
    evidence: [
      { label: 'Synopsys, Inc., Form 10-K for fiscal 2025, filed 22 December 2025', url: 'https://www.sec.gov/Archives/edgar/data/883241/000088324125000028/snps-20251031.htm' },
      { label: 'Cadence Design Systems, Inc., Form 10-K for fiscal 2025, filed 19 February 2026', url: 'https://www.sec.gov/Archives/edgar/data/813672/000081367226000016/cdns-20251231.htm' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Medium',
    affects: ['ai-accelerators', 'automotive-mcus', 'industrial-control', 'networking', 'consumer-devices'],
  },
  {
    id: 'gallium-germanium-china',
    name: 'Gallium and germanium (China)',
    placement: 'country',
    type: 'Material',
    risk: 'High',
    locationNote: 'Country level. The figures are for China as a whole, with no single site shown.',
    riskReason: 'The US Geological Survey says China accounted for 99% of worldwide primary low-purity gallium production, in its estimates for 2025.',
    details: 
      'The US Geological Survey’s February 2026 summary, which reports estimates for 2025, says China accounted for 99% of worldwide primary low-purity gallium production. It also says China continued to be the leading global producer and exporter of germanium metal in 2025, and gives no germanium figure.' +
      '\n\n' +
      'The survey says gallium arsenide (GaAs) is used to make compound semiconductor wafers for integrated circuits and optoelectronic devices, and that gallium nitride (GaN) is used to make integrated circuits and optoelectronic devices. Its main US end uses for germanium were fibre optics, infrared optics, semiconductor applications and solar cells, and radiation detectors.' +
      '\n\n' +
      'China introduced export licensing for gallium and germanium in August 2023. It banned all exports of both to the US in December 2024. The survey records that China lifted its gallium ban for one year in November 2025.' +
      '\n\n' +
      'On 24 November 2026 China’s commerce ministry announced that it is suspending a clause of its December 2024 notice. That clause says exports to the US of dual-use items related to gallium, germanium, antimony and superhard materials are in principle not permitted. The suspension runs from 28 November 2026 to 27 January 2027. China’s Export Control Law defines dual-use items as goods, technology and services that have civilian uses and also military uses or can help raise military potential.',
    impact: 'A product that needs gallium or germanium inputs is exposed to Chinese export policy. The suspension runs to 27 January 2027. The sources behind this tool do not say what happens after that date.',
    country: 'China',
    // Scores held at this node's previous values so no ranking under the PM03 recording profile moves; the label comes from the content file. Remove this line to score from the label.
    riskProfile: { exposure: 7, substitutability: 7, leadTime: 7, geopolitical: 9 },
    leadTime: 'The suspension runs to 27 January 2027.',
    substitutability: 'Not assessed. This panel gives no figure for production outside China.',
    mitigationOptions: ['Ask your suppliers where the gallium and germanium in their components come from. Then ask what stock they hold against the suspension ending.'],
    supplierQuestions: ['Does this component contain gallium or germanium?', 'Where was the metal produced?'],
    signalsToWatch: ['Any notice from China’s commerce ministry before 27 January 2027.'],
    evidence: [
      { label: 'US Geological Survey, Mineral Commodity Summaries 2026, February 2026: Gallium', url: 'https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-gallium.pdf' },
      { label: 'US Geological Survey, Mineral Commodity Summaries 2026, February 2026: Germanium', url: 'https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-germanium.pdf' },
      { label: 'Ministry of Commerce of the PRC, Announcement No. 59 of 2026, 24 November 2026', url: 'https://www.mofcom.gov.cn/zwgk/zcfb/art/2026/art_69b3633579184af38198463be8116ebf.html' },
      { label: 'Ministry of Commerce of the PRC, Announcement No. 46 of 2024, 3 December 2024', url: 'https://www.mofcom.gov.cn/zwgk/zcfb/art/2024/art_3d5e990b43424e60828030f58a547b60.html' },
    ],
    panelFooter: true,
    lastReviewed: MAPPER_REMAINING_NODES_REVIEWED,
    confidence: 'Medium',
    affects: ['automotive-mcus', 'industrial-control', 'networking'],
  },
]

// --- Supply Chain Connections ---

export const SUPPLY_CHAIN_CONNECTIONS: SupplyChainConnection[] = [
  // Only links a verified row backs (node-content spec, section 9, plus the TRUMPF edge E-1: L1 to L11,
  // L13, L15, L16). The page shows no connection labels, so each line has to be
  // true as a bare "supplies"; where a date or a plan matters it is in the
  // node's name or panel text. Links with no row were removed, not relabelled,
  // and come back only when a row supports them. Never add an ASML to TSMC
  // line: no verified row backs current EUV supply to TSMC (L14).

  // Wafers, memory and packaging into the designer
  { from: 'tsmc-hsinchu', to: 'nvidia-santaclara', type: 'product', label: 'Wafers' },
  { from: 'samsung-pyeongtaek', to: 'nvidia-santaclara', type: 'product', label: 'Wafers; memory' },
  { from: 'sk-hynix-icheon', to: 'nvidia-santaclara', type: 'product', label: 'Memory' },
  { from: 'micron-hiroshima', to: 'nvidia-santaclara', type: 'product', label: 'Memory' },
  { from: 'tsmc-cowos', to: 'nvidia-santaclara', type: 'packaging', label: 'CoWoS packaging' },
  { from: 'tsmc-arizona', to: 'nvidia-santaclara', type: 'product', label: 'Blackwell wafers, in volume (NVIDIA, as updated 5 August 2026)' },

  // Into TSMC's CoWoS packaging
  { from: 'tsmc-arizona', to: 'tsmc-cowos', type: 'product', label: 'Sent to Taiwan to be packaged (reported April and July 2026)' },
  { from: 'tsmc-hsinchu', to: 'tsmc-cowos', type: 'product', label: 'TSMC’s own packaging' },
  // The HBM node is non-geographic (country "Non-geographic", no coordinates).
  // Keep this link only while that stays true, and never from a named
  // SK hynix, Samsung or Micron node: no row places HBM at those sites.
  { from: 'hbm-korea', to: 'tsmc-cowos', type: 'packaging', label: 'HBM stacks integrated in CoWoS (TSMC)' },

  // Substrates and packaging capacity, announced plans (NVIDIA, 21 October and 17 November 2026)
  { from: 'ibiden', to: 'nvidia-santaclara', type: 'material', label: 'Substrate capacity agreement (announced 21 October 2026)' },
  { from: 'other-nvidia-substrate-makers', to: 'nvidia-santaclara', type: 'material', label: 'Substrate capacity agreements (announced 21 October 2026)' },
  { from: 'amkor-arizona', to: 'nvidia-santaclara', type: 'packaging', label: 'Packaging expansion backed by NVIDIA agreements (announced; NVIDIA, 17 November 2026)' },

  // Equipment
  { from: 'zeiss-oberkochen', to: 'asml-veldhoven', type: 'equipment', label: 'Optics; Zeiss calls its EUV optics a crucial part of ASML’s EUV systems' },
  { from: 'trumpf-germany', to: 'asml-veldhoven', type: 'equipment', label: 'CO2 laser for ASML’s EUV systems (TRUMPF’s statements)' },
  { from: 'asml-veldhoven', to: 'sk-hynix-icheon', type: 'equipment', label: 'High NA EUV system assembled at M16, Icheon (SK hynix, September 2025)' },

  // Second batch (node-content file, 2 December 2026, "Edges the pack supports restoring"; no label text was
  // written, so none is set). Company-level links, drawn to the named site node. Only links that touch none of the
  // four PM03 film nodes are added here: the five that do (Lam to TSMC, TSMC to AMD, Qualcomm and Broadcom, Siltronic
  // to TSMC) wait until after the film, because each would change a film node's panel.
  { from: 'lam-fremont', to: 'samsung-pyeongtaek', type: 'equipment' }, // R1, MR38
  { from: 'lam-fremont', to: 'sk-hynix-icheon', type: 'equipment' }, // R2, MR38
  { from: 'lam-fremont', to: 'micron-hiroshima', type: 'equipment' }, // R3, MR38
  { from: 'samsung-pyeongtaek', to: 'qualcomm-sandiego', type: 'product' }, // R7, MR52
  { from: 'siltronic-germany', to: 'samsung-pyeongtaek', type: 'material' }, // R10, MR30
  { from: 'arm-cambridge', to: 'nvidia-santaclara', type: 'ip' }, // R11, MR49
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

const EUROPE_COUNTRIES = ['Netherlands', 'Germany', 'Ireland', 'UK', 'United Kingdom']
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
    name: 'Taiwan supply interruption',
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
      'trumpf-germany': 9, // director's call, 2 Dec 2026: no sole-supplier statement behind it, unlike ASML and Zeiss
      'tsmc-hsinchu': 6,
      'tsmc-tainan': 6,
      'samsung-pyeongtaek': 5,
      'sk-hynix-icheon': 5,
    },
    responseMoves: ['Identify mature-node fallbacks', 'Track tool delivery exposure in supplier forecasts'],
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
      'jsr-tokyo': 6,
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
