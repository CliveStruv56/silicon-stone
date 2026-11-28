import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname, resolve } from 'node:path'

/**
 * The scaffolding guard has to sit in front of every article write in the
 * repo, or a write path that skips Studio publishes furniture straight to
 * readers (two live articles had it on 27 November 2026).
 *
 * Source assertions, like sync-publish-safety.test.ts, because the write is a
 * network call to the real dataset and there is no seam to exercise without
 * writing to it. If the code is restructured these should fail and be
 * rewritten, not deleted.
 */

const ROOT = resolve(dirname(new URL(import.meta.url).pathname), '../..')
const read = (p: string) => readFileSync(join(ROOT, p), 'utf8')

/** Comments out, so an assertion cannot match its own rationale. */
function codeOnly(src: string): string {
  return src.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '')
}

function guardPrecedesWrite(src: string): void {
  const code = codeOnly(src)
  const guard = code.indexOf('assertNoScaffolding(')
  const write = code.indexOf('.createOrReplace(')
  expect(guard, 'assertNoScaffolding is not called').toBeGreaterThan(-1)
  expect(write, 'createOrReplace moved').toBeGreaterThan(-1)
  expect(guard, 'the guard must run before the write').toBeLessThan(write)
}

describe('every article write runs the scaffolding guard first', () => {
  it('createArticleInSanity (/create, /import, Sync button, local-draft save)', () => {
    const src = read('src/lib/sanity.ts')
    const fn = src.slice(src.indexOf('export async function createArticleInSanity'))
    guardPrecedesWrite(fn.slice(0, fn.indexOf('\n}\n')))
  })

  it('scripts/sync-content.ts', () => {
    guardPrecedesWrite(read('scripts/sync-content.ts'))
  })

  it('both strip the furniture into its own fields rather than the body', () => {
    expect(codeOnly(read('src/lib/sanity.ts'))).toMatch(/doc\.subjectLine = subjectLine/)
    expect(codeOnly(read('scripts/sync-content.ts'))).toMatch(/subjectLine: article\.subjectLine/)
  })
})
