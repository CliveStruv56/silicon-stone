import { describe, expect, it } from 'vitest'
import { readFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import {
  analyseArticleBody,
  analyseProse,
  findContrasts,
  portableTextToProse,
  WRITING_PATTERN_LIMITS,
} from './writing-patterns'

type Sample = {
  name: string
  text: string
  expected: {
    words: number
    dashes: number
    dashOver: boolean
    contrasts: string[]
    contrastAllowance: number
  }
}

const fixture = JSON.parse(
  readFileSync(join(dirname(new URL(import.meta.url).pathname), 'writing-patterns.parity.json'), 'utf8'),
) as { samples: Sample[] }

describe('parity with deslop.py (profile analysis)', () => {
  // The expected values were written by scripts/writing-patterns-parity.py,
  // which runs the Python checker itself. A failure here means the port and
  // the checker disagree on the same input: fix the port, or regenerate from
  // the checker. Never edit an expected value by hand.
  it('has samples, including two published articles', () => {
    expect(fixture.samples.length).toBeGreaterThanOrEqual(10)
    expect(fixture.samples.filter((s) => s.name.startsWith('published:'))).toHaveLength(2)
  })

  for (const sample of fixture.samples) {
    it(sample.name, () => {
      const report = analyseProse(sample.text)
      expect(report.words).toBe(sample.expected.words)
      expect(report.dashes).toBe(sample.expected.dashes)
      expect(report.dashOver).toBe(sample.expected.dashOver)
      expect(report.contrasts.map((c) => c.match).sort()).toEqual(sample.expected.contrasts)
      expect(report.contrastAllowance).toBe(sample.expected.contrastAllowance)
    })
  }

  it('the published target passes both limits and the flagged article fails both', () => {
    const target = fixture.samples.find((s) => s.name.includes('America'))!
    const flagged = fixture.samples.find((s) => s.name.includes('BIS'))!
    const good = analyseProse(target.text)
    const bad = analyseProse(flagged.text)
    expect(good.dashOver || good.contrastOver).toBe(false)
    expect(bad.dashOver).toBe(true)
    expect(bad.contrastOver).toBe(true)
  })
})

describe('the three shapes', () => {
  it('finds each shape from the handover', () => {
    expect(findContrasts('The cause is not demand alone. It is wafer physics.')).toHaveLength(1)
    expect(findContrasts('The industry is not short of money — it is short of wafers.')).toHaveLength(1)
    expect(findContrasts('Read it as an exposure metric, not a loss estimate.')).toHaveLength(1)
  })

  it('leaves two unrelated sentences alone', () => {
    expect(findContrasts('Cycles have not been abolished. This analysis rests on prices.')).toHaveLength(0)
    expect(findContrasts('It is not settled. It also rescinds the old rule.')).toHaveLength(0)
  })

  it('leaves the plain comma form of speech alone', () => {
    expect(findContrasts('The lot is not paved, it is grass.')).toHaveLength(0)
  })
})

describe('dash density', () => {
  it('ignores an en dash in a range and counts a spaced one', () => {
    expect(analyseProse('Capacity for 2027–28 is sold.').dashes).toBe(0)
    expect(analyseProse('Capacity – all of it – is sold.').dashes).toBe(2)
  })

  it('needs at least three dashes and more than five per 1,000 words', () => {
    const filler = Array.from({ length: 1000 }, () => 'word').join(' ')
    const five = `${filler} a — b — c — d — e — f`
    const six = `${filler} a — b — c — d — e — f — g`
    // 5 dashes in 1,011 words is under the limit; 7 in 1,013 is over.
    expect(analyseProse(five).dashOver).toBe(false)
    expect(analyseProse(six).dashOver).toBe(true)
    expect(analyseProse('a — b — c').dashOver).toBe(false)
    expect(WRITING_PATTERN_LIMITS.dashesPer1000).toBe(5)
  })
})

describe('the contrast allowance', () => {
  it('rounds down: none under 1,000 words, one from 1,000', () => {
    const contrast = 'This is an exposure metric, not a loss estimate.'
    const pad = (n: number) => Array.from({ length: n }, () => 'word').join(' ')
    expect(analyseProse(`${pad(980)} ${contrast}`).contrastOver).toBe(true)
    expect(analyseProse(`${pad(1000)} ${contrast}`).contrastOver).toBe(false)
  })
})

const block = (text: string, style = 'normal', extra: Record<string, unknown> = {}) => ({
  _type: 'block',
  style,
  children: [{ _type: 'span', text }],
  ...extra,
})

describe('Portable Text bodies', () => {
  it('exempts a labelled Stone Truth from the contrast count but not from words or dashes', () => {
    const body = [
      block('Supply is tight across the industry and has been for a year.'),
      block('Stone Truth: Disclosed is not the same as safe — it is merely visible.'),
    ]
    const report = analyseArticleBody(body)
    expect(report.contrasts).toHaveLength(0)
    expect(report.dashes).toBe(1)
    // 12 + 14 tokens; the spaced dash is a token, as it is to deslop.py.
    expect(report.words).toBe(26)
  })

  it('exempts the closing blockquote callout, and only when it is last', () => {
    const closing = [block('Body.'), block('Rules are a safeguard, not a ban.', 'blockquote')]
    const middle = [block('Rules are a safeguard, not a ban.', 'blockquote'), block('Body.')]
    expect(analyseArticleBody(closing).contrasts).toHaveLength(0)
    expect(analyseArticleBody(middle).contrasts).toHaveLength(1)
  })

  it('closes a heading the way deslop.py closes a markdown heading', () => {
    const { text } = portableTextToProse([block('Supply is tight', 'h2'), block('Prices, not volumes, moved.')])
    expect(text).toBe(' . Supply is tight . \nPrices, not volumes, moved.')
    // Without the closing dot the heading and paragraph would read as one
    // sentence; with it, they score exactly as the markdown source would.
    expect(findContrasts(text)).toHaveLength(1)
  })

  it('skips images and empty blocks', () => {
    const report = analyseArticleBody([{ _type: 'image' }, block('   '), block('Two words.')])
    expect(report.words).toBe(2)
  })
})
