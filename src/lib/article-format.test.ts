import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { readFileSync } from 'node:fs'
import path from 'node:path'
import { describe, expect, it } from 'vitest'
import {
  ARTICLE_FORMATS,
  ARTICLE_FORMAT_LABELS,
  deriveArticleFormat,
  getFormatParam,
  hasFormatFields,
  withFormatFields,
  type ArticleFormatFields,
} from './article-format'
import { getFormatParam as feedGetFormatParam } from '@/app/(website)/intelligence/filters'
import { FeedBadge } from '@/app/(website)/intelligence/FeedBadge'

describe('deriveArticleFormat', () => {
  it('maps each format from the fields that exist today', () => {
    expect(deriveArticleFormat({ contentType: 'signal', intelligenceTier: 'pulse' })).toBe('pulse')
    expect(deriveArticleFormat({ contentType: 'signal', intelligenceTier: 'briefing' })).toBe(
      'stone-briefing',
    )
    expect(deriveArticleFormat({ contentType: 'deepdive', intelligenceTier: 'audit' })).toBe('deep-dive')
    expect(deriveArticleFormat({ contentType: 'guide', hasVideo: true })).toBe('practical-move')
  })

  it('labels a deepdive with no tier a Deep Dive (as the article page already does)', () => {
    expect(deriveArticleFormat({ contentType: 'deepdive' })).toBe('deep-dive')
    expect(deriveArticleFormat({ contentType: 'deepdive', intelligenceTier: null })).toBe('deep-dive')
  })

  it('never calls a guide without a film a Practical Move (the Guide format shares the stored value)', () => {
    expect(deriveArticleFormat({ contentType: 'guide', hasVideo: false })).toBeNull()
    expect(deriveArticleFormat({ contentType: 'guide', hasVideo: null })).toBeNull()
    expect(deriveArticleFormat({ contentType: 'guide' })).toBeNull()
    // A tier on a guide does not make it anything else.
    expect(deriveArticleFormat({ contentType: 'guide', intelligenceTier: 'briefing' })).toBeNull()
  })

  it('leaves an article that fits no format with none, rather than forcing one', () => {
    expect(deriveArticleFormat({ contentType: 'signal' })).toBeNull()
    expect(deriveArticleFormat({ contentType: 'signal', intelligenceTier: 'audit' })).toBeNull()
    expect(deriveArticleFormat({ contentType: 'deepdive', intelligenceTier: 'briefing' })).toBeNull()
    expect(deriveArticleFormat({ contentType: 'deepdive', intelligenceTier: 'pulse' })).toBeNull()
    expect(deriveArticleFormat({ contentType: 'youtube', hasVideo: true })).toBeNull()
    expect(deriveArticleFormat({ contentType: null, intelligenceTier: 'briefing' })).toBeNull()
    expect(deriveArticleFormat({})).toBeNull()
  })

  it('a film never turns a non-guide into a Practical Move', () => {
    for (const contentType of ['signal', 'deepdive', 'youtube', null]) {
      for (const intelligenceTier of ['pulse', 'briefing', 'audit', null]) {
        expect(deriveArticleFormat({ contentType, intelligenceTier, hasVideo: true })).not.toBe(
          'practical-move',
        )
      }
    }
  })
})

describe('format names', () => {
  it('uses the rulebook names, in filter order', () => {
    expect(ARTICLE_FORMATS.map((f) => f.label)).toEqual([
      'Pulse',
      'Stone Briefing',
      'Deep Dive',
      'Practical Move',
    ])
    expect(ARTICLE_FORMAT_LABELS['practical-move']).toBe('Practical Move')
  })
})

describe('the format URL param', () => {
  it('accepts each format value', () => {
    for (const { value } of ARTICLE_FORMATS) {
      expect(getFormatParam(value)).toBe(value)
    }
  })

  it('treats anything else as All Formats', () => {
    expect(getFormatParam(null)).toBeNull()
    expect(getFormatParam(undefined)).toBeNull()
    expect(getFormatParam('')).toBeNull()
    expect(getFormatParam('Practical Move')).toBeNull()
    expect(getFormatParam('practical-move ')).toBeNull()
    expect(getFormatParam('PULSE')).toBeNull()
    expect(getFormatParam('guide')).toBeNull()
    expect(getFormatParam('briefing')).toBeNull()
    expect(getFormatParam('__proto__')).toBeNull()
  })

  it('is the same parser the feed and the server page use', () => {
    expect(feedGetFormatParam).toBe(getFormatParam)
  })
})

describe('a backend still on the old query', () => {
  type Row = ArticleFormatFields & { _id: string }
  const rendered: Row[] = [
    { _id: 'pm', contentType: 'guide', hasVideo: true, intelligenceTier: null },
    { _id: 'sb', contentType: 'signal', hasVideo: false, intelligenceTier: 'briefing' },
  ]

  it('is detected by the missing keys, not by null values', () => {
    expect(hasFormatFields({ contentType: null, hasVideo: false })).toBe(true)
    expect(hasFormatFields({ intelligenceTier: 'briefing' })).toBe(false)
    expect(hasFormatFields({ contentType: 'guide' })).toBe(false)
  })

  it('takes the format fields from the server render for articles it knows', () => {
    const stale: Row[] = [
      { _id: 'pm', intelligenceTier: null },
      { _id: 'sb', intelligenceTier: 'briefing' },
    ]
    const merged = withFormatFields(stale, rendered)
    expect(merged.map(deriveArticleFormat)).toEqual(['practical-move', 'stone-briefing'])
  })

  it('leaves an article the server render did not have with no format, never a wrong one', () => {
    const merged = withFormatFields<Row>([{ _id: 'new', intelligenceTier: 'pulse' }], rendered)
    expect(merged[0]).toEqual({ _id: 'new', intelligenceTier: 'pulse' })
    expect(deriveArticleFormat(merged[0])).toBeNull()
  })

  it('does not overwrite fields a current source sent', () => {
    const fresh: Row[] = [{ _id: 'pm', contentType: 'guide', hasVideo: false, intelligenceTier: null }]
    expect(withFormatFields(fresh, rendered)[0].hasVideo).toBe(false)
  })
})

// The badge: a Practical Move card shows "Practical Move" in place of the tier
// badge; every other card keeps its tier badge.
describe('feed badge', () => {
  function render(article: Record<string, unknown>) {
    return renderToStaticMarkup(
      createElement(FeedBadge, { article, tierClassName: 'tier-fill', className: 'text-[12px]' }),
    )
  }

  it('shows the Practical Move badge instead of the tier badge', () => {
    const html = render({ contentType: 'guide', hasVideo: true, intelligenceTier: 'briefing' })
    expect(html).toContain('Practical Move')
    expect(html).not.toContain('BRIEFING')
    expect(html).not.toContain('tier-fill')
  })

  it('leaves every other card with its tier badge, unchanged', () => {
    for (const contentType of ['signal', 'deepdive', 'guide', null]) {
      const html = render({ contentType, hasVideo: false, intelligenceTier: 'briefing' })
      expect(html).toContain('>BRIEFING<')
      expect(html).toContain('tier-fill')
      expect(html).not.toContain('Practical Move')
    }
  })

  it('shows nothing for an untiered article that is not a Practical Move', () => {
    expect(render({ contentType: 'guide', hasVideo: false })).toBe('')
    expect(render({ contentType: 'signal' })).toBe('')
  })

  it('is the badge both feed cards (grid and featured) use', () => {
    const feed = readFileSync(
      path.join(process.cwd(), 'src/app/(website)/intelligence/IntelligenceFeed.tsx'),
      'utf8',
    )
    expect(feed.match(/<FeedBadge /g)).toHaveLength(2)
    expect(feed).not.toContain('intelligenceTier.toUpperCase()')
  })
})
