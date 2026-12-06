import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, it, expect, vi } from 'vitest'

/**
 * The report-level panel (6 December 2026): a standing line saying the report
 * is flags from an automated second opinion, and "Copy flags for the
 * fact-checker". The copy is the only clipboard access in the Fact Check tab,
 * and it copies the export formatter's hand-off, never a claim's wording.
 */

vi.mock('sanity', () => ({
  useFormValue: (p: string[]) => (p[0] === '_id' ? 'drafts.x' : p[0] === 'title' ? 'T' : undefined),
  useDocumentOperation: () => {
    throw new Error('FactCheckReportInput must not use useDocumentOperation')
  },
}))

async function render(value: unknown) {
  const { FactCheckReportInput } = await import('./FactCheckReportInput')
  const props = { value, renderDefault: () => createElement('div', null, 'default fields') }
  const { ThemeProvider } = await import('@sanity/ui')
  const { buildTheme } = await import('@sanity/ui/theme')
  return renderToStaticMarkup(
    createElement(ThemeProvider, { theme: buildTheme() }, createElement(FactCheckReportInput, props as never)),
  )
}

describe('fact-check report panel', () => {
  it('says what the report is, above the report', async () => {
    const html = await render({ status: 'completed', claims: [{ verdict: 'needs-context' }] })
    expect(html).toMatch(/flags to review, not fixes to apply/)
    expect(html).toMatch(/automated second opinion, not findings/)
    expect(html.indexOf('second opinion')).toBeLessThan(html.indexOf('default fields'))
  })

  it('offers the whole-report copy when there are claims, and only then', async () => {
    expect(await render({ status: 'completed', claims: [{ verdict: 'accurate' }] })).toMatch(
      /Copy flags for the fact-checker/,
    )
    expect(await render({ status: 'running' })).not.toMatch(/Copy flags for the fact-checker/)
  })

  it('in code: writes nothing to the document, copies only the formatter output', () => {
    const src = readFileSync(path.join(__dirname, 'FactCheckReportInput.tsx'), 'utf8')
    expect(src).not.toMatch(/useDocumentOperation|useClient|\.patch\b|onChange\(|PatchEvent|set\(/)
    expect(src).not.toMatch(/suggestedRevision|issue\b|originalText/)
    const writes = src.match(/clipboard\.writeText\(([^)]*)\)/g) ?? []
    expect(writes).toEqual(['clipboard.writeText(out)'])
    expect(src).toMatch(/const out = formatFlagsForFactChecker\(/)
  })
})
