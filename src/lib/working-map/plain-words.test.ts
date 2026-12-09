/**
 * Plain words on the main path (build specification v0.2, sections 2 and 10).
 *
 * Every string a visitor can read lives in `content/`, so this test walks
 * every string there, plus the Markdown export for a sweep of answers, and
 * fails the build on:
 *   - a banned word (the specification's list, plus a few plain-language extras)
 *   - a sentence over 25 words
 *   - any AI product, model or vendor named
 *   - the old names ("Business Map", "the Mapper")
 *   - "job" used for field work in the Field service pack
 * There is no technical drawer in phase 1, so nothing is exempt.
 */
import { describe, expect, it } from 'vitest'
import { PACK_CONTENT } from './content'
import { SECTOR_PACKS } from './content/sectors'
import { EXAMPLES } from './content/examples'
import { buildWorkingMap, EMPTY_ANSWERS, offeredJobs, offeredQuestions } from './engine'
import { workingMapMarkdown } from './markdown'
import type { Answers, SectorId } from './types'

/** The specification's banned list (section 2). */
export const BANNED = [
  'ontology', 'schema', 'entity', 'semantic', 'taxonomy', 'graph', 'LinkML', 'RDF', 'YAML', 'JSON', 'MCP', 'RAG',
  'API', 'LLM', 'vector', 'metadata', 'orchestration', 'governance', 'stakeholder',
]
/** The "Not" column of the specification's vocabulary that is never ordinary English. */
const PLAIN_EXTRAS = [
  'knowledge graph', 'semantic layer', 'object type', 'use case', 'workflow', 'competency question', 'routing table',
  'data owner', 'steward', 'portability', 'model-agnostic', 'agnostic', 'lock-in', 'foundation model', 'attribute',
  'relationship', 'agentic',
  // House banned words (brand-voice check, 6 December 2026; Clive ruled on "easily" on 8 December 2026).
  'easy',
  'easily',
  'easier',
  // Not plain on the main path: the download is "a text file" (brand-voice check, 6 December 2026).
  'Markdown',
]
/**
 * Clive, 6 December 2026: no Ossie export, no gist mapping, and the tool must
 * not say a map can be loaded into any AI or ontology product. None of these
 * may appear in anything a visitor reads.
 */
const NOT_MENTIONED = ['Ossie', 'gist', 'Auto Ontology', 'Ontology Playground', 'Fabric']
/** AI products, models and vendors. Word-bounded, case-insensitive. */
export const AI_NAMES = [
  'OpenAI', 'ChatGPT', 'GPT', 'Claude', 'Anthropic', 'Gemini', 'Bard', 'Google', 'DeepMind', 'Copilot', 'Microsoft',
  'Azure', 'Llama', 'Meta', 'Mistral', 'Perplexity', 'DeepSeek', 'Grok', 'xAI', 'Cohere', 'Bedrock', 'Amazon', 'AWS',
  'Watson', 'IBM', 'Einstein', 'Salesforce', 'Qwen', 'Alibaba', 'Midjourney', 'Hugging Face', 'Nvidia', 'Apple Intelligence',
  'Siri', 'Alexa', 'Jasper', 'Notion AI',
]

const wordRe = (w: string) => new RegExp(`(^|[^A-Za-z])${w.replace(/[-]/g, '[- ]')}(s|es)?(?=$|[^A-Za-z])`, 'i')
const BANNED_RES = [...BANNED, ...PLAIN_EXTRAS].map((w) => [w, wordRe(w)] as const)
const NAME_RES = [...AI_NAMES, ...NOT_MENTIONED].map((w) => [w, wordRe(w)] as const)
/** Internal rule ids (S1, J2, F6 ...) must never reach a visitor. */
const RULE_ID_RE = /(^|[^A-Za-z0-9])[SJF][1-9](?![0-9])/

function collectStrings(value: unknown, path: string, out: [string, string][]) {
  if (typeof value === 'string') out.push([path, value])
  else if (Array.isArray(value)) value.forEach((v, i) => collectStrings(v, `${path}[${i}]`, out))
  else if (value && typeof value === 'object') {
    for (const [k, v] of Object.entries(value)) collectStrings(v, `${path}.${k}`, out)
  }
}

const contentStrings: [string, string][] = []
collectStrings(PACK_CONTENT, 'content', contentStrings)

/** Paths whose strings are identifiers or addresses, never read as prose. */
const isIdentifier = (path: string, s: string) =>
  /\.(id|href|rule)$/.test(path) || /\.(things|crosses|needsThings|trimOrder|questions)\[\d+\]$/.test(path) ||
  /^\/[a-z0-9/-]*$/.test(s) || /\.jobs\.[\w-]+$/.test(path) ||
  // A worked example's answers are option ids (for example "easily"), saved and compared, never shown; the shown text is the option label.
  /^content\.examples\.EXAMPLES\[\d+\]\.answers\.\w+(\[\d+\])?$/.test(path)

const sentences = (s: string) =>
  s
    .split(/(?<=[.!?…])\s+|\n+/)
    .map((x) => x.trim())
    .filter(Boolean)

/** A sweep of answers wide enough to render every phrase, note and move. */
function sweep(): Answers[] {
  const out: Answers[] = EXAMPLES.map((e) => e.answers)
  const sectors: SectorId[] = ['making_things', 'professional_services', 'field_service', 'something_else']
  for (const sector of sectors) {
    const jobs = Object.fromEntries(offeredJobs({ sector }).map((j) => [j.id, 'doing_now' as const]))
    const questions = offeredQuestions({ sector }).map((q) => q.id).slice(0, 5)
    for (const switchAnswer of ['rely_on_it', 'little_ai'] as const) {
      out.push({
        ...EMPTY_ANSWERS,
        sector,
        size: 'under_50',
        offer: ['physical', 'software', 'services', 'subscriptions'],
        where: ['uk', 'eu', 'us', 'elsewhere'],
        questions,
        ownQuestion: 'Which of our sites cost us most to look after?',
        suppliers: 'could_not',
        jobs,
        switch: switchAnswer,
      })
    }
  }
  return out
}

const markdownOutputs = sweep().map((a) =>
  workingMapMarkdown(buildWorkingMap(a), { jobs: {}, thingKeepers: {} }, { date: '2026-12-06', siteUrl: 'https://siliconandstone.com' }),
)

describe('plain words on the main path', () => {
  it('collects a meaningful number of strings (the walk has not gone blind)', () => {
    expect(contentStrings.length).toBeGreaterThan(300)
    expect(contentStrings.some(([, s]) => s === 'A customer places orders.')).toBe(true)
  })

  it('uses no banned word in any content string', () => {
    const hits: string[] = []
    for (const [path, s] of contentStrings) {
      if (isIdentifier(path, s)) continue
      for (const [w, re] of BANNED_RES) if (re.test(s)) hits.push(`${path}: "${w}" in "${s}"`)
    }
    expect(hits).toEqual([])
  })

  it('uses no banned word in any Markdown export', () => {
    const hits: string[] = []
    for (const md of markdownOutputs) {
      const prose = md.replace(/https?:\/\/\S+/g, '')
      for (const [w, re] of BANNED_RES) if (re.test(prose)) hits.push(w)
    }
    expect(hits).toEqual([])
  })

  it('keeps every sentence to 25 words or fewer', () => {
    const long: string[] = []
    const check = (where: string, s: string) => {
      for (const sentence of sentences(s)) {
        const words = sentence.split(/\s+/).filter((w) => /[A-Za-z0-9]/.test(w))
        if (words.length > 25) long.push(`${where}: ${words.length} words: ${sentence}`)
      }
    }
    for (const [path, s] of contentStrings) if (!isIdentifier(path, s)) check(path, s)
    // Generated sentences: first moves with a job filled in, and the AI "works on" link.
    for (const a of sweep()) {
      const r = buildWorkingMap(a)
      for (const m of r.firstMoves) check(`move ${m.rule}`, `${m.text} ${m.reason}`)
      for (const l of r.links) check(`link ${l.id}`, l.sentence)
    }
    expect(long).toEqual([])
  })

  it('names no AI product, model or vendor anywhere', () => {
    const hits: string[] = []
    for (const [path, s] of contentStrings) {
      if (isIdentifier(path, s)) continue
      for (const [w, re] of NAME_RES) if (re.test(s)) hits.push(`${path}: ${w}`)
    }
    for (const md of markdownOutputs) for (const [w, re] of NAME_RES) if (re.test(md.replace(/https?:\/\/\S+/g, ''))) hits.push(`markdown: ${w}`)
    expect(hits).toEqual([])
  })

  it('shows no internal rule id (S1, J2 ...) in any Markdown export', () => {
    const hits = markdownOutputs.flatMap((md) => md.replace(/https?:\/\/\S+/g, '').split('\n').filter((l) => RULE_ID_RE.test(l)))
    expect(hits).toEqual([])
  })

  it('uses curly quotes and apostrophes, never straight ones, in any content string', () => {
    const hits = contentStrings.filter(([path, s]) => !isIdentifier(path, s) && /['"]/.test(s)).map(([p, s]) => `${p}: ${s}`)
    expect(hits).toEqual([])
  })

  it('uses the tool\'s name, never the old ones', () => {
    const hits = contentStrings.filter(([, s]) => /\bBusiness Map\b|\bthe Mapper\b/i.test(s)).map(([p]) => p)
    expect(hits).toEqual([])
  })

  it('never uses "job" for field work in the Field service pack', () => {
    const pack = SECTOR_PACKS.find((p) => p.id === 'field_service')!
    const strings: [string, string][] = []
    collectStrings({ things: pack.things, links: pack.links, questions: pack.questions }, 'field', strings)
    // The pack's three AI jobs: every visitor-facing field except its id.
    for (const job of pack.jobs) {
      collectStrings({ label: job.label, shortLabel: job.shortLabel, example: job.example, humanCheck: job.humanCheck }, `field.${job.id}`, strings)
    }
    expect(strings.length).toBeGreaterThan(40)
    expect(strings.filter(([, s]) => /\bjobs?\b|job sheet/i.test(s))).toEqual([])
  })

  it('says it is a first draft on every result', () => {
    for (const md of markdownOutputs) expect(md).toMatch(/This is a first draft\./)
  })

  // Mutation check of the guards themselves: each must catch a planted word.
  it('the guards catch a planted banned word, a long sentence and a product name', () => {
    expect(BANNED_RES.some(([, re]) => re.test('Your knowledge graph is ready.'))).toBe(true)
    expect(BANNED_RES.some(([, re]) => re.test('See the API docs.'))).toBe(true)
    expect(BANNED_RES.some(([, re]) => re.test('A paragraph about photographs.'))).toBe(false)
    expect(NAME_RES.some(([, re]) => re.test('Works best with ChatGPT.'))).toBe(true)
    expect(NAME_RES.some(([, re]) => re.test('Metadata is not a vendor.'))).toBe(false)
    expect(NAME_RES.some(([, re]) => re.test('Load it into Auto Ontology.'))).toBe(true)
    expect(BANNED_RES.some(([, re]) => re.test('It is easy to use.'))).toBe(true)
    expect(BANNED_RES.some(([, re]) => re.test('You could switch easily.'))).toBe(true)
    expect(BANNED_RES.some(([, re]) => re.test('Made easier.'))).toBe(true)
    expect(BANNED_RES.some(([, re]) => re.test('Download as Markdown'))).toBe(true)
    expect(RULE_ID_RE.test('Rules that applied: S1, J2')).toBe(true)
    expect(RULE_ID_RE.test('Supplier, Job 1 of 3, A4 paper')).toBe(false)
    const long = Array.from({ length: 26 }, () => 'word').join(' ') + '.'
    expect(sentences(long)[0].split(/\s+/).length).toBe(26)
  })
})
