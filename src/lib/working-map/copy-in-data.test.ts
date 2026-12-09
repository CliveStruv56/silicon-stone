/**
 * All visitor-facing text for the Working Map Starter lives in
 * `src/lib/working-map/content/`, so it can be fact-checked and corrected
 * without touching logic. This test parses the tool's components and route
 * files and fails on any text written into the markup itself: a JSX text node
 * with a letter in it, or a literal string in an attribute a visitor can read.
 */
import fs from 'node:fs'
import path from 'node:path'
import ts from 'typescript'
import { describe, expect, it } from 'vitest'

const FILES = [
  'src/components/tools/working-map/WorkingMapStarter.tsx',
  'src/components/tools/working-map/QuestionScreens.tsx',
  'src/components/tools/working-map/WorkingMapResult.tsx',
  'src/app/(website)/tools/working-map-starter/page.tsx',
  'src/app/(website)/tools/working-map-starter/layout.tsx',
]
const VISIBLE_ATTRIBUTES = new Set(['aria-label', 'placeholder', 'title', 'alt', 'label', 'value', 'aria-description'])

function literalText(file: string, source: string): string[] {
  const sf = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX)
  const found: string[] = []
  const visit = (node: ts.Node) => {
    if (ts.isJsxText(node) && /[A-Za-z]/.test(node.getText())) found.push(`text: ${node.getText().trim()}`)
    if (
      ts.isJsxAttribute(node) &&
      VISIBLE_ATTRIBUTES.has(node.name.getText()) &&
      node.initializer &&
      ts.isStringLiteral(node.initializer) &&
      /[A-Za-z]/.test(node.initializer.text)
    ) {
      found.push(`${node.name.getText()}="${node.initializer.text}"`)
    }
    ts.forEachChild(node, visit)
  }
  visit(sf)
  return found
}

describe('Working Map Starter copy lives in data', () => {
  it('has no visitor-facing text written into its components', () => {
    const hits = FILES.flatMap((f) => literalText(f, fs.readFileSync(path.resolve(f), 'utf8')).map((h) => `${f}: ${h}`))
    expect(hits).toEqual([])
  })

  it('the check bites on planted text', () => {
    expect(literalText('x.tsx', 'const a = <p>Hello there</p>')).toHaveLength(1)
    expect(literalText('x.tsx', 'const a = <input placeholder="Type here" />')).toHaveLength(1)
    expect(literalText('x.tsx', 'const a = <p>{copy.hello}</p>')).toHaveLength(0)
  })
})
