import fs from 'node:fs'
import { describe, expect, it } from 'vitest'

import { getRulePack, RULE_PACK } from './rulepack'
import { deadlinesOn, nextDeadline, parsePackDate } from './ai-act-deadlines'

describe('parsePackDate', () => {
  it('reads every date the pinned pack carries', () => {
    for (const entry of RULE_PACK.timeline) {
      expect(() => parsePackDate(entry.date)).not.toThrow()
    }
  })

  it('reads the pack form as a UTC day', () => {
    expect(parsePackDate('2 December 2026').toISOString()).toBe('2026-12-02T00:00:00.000Z')
  })

  it('refuses anything else rather than guessing', () => {
    expect(() => parsePackDate('2026-12-02')).toThrow()
    expect(() => parsePackDate('2 Dec 2026')).toThrow()
  })
})

describe('deadlinesOn', () => {
  const pack = getRulePack('2026-10-04')

  it('marks a milestone in force on its own date, not the day after', () => {
    const onTheDay = deadlinesOn(pack, new Date('2026-12-02T09:00:00Z'))
    const marking = onTheDay.find((d) => d.entry.date === '2 December 2026')
    expect(marking?.status).toBe('in-force')
    expect(marking?.daysUntil).toBe(0)
  })

  it('computes status from the date, not from the pack entry’s own status field', () => {
    const later = deadlinesOn(pack, new Date('2028-01-01T00:00:00Z'))
    const standalone = later.find((d) => d.entry.date === '2 December 2027')
    expect(standalone?.entry.status).toBe('upcoming')
    expect(standalone?.status).toBe('in-force')
  })

  it('names the next milestone, and none once all have passed', () => {
    expect(nextDeadline(deadlinesOn(pack, new Date('2026-10-04T00:00:00Z')))?.entry.date).toBe(
      '2 December 2026',
    )
    expect(nextDeadline(deadlinesOn(pack, new Date('2031-01-01T00:00:00Z')))).toBeNull()
  })

  it('returns milestones in date order', () => {
    const times = deadlinesOn(pack, new Date()).map((d) => d.date.getTime())
    expect(times).toEqual([...times].sort((a, b) => a - b))
  })
})

describe('the tracker page', () => {
  /**
   * One source for every date. The page renders milestones from the pack; a
   * date typed into it would survive the next pack bump unchanged and be wrong.
   * Read from source, in the style of the `£`-literal guard.
   */
  it('types no date of its own', () => {
    const source = fs.readFileSync('src/app/(website)/ai-act-deadlines/page.tsx', 'utf8')
    const dated = /\b\d{1,2} (January|February|March|April|May|June|July|August|September|October|November|December) 20\d\d\b/
    expect(source).not.toMatch(dated)
  })
})
