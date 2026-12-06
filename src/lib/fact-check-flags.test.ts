import { describe, it, expect, vi, beforeEach } from 'vitest'

/**
 * The property (6 December 2026): a Studio suggestion never changes article
 * text or the Sources list until a human has had it ruled on, and the tool's
 * output reads as flags to review, not fixes to apply.
 *
 * This runs the real `runFactCheck` with fake Claude, Exa and Sanity (nothing
 * leaves the process) on the failure modes seen on the Working Map Briefing
 * that day: a figure called wrong from a rounded abstract, a release date
 * called wrong from third-party sites, and a model that still writes proposed
 * article wording. Prompt wording is checked too, but prompts only reduce
 * these failures; the stored report and the absence of any write path are
 * what hold the property.
 */

vi.mock('server-only', () => ({}))
vi.mock('@/lib/anthropic', () => ({ CLAUDE_MODEL: 'fixture-model', callClaude: vi.fn() }))
vi.mock('@/lib/exa', () => ({ searchExa: vi.fn() }))
vi.mock('@/lib/embeddings', () => ({ extractArticleText: () => 'fixture article text' }))

const store = vi.hoisted(() => ({
  docs: new Map<string, Record<string, unknown>>(),
  patches: [] as { id: string; ops: [string, ...unknown[]][] }[],
}))

vi.mock('@/lib/sanity', () => ({
  writeClient: {
    fetch: async (_query: string, params: { id: string }) => {
      const doc = store.docs.get(params.id)
      return doc ? structuredClone(doc) : null
    },
    patch: (id: string) => {
      const ops: [string, ...unknown[]][] = []
      const record =
        (name: string) =>
        (...args: unknown[]) => {
          ops.push([name, ...args])
          return builder
        }
      const builder = {
        set: record('set'),
        setIfMissing: record('setIfMissing'),
        append: record('append'),
        insert: record('insert'),
        unset: record('unset'),
        commit: async () => {
          store.patches.push({ id, ops })
          const doc = store.docs.get(id)!
          for (const [name, a] of ops) if (name === 'set') Object.assign(doc, a)
          return doc
        },
      }
      return builder
    },
  },
}))

import { callClaude } from '@/lib/anthropic'
import { searchExa } from '@/lib/exa'
import { runFactCheck } from '@/lib/fact-check'

const EXTRACTION = `===CLAIM===
CLAIM: A follow-up report found overall accuracy of 72.55% and 19.44% wrong.
LOCATION: Overall accuracy rose to 72.55%.
ORIGINAL: Overall accuracy rose to 72.55%.
QUERY: q-paper
===CLAIM===
CLAIM: Microsoft announced Fabric IQ generally available on 2 June 2026.
LOCATION: Fabric IQ generally available
ORIGINAL: Microsoft announced Fabric IQ generally available on 2 June 2026, at its Build event.
QUERY: q-fabric
===CLAIM===
CLAIM: The regulator fined the operator in 2025.
LOCATION: fined the operator
ORIGINAL: The regulator fined the operator in 2025.
QUERY: q-fine`

const PROPOSED = 'Overall accuracy rose to approximately 72%, with approximately 20% wrong.'

// Claim 0: "inaccurate" from the abstract only, with a REVISION line the
// prompt no longer asks for. Claim 1: "needs-context" from secondary sites.
// Claim 2: "inaccurate" on a primary source, which may stand.
const VERIFICATION = `===RESULT===
INDEX: 0
VERDICT: inaccurate
CONFIDENCE: high
BASIS: abstract-only
EVIDENCE: The abstract says 72% and an error rate of 20%.
SOURCE: https://arxiv.example/abs/2405.11706
REVISION: ${PROPOSED}
ISSUE: The tool thinks the paper gives 72% and 20%, not 72.55% and 19.44%.
===RESULT===
INDEX: 1
VERDICT: needs-context
CONFIDENCE: medium
BASIS: secondary
EVIDENCE: A news site and a LinkedIn post say the ontology item was still in preview.
SOURCE: https://news.example/fabric
ISSUE: The tool thinks the preview status of the ontology item could be mentioned.
===RESULT===
INDEX: 2
VERDICT: inaccurate
CONFIDENCE: high
BASIS: primary
EVIDENCE: The regulator's own notice dates the fine to 2024.
SOURCE: https://regulator.example/notice
ISSUE: The tool thinks the year is 2024.`

const EVIDENCE: Record<string, { title: string; url: string; text: string }[]> = {
  'q-paper': [{ title: 'Abstract', url: 'https://arxiv.example/abs/2405.11706', text: '72% … 20%.' }],
  'q-fabric': [{ title: 'Coverage', url: 'https://news.example/fabric', text: 'Ontology in preview.' }],
  'q-fine': [{ title: 'Notice', url: 'https://regulator.example/notice', text: 'Fined in 2024.' }],
}

const ID = 'drafts.working-map'

type StoredClaim = Record<string, unknown>

async function run(verification = VERIFICATION) {
  vi.mocked(callClaude).mockImplementation(async (system: string) =>
    system.includes('You extract') ? EXTRACTION : verification,
  )
  store.docs.set(ID, {
    _id: ID,
    _type: 'article',
    title: 'Working Map',
    body: [{ _type: 'block', _key: 'b', children: [{ text: 'Overall accuracy rose to 72.55%.' }] }],
  })
  await runFactCheck(ID, '2026-12-06T17:18:46.000Z')
  const doc = store.docs.get(ID)!
  return doc.factCheck as { status: string; summary: string; claims: StoredClaim[] }
}

beforeEach(() => {
  store.docs.clear()
  store.patches.length = 0
  vi.mocked(searchExa).mockImplementation(
    async (query: string) => (EVIDENCE[query] ?? []).map((e) => ({ ...e })) as never,
  )
})

describe('the run writes flags, never fixes', () => {
  it('completes, so these checks are not passing on a failed run', async () => {
    expect((await run()).status).toBe('completed')
  })

  it('sends one patch, and it sets only the report', async () => {
    await run()
    expect(store.patches).toHaveLength(1)
    expect(store.patches[0].ops).toHaveLength(1)
    const [name, payload] = store.patches[0].ops[0]
    expect(name).toBe('set')
    expect(Object.keys(payload as object)).toEqual(['factCheck'])
  })

  it('leaves the body exactly as it was', async () => {
    await run()
    expect(store.docs.get(ID)!.body).toEqual([
      { _type: 'block', _key: 'b', children: [{ text: 'Overall accuracy rose to 72.55%.' }] },
    ])
  })

  it('stores no proposed article wording, even when the model writes some', async () => {
    const report = await run()
    expect(JSON.stringify(report)).not.toContain(PROPOSED)
    for (const claim of report.claims) expect(claim).not.toHaveProperty('suggestedRevision')
  })

  it('keeps the reviewer note, as a note', async () => {
    const [paper] = (await run()).claims
    expect(paper.issue).toBe('The tool thinks the paper gives 72% and 20%, not 72.55% and 19.44%.')
  })

  it('says in the summary that the flags go to the fact-checker', async () => {
    const { summary } = await run()
    expect(summary).toMatch(/fact-checker/)
    expect(summary).not.toMatch(/apply suggested revisions/i)
  })
})

describe('an adverse verdict needs a primary source', () => {
  it('holds back "inaccurate" read from an abstract, and keeps what the tool thought', async () => {
    const [paper] = (await run()).claims
    expect(paper.verdict).toBe('unverifiable')
    expect(paper.confidence).toBe('low')
    expect(paper.sourceBasis).toBe('abstract-only')
    expect(paper.heldBackFrom).toBe('inaccurate')
  })

  it('records the basis of a secondary-source flag and leaves needs-context as a flag', async () => {
    const [, fabric] = (await run()).claims
    expect(fabric.verdict).toBe('needs-context')
    expect(fabric.sourceBasis).toBe('secondary')
    expect(fabric).not.toHaveProperty('heldBackFrom')
  })

  it('lets "inaccurate" stand on a primary source', async () => {
    const [, , fine] = (await run()).claims
    expect(fine.verdict).toBe('inaccurate')
    expect(fine.sourceBasis).toBe('primary')
  })

  it('fails closed when the model leaves out BASIS', async () => {
    const [, , fine] = (await run(VERIFICATION.replace('BASIS: primary\n', ''))).claims
    expect(fine.verdict).toBe('unverifiable')
    expect(fine.heldBackFrom).toBe('inaccurate')
    expect(fine).not.toHaveProperty('sourceBasis')
  })
})

describe('the verifier prompt carries the 6 December rules', () => {
  async function verifierPrompt() {
    await run()
    const calls = vi.mocked(callClaude).mock.calls.map(([system]) => system as string)
    const prompt = calls.find((s) => !s.includes('You extract'))
    expect(prompt).toBeDefined()
    return prompt!
  }

  it('frames the output as flags for a human fact-checker', async () => {
    const p = await verifierPrompt()
    expect(p).toMatch(/FLAGS for a human fact-checker/)
    expect(p).toMatch(/never write replacement wording/)
    expect(p).not.toMatch(/^REVISION:/m)
  })

  it('warns that excerpts are usually abstracts, which round figures', async () => {
    const p = await verifierPrompt()
    expect(p).toMatch(/normally the abstract, not the body/)
    expect(p).toMatch(/Never flag a precise figure as wrong/)
  })

  it('ranks primary over secondary sources, social posts included', async () => {
    const p = await verifierPrompt()
    expect(p).toMatch(/Prefer PRIMARY sources/)
    expect(p).toMatch(/social media posts/)
    expect(p).toMatch(/never grounds on their own for calling a claim wrong/)
  })

  it('attributes a statement only to the organisation whose own source says it', async () => {
    expect(await verifierPrompt()).toMatch(/Attribute a statement only to the organisation whose own source says it/)
  })

  it('asks for the source basis on every claim', async () => {
    expect(await verifierPrompt()).toMatch(/^BASIS: primary \| secondary \| abstract-only \| none/m)
  })
})
