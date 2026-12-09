import { describe, it, expect } from 'vitest'
import { liveVerdict, verdictFor } from './fact-check-verdict'
import { preflightArticle } from './publish-preflight'

/**
 * `overallVerdict` is written once when the run completes; the badge and the
 * publish dialog derive the verdict from the claims instead.
 *
 * Until 6 December 2026 an `applied` claim (its suggested wording inserted by
 * the retired "Insert into article" button) counted as resolved, and the badge
 * counted down as an editor applied suggestions. That treated the tool's wording
 * as the fix; most of it, followed on one Briefing that day, was ruled wrong.
 * `applied` now means "the tool's wording is in the body and nobody has ruled
 * on it", so it never lowers the verdict and is reported on its own.
 */
const claim = (verdict: string, applied?: boolean) => ({ verdict, applied })

describe('verdictFor', () => {
  it('ranks inaccurate above everything', () => {
    expect(verdictFor([claim('accurate'), claim('needs-context'), claim('inaccurate')])).toBe(
      'major-issues',
    )
  })

  it('treats outdated and needs-context as minor', () => {
    expect(verdictFor([claim('accurate'), claim('outdated')])).toBe('minor-issues')
    expect(verdictFor([claim('needs-context')])).toBe('minor-issues')
  })

  it('reports unverifiable only when they are the majority', () => {
    expect(verdictFor([claim('unverifiable'), claim('accurate')])).toBe('clean')
    expect(verdictFor([claim('unverifiable'), claim('unverifiable'), claim('accurate')])).toBe(
      'unverifiable',
    )
  })

  it('is clean with nothing flagged', () => {
    expect(verdictFor([claim('accurate'), claim('accurate')])).toBe('clean')
    expect(verdictFor([])).toBe('clean')
  })
})

describe('liveVerdict', () => {
  it('does not lower the verdict when a suggestion was inserted', () => {
    const live = liveVerdict({
      overallVerdict: 'major-issues',
      claims: [claim('inaccurate', true), claim('needs-context'), claim('accurate')],
    })

    expect(live.verdict).toBe('major-issues')
    expect(live.flags).toBe(2)
    expect(live.inserted).toBe(1)
  })

  it('never reads a fully "applied" report as resolved', () => {
    const live = liveVerdict({
      overallVerdict: 'major-issues',
      claims: [claim('inaccurate', true), claim('needs-context', true), claim('accurate')],
    })

    expect(live.verdict).toBe('major-issues')
    expect(live.inserted).toBe(2)
    expect(live.flags).toBe(2)
  })

  it('leaves an untouched report exactly as the run left it', () => {
    const live = liveVerdict({
      overallVerdict: 'major-issues',
      claims: [claim('inaccurate'), claim('accurate')],
    })

    expect(live.verdict).toBe('major-issues')
    expect(live.flags).toBe(1)
    expect(live.inserted).toBe(0)
  })

  it('counts a claim the tool could not confirm as a flag', () => {
    const live = liveVerdict({ claims: [claim('unverifiable'), claim('accurate')] })
    expect(live.flags).toBe(1)
    expect(live.verdict).toBe('clean')
  })

  it('an accurate claim still counts toward "mostly unverifiable"', () => {
    const live = liveVerdict({
      claims: [claim('unverifiable'), claim('unverifiable'), claim('accurate')],
    })
    expect(live.verdict).toBe('unverifiable')
  })

  it('falls back to the stored verdict when there are no claims, and says so', () => {
    const live = liveVerdict({ overallVerdict: 'major-issues', claims: null })
    expect(live.verdict).toBe('major-issues')
    expect(live.derived).toBe(false)
    expect(live.inserted).toBe(0)
  })
})

describe('the publish dialog follows the same arithmetic', () => {
  const doc = (claims: ReturnType<typeof claim>[], overallVerdict = 'major-issues') => ({
    contentType: 'signal',
    citations: [{ url: 'https://example.org' }],
    body: [{ _type: 'block', _key: 'a', children: [{ text: 'Finished prose.' }] }],
    factCheck: { status: 'completed', overallVerdict, claims },
  })

  it('reads the flags as flags to rule on, not issues to apply fixes to', () => {
    const issues = preflightArticle(doc([claim('inaccurate'), claim('accurate')]))
    const found = issues.find((i) => i.id === 'fact-check-major-issues')
    expect(found?.title).toBe('The Studio check flagged a claim as possibly inaccurate')
    expect(found?.detail).toMatch(/second opinion/)
    expect(found?.detail).toMatch(/fact-checker/)
    expect(found?.detail).not.toMatch(/apply the suggested/i)
  })

  it('keeps the adverse warning when the inaccurate claim was "applied"', () => {
    const issues = preflightArticle(doc([claim('inaccurate', true), claim('accurate')]))
    expect(issues.find((i) => i.id === 'fact-check-major-issues')).toBeDefined()
  })

  it('warns that tool wording is in the text, whatever the verdict', () => {
    // A needs-context suggestion inserted on a minor-issues report: the old
    // countdown called this "1 revision applied". It is the tool's wording in
    // the body, unruled.
    const issues = preflightArticle(
      doc([claim('needs-context', true), claim('accurate')], 'minor-issues'),
    )
    const warned = issues.find((i) => i.id === 'fact-check-tool-wording-in-text')
    expect(warned?.severity).toBe('warning')
    expect(warned?.title).toBe('1 passage may carry wording inserted from a Studio fact-check suggestion')
    expect(warned?.detail).toMatch(/Nobody has ruled on that wording/)
  })

  it('counts every inserted passage', () => {
    const issues = preflightArticle(
      doc([claim('inaccurate', true), claim('needs-context', true), claim('outdated', true)]),
    )
    expect(issues.find((i) => i.id === 'fact-check-tool-wording-in-text')?.title).toBe(
      '3 passages may carry wording inserted from Studio fact-check suggestions',
    )
  })

  it('no longer has the countdown messages', () => {
    const issues = preflightArticle(doc([claim('inaccurate', true)]))
    const ids = issues.map((i) => i.id)
    expect(ids).not.toContain('fact-check-stale')
    expect(ids).not.toContain('fact-check-corrected-not-rechecked')
    for (const issue of issues) {
      expect(`${issue.title} ${issue.detail}`).not.toMatch(/revisions? applied|addressed/i)
    }
  })

  it('fails closed when an adverse verdict has no claims to explain it', () => {
    const issues = preflightArticle({
      contentType: 'signal',
      citations: [{ url: 'https://example.org' }],
      body: [{ _type: 'block', _key: 'a', children: [{ text: 'Finished prose.' }] }],
      factCheck: { status: 'completed', overallVerdict: 'major-issues' },
    })
    expect(issues.find((i) => i.id === 'fact-check-major-issues')).toBeDefined()
  })
})

describe('the real 2026-08-23 shape no longer falls between branches', () => {
  /**
   * Twelve claims, one `inaccurate` whose suggestion was applied, three
   * `needs-context`. The old arithmetic dropped the verdict to minor-issues and
   * needed a special branch to say anything. Now the verdict stays major and the
   * inserted wording is reported separately.
   */
  const realShape = {
    contentType: 'signal',
    citations: [{ url: 'https://example.org' }],
    body: [{ _type: 'block', _key: 'a', children: [{ text: 'Finished prose.' }] }],
    factCheck: {
      status: 'completed',
      overallVerdict: 'major-issues',
      claims: [
        { verdict: 'accurate' },
        { verdict: 'accurate' },
        { verdict: 'accurate' },
        { verdict: 'inaccurate', applied: true },
        { verdict: 'needs-context' },
        { verdict: 'needs-context' },
        { verdict: 'needs-context' },
        { verdict: 'unverifiable' },
        { verdict: 'unverifiable' },
        { verdict: 'unverifiable' },
        { verdict: 'unverifiable' },
        { verdict: 'unverifiable' },
      ],
    },
  }

  it('reports both the adverse flag and the inserted wording', () => {
    expect(liveVerdict(realShape.factCheck).verdict).toBe('major-issues')
    const ids = preflightArticle(realShape).map((i) => i.id)
    expect(ids).toContain('fact-check-major-issues')
    expect(ids).toContain('fact-check-tool-wording-in-text')
  })
})
