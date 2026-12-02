import { describe, expect, it } from 'vitest'
import {
  ArticleScaffoldingError,
  assertNoScaffolding,
  findScaffolding,
  isSlugLikeLinkText,
  stripScaffoldingBlocks,
} from './article-scaffolding'

const TITLE = 'BIS Closes the Remote-Access Loophole: What Data-Centre Operators Must Do Before 19 February 2027'

const block = (text: string, style = 'normal', extra: Record<string, unknown> = {}) => ({
  _type: 'block',
  _key: Math.random().toString(16).slice(2, 10),
  style,
  markDefs: [],
  children: [{ _type: 'span', text, marks: [] }],
  ...extra,
})

const linked = (before: string, visible: string, href: string) => ({
  _type: 'block',
  style: 'normal',
  markDefs: [{ _type: 'link', _key: 'l1', href }],
  children: [
    { _type: 'span', text: before, marks: [] },
    { _type: 'span', text: visible, marks: ['l1'] },
    { _type: 'span', text: '.', marks: [] },
  ],
})

/** The head of the live BIS Briefing body as read on 28 November 2026. */
const LIVE_BIS_HEAD = [
  block('BIS Closes the Remote-Access Loophole. What Data-Centre Operators Must Do Before 19 February 2027', 'h1'),
  block('Subject Line: The new BIS rule makes compute access the controlled act.'),
  block('Preview Text: RIN 0694-AK50 applies now.'),
  block('Article', 'h2'),
  block('Executive Summary'),
]

describe('findScaffolding', () => {
  it('finds all four pieces of furniture in the live BIS Briefing head', () => {
    expect(findScaffolding({ title: TITLE, body: LIVE_BIS_HEAD }).map((h) => h.kind)).toEqual([
      'repeated-title',
      'subject-line',
      'preview-text',
      'article-heading',
    ])
  })

  it('finds furniture anywhere in the body, not only at the head', () => {
    const body = [block('Opening.'), block('Preview Text: late.'), block('Middle.'), block('Article', 'h3')]
    expect(findScaffolding({ title: TITLE, body }).map((h) => h.kind)).toEqual(['preview-text', 'article-heading'])
  })

  it('finds a link whose visible text is a slug', () => {
    const body = [
      linked('See ', 'ai-servers-are-eating-the-memory-market', '/analysis/ai-servers-are-eating-the-memory-market'),
    ]
    expect(findScaffolding({ title: TITLE, body })).toEqual([
      {
        kind: 'slug-link',
        snippet: 'ai-servers-are-eating-the-memory-market → /analysis/ai-servers-are-eating-the-memory-market',
      },
    ])
  })

  it('is silent on a finished article', () => {
    const body = [
      block('What changed on 19 November', 'h3'),
      block('The rule took effect the same day.'),
      linked('Read ', 'our Briefing on the queue', '/analysis/britains-data-centre-queue-who-connects-first'),
      block('Article 50 applies from 2 August 2026.', 'h2'),
      block('The subject line: who may a data centre serve?'),
      { _type: 'image', asset: { _ref: 'image-x' } },
    ]
    expect(findScaffolding({ title: TITLE, body })).toEqual([])
  })

  it('does not read the title as repeated when there is no title', () => {
    expect(findScaffolding({ body: [block(TITLE, 'h1')] })).toEqual([])
  })
})

describe('isSlugLikeLinkText', () => {
  it('flags a slug, a site path, and the link’s own last segment', () => {
    expect(isSlugLikeLinkText('ai-servers-are-eating-the-memory-market')).toBe(true)
    expect(isSlugLikeLinkText('/analysis/memory-market')).toBe(true)
    expect(isSlugLikeLinkText('memory-market', 'https://example.com/analysis/memory-market/')).toBe(true)
  })

  it('leaves words, compound adjectives, ranges and full URLs alone', () => {
    expect(isSlugLikeLinkText('the memory market')).toBe(false)
    expect(isSlugLikeLinkText('state-of-the-art')).toBe(false)
    expect(isSlugLikeLinkText('2027-28')).toBe(false)
    expect(isSlugLikeLinkText('https://eur-lex.europa.eu/eli/reg/2024/1689/oj')).toBe(false)
    expect(isSlugLikeLinkText('Regulation', 'https://example.com/regulation')).toBe(false)
  })
})

describe('assertNoScaffolding', () => {
  it('throws a named error listing every item', () => {
    let caught: unknown
    try {
      assertNoScaffolding({ title: TITLE, body: LIVE_BIS_HEAD })
    } catch (err) {
      caught = err
    }
    expect(caught).toBeInstanceOf(ArticleScaffoldingError)
    expect((caught as ArticleScaffoldingError).hits).toHaveLength(4)
    expect((caught as Error).message).toMatch(/Subject Line: Subject Line: The new BIS rule/)
  })

  it('passes a clean body', () => {
    expect(() => assertNoScaffolding({ title: TITLE, body: [block('Executive Summary')] })).not.toThrow()
  })
})

describe('stripScaffoldingBlocks', () => {
  it('drops the furniture and keeps the prose, in order', () => {
    const out = stripScaffoldingBlocks([...LIVE_BIS_HEAD, block('Body.'), block('Article', 'h2')], TITLE)
    expect(out.map((b) => b.children[0].text)).toEqual(['Executive Summary', 'Body.'])
  })

  it('returns the same array when nothing is removed', () => {
    const body = [block('Executive Summary')]
    expect(stripScaffoldingBlocks(body, TITLE)).toBe(body)
  })
})
