import { describe, expect, it } from 'vitest'
import { buildWorkingMap } from './engine'
import { EXAMPLES } from './content/examples'
import { escapeMarkdown, headlineFor, workingMapMarkdown } from './markdown'
import { MAP_PACK_VERSION } from './content/version'

const opts = { date: '2026-12-06', siteUrl: 'https://siliconandstone.com' }
const maker = EXAMPLES.find((e) => e.id === 'parts-maker')!.answers

describe('Markdown export', () => {
  it('carries the version, the date, the first-draft line and the not-legal-advice line', () => {
    const md = workingMapMarkdown(buildWorkingMap(maker), { jobs: {}, thingKeepers: {} }, opts)
    expect(md).toContain(`Version: ${MAP_PACK_VERSION}`)
    expect(md).toContain('Date: 2026-12-06')
    expect(md).toContain('This is a first draft.')
    expect(md).toContain('It is not legal advice.')
    expect(md).toContain('https://siliconandstone.com/tools/working-map-starter')
  })

  it('writes every link as a sentence and the AI Work Sheet as a table', () => {
    const r = buildWorkingMap(maker)
    const md = workingMapMarkdown(r, { jobs: {}, thingKeepers: {} }, opts)
    for (const l of r.links) expect(md).toContain(`- ${l.sentence}`)
    expect(md).toMatch(/\| Job \| Doing now, or would like \|/)
    for (const j of r.jobs) expect(md).toContain(`| ${j.job.label} |`)
    expect(md).toContain(headlineFor(r))
  })

  it('shows the J2 note with an absolute link to the Compliance Checker', () => {
    const md = workingMapMarkdown(buildWorkingMap(maker), { jobs: {}, thingKeepers: {} }, opts)
    expect(md).toMatch(/Help choose between people.*AI Act may treat this job as high-risk.*https:\/\/siliconandstone\.com\/tools\/compliance-checker/)
  })

  it('includes what the visitor typed, escaped so it cannot break the table or add markup', () => {
    const typed = 'Our | tool\n# heading [link](http://x) *bold*'
    const md = workingMapMarkdown(
      buildWorkingMap({ ...maker, ownQuestion: '<script>alert(1)</script> | ok' }),
      { jobs: { draft: { tool: typed, switchIf: 'the price changes sharply', keeper: 'Sam' } }, thingKeepers: { customer: 'Priya' } },
      opts,
    )
    const draftRow = md.split('\n').find((l) => l.startsWith('| Draft emails'))!
    // Eight columns: nine unescaped pipes.
    expect(draftRow.match(/(?<!\\)\|/g)).toHaveLength(9)
    expect(draftRow).toContain('Our \\| tool \\# heading \\[link\\]\\(http://x\\) \\*bold\\*')
    expect(draftRow).toContain('Sam')
    expect(md).toContain('\\<script\\>alert\\(1\\)\\</script\\> \\| ok')
    expect(md).not.toContain('<script>')
    expect(md).toMatch(/\| Customer( \\\*)? \| .* \| Priya \|/)
  })

  it('leaves a blank line for keepers and pencil columns nobody filled in', () => {
    const md = workingMapMarkdown(buildWorkingMap(maker), { jobs: {}, thingKeepers: {} }, opts)
    expect(md).toContain('\\_\\_\\_\\_\\_\\_\\_\\_')
  })

  it('is the same for the same inputs', () => {
    const a = workingMapMarkdown(buildWorkingMap(maker), { jobs: {}, thingKeepers: {} }, opts)
    const b = workingMapMarkdown(buildWorkingMap(structuredClone(maker)), { jobs: {}, thingKeepers: {} }, opts)
    expect(a).toBe(b)
  })

  it('escapeMarkdown folds line breaks and escapes control characters', () => {
    expect(escapeMarkdown('a\nb')).toBe('a b')
    expect(escapeMarkdown('- list')).toBe('\\- list')
    expect(escapeMarkdown('a|b')).toBe('a\\|b')
  })
})
