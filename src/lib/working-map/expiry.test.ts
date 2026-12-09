/**
 * Kept answers expire (Clive, 9 December 2026): they last `KEPT_ANSWERS_DAYS`
 * after the visitor's last change, and are removed on the next read after
 * that. The properties, each tested here with a set clock:
 *
 *   1. The period is one named constant; every sentence that states it is
 *      built from it.
 *   2. The entry carries the time of the last change to its content. Loading,
 *      moving between screens and saving identical content do not move it.
 *      Content is compared cleaned, as read back, so a pack change that
 *      drops a stored value is not a change.
 *   3. An entry older than the period is removed before anything from it is
 *      returned; the page then starts as for a first visit.
 *   4. An undated, unreadable-dated or future-dated entry is stamped with the
 *      time of the read and expires a period after it. A corrupt entry is
 *      removed.
 *   5. Clear controls and the worked-example rules are unchanged (see also
 *      `session.test.ts`, which runs on the real clock).
 */
import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { EXAMPLES } from './content/examples'
import { KEPT_ANSWERS_DAYS, PRIVACY_LINE } from './content/page-copy'
import { SWAP_TEST } from './content/result-copy'
import {
  KEPT_ANSWERS_MS,
  STORAGE_KEY,
  STORAGE_VERSION,
  clearSaved,
  hasContent,
  isExpired,
  knownAfterRead,
  loadSaved,
  loadSavedEntry,
  readEntry,
  serialiseSaved,
  writeSaved,
  writeStage,
  type KeptDate,
  type SavedStage,
  type SavedState,
} from './saved-answers'
import { initialSession, keptAnswers, needsReplaceAnswer, saveStep, sessionReducer, type SessionAction } from './session'

const N = SWAP_TEST.length
const DAY = 24 * 60 * 60 * 1000
const T0 = Date.UTC(2026, 11, 10, 9, 0, 0)

class MemoryStorage {
  data = new Map<string, string>()
  writes = 0
  getItem(k: string) {
    return this.data.has(k) ? this.data.get(k)! : null
  }
  setItem(k: string, v: string) {
    this.writes++
    this.data.set(k, String(v))
  }
  removeItem(k: string) {
    this.data.delete(k)
  }
}

let store: MemoryStorage
beforeEach(() => {
  store = new MemoryStorage()
  ;(globalThis as unknown as { window: unknown }).window = { localStorage: store }
})
afterEach(() => {
  delete (globalThis as unknown as { window?: unknown }).window
})

const kept: SavedState = {
  answers: {
    sector: 'field_service',
    size: '50_249',
    offer: ['services'],
    where: ['uk'],
    questions: [],
    ownQuestion: 'Which customers would leave first?',
    suppliers: null,
    jobs: {},
    switch: null,
  },
  pencil: { jobs: {}, thingKeepers: { customer: 'Priya' } },
  swapTicks: [true, false, false, false],
  stage: 1,
}

const raw = () => store.getItem(STORAGE_KEY)
const storedDate = () => (JSON.parse(raw()!) as { changedAt?: number }).changedAt
const seed = (value: Record<string, unknown>) => store.setItem(STORAGE_KEY, JSON.stringify(value))
const seedDated = (changedAt: unknown, state: SavedState = kept) => seed({ v: STORAGE_VERSION, ...state, changedAt })

/** The page as WorkingMapStarter drives it, with a clock the test sets. */
function page(clock: { now: number }) {
  let s = initialSession()
  let stage: SavedStage | 'intro' = 0
  let known: KeptDate | null = null
  const read = () => {
    const entry = loadSavedEntry(N, clock.now)
    known = knownAfterRead(entry, known, N)
    return entry?.state ?? null
  }
  let savedChanges = 0
  let lastStage: SavedStage = 0
  /** As WorkingMapStarter's save effect: a real change writes the content, a screen move only the screen. */
  const save = () => {
    if (stage !== 'intro') lastStage = stage
    const step = saveStep(s, stage === 'intro' ? lastStage : stage, savedChanges)
    if (!step) return
    if (step.kind === 'stage') return writeStage(step.plan, clock.now)
    known = writeSaved(step.plan, clock.now, known)
    savedChanges = s.changes
  }
  const run = (a: SessionAction) => {
    if ((a.type === 'loaded' || a.type === 'leave-example') && a.saved && hasContent(a.saved)) stage = a.saved.stage
    s = sessionReducer(s, a)
    save()
  }
  return {
    get s() {
      return s
    },
    get stage() {
      return stage
    },
    mount: () => run({ type: 'loaded', saved: read() }),
    goTo: (next: SavedStage | 'intro') => {
      stage = next
      save()
    },
    edit: (edit: Extract<SessionAction, { type: 'edit' }>['edit']) => {
      run({ type: 'edit', edit, kept: keptAnswers(read()) })
    },
    openExample: (i = 0) => run({ type: 'open-example', answers: EXAMPLES[i].answers }),
    agree: () => run({ type: 'replace-kept' }),
    leave: () => run({ type: 'leave-example', saved: read() }),
    /** "Keep my saved answers", as WorkingMapStarter's `keepKept`. */
    keep: () => {
      const saved = read()
      run({ type: 'keep-kept', saved })
      if (keptAnswers(saved)) stage = 'intro'
    },
    clear: () => {
      clearSaved()
      known = null
      lastStage = 0
      stage = 'intro'
      run({ type: 'clear' })
    },
  }
}

describe('1. one named period', () => {
  it('is 30 days, and the millisecond figure is worked out from it', () => {
    expect(KEPT_ANSWERS_DAYS).toBe(30)
    expect(KEPT_ANSWERS_MS).toBe(KEPT_ANSWERS_DAYS * DAY)
  })

  it('the tool\'s privacy line states the same period, and no other number of days', () => {
    expect(PRIVACY_LINE).toContain(`${KEPT_ANSWERS_DAYS} days`)
    expect([...PRIVACY_LINE.matchAll(/(\d+)\s+days?/g)].map((m) => Number(m[1]))).toEqual([KEPT_ANSWERS_DAYS])
  })

  it('the privacy page builds its Starter sentence from the constant, never a typed number', () => {
    const src = fs.readFileSync(path.resolve('src/app/(website)/privacy/page.tsx'), 'utf8')
    expect(src).toMatch(/import\s*\{[^}]*\bKEPT_ANSWERS_DAYS\b[^}]*\}\s*from\s*'@\/lib\/working-map\/content\/page-copy'/)
    const starter = src.slice(src.indexOf('The Working Map Starter keeps'))
    const sentence = starter.slice(0, starter.indexOf('</span>'))
    expect(sentence).toContain('{KEPT_ANSWERS_DAYS} days')
    expect(sentence).not.toMatch(/\b\d+\s+days?\b/)
  })
})

describe('2. the date moves only when the content changes', () => {
  it('a first save is dated now', () => {
    writeSaved(kept, T0)
    expect(storedDate()).toBe(T0)
  })

  it('saving identical content later leaves the date alone, and writes nothing', () => {
    writeSaved(kept, T0)
    const writes = store.writes
    writeSaved(structuredClone(kept), T0 + 5 * DAY)
    expect(storedDate()).toBe(T0)
    expect(store.writes).toBe(writes)
  })

  it('the same content in another key order is not a change', () => {
    writeSaved(kept, T0)
    const reordered = JSON.parse(JSON.stringify({ swapTicks: kept.swapTicks, stage: kept.stage, pencil: kept.pencil, answers: { ...kept.answers } }))
    writeSaved(reordered, T0 + DAY)
    expect(storedDate()).toBe(T0)
  })

  it('a change of screen alone does not move the date (the screen is saved, the date is not)', () => {
    writeSaved(kept, T0)
    writeSaved({ ...kept, stage: 'result' }, T0 + 3 * DAY)
    expect(storedDate()).toBe(T0)
    expect(loadSaved(N, T0 + 3 * DAY)!.stage).toBe('result')
  })

  it('a change to an answer, a typed note or a tick moves the date to now', () => {
    writeSaved(kept, T0)
    writeSaved({ ...kept, answers: { ...kept.answers, size: '250_999' } }, T0 + DAY)
    expect(storedDate()).toBe(T0 + DAY)
    writeSaved({ ...kept, answers: { ...kept.answers, size: '250_999' }, pencil: { jobs: {}, thingKeepers: { customer: 'Sam' } } }, T0 + 2 * DAY)
    expect(storedDate()).toBe(T0 + 2 * DAY)
    writeSaved(
      { ...kept, answers: { ...kept.answers, size: '250_999' }, pencil: { jobs: {}, thingKeepers: { customer: 'Sam' } }, swapTicks: [true, true, false, false] },
      T0 + 3 * DAY,
    )
    expect(storedDate()).toBe(T0 + 3 * DAY)
  })

  it('page load, screen moves and a revisit with no change leave the date alone', () => {
    const clock = { now: T0 }
    const p = page(clock)
    p.mount()
    p.edit({ kind: 'answers', patch: kept.answers })
    expect(storedDate()).toBe(T0)
    clock.now = T0 + DAY
    p.goTo(1)
    p.goTo(2)
    p.goTo('result')
    p.goTo(0)
    expect(storedDate()).toBe(T0)
    clock.now = T0 + 10 * DAY
    const revisit = page(clock)
    revisit.mount()
    revisit.goTo('result')
    expect(storedDate()).toBe(T0)
    expect(revisit.s.answers).toEqual({ ...kept.answers })
  })

  it('a load after a pack change that drops a stored value, with the answers otherwise unchanged, leaves the date alone', () => {
    // The stored entry holds an option id the current pack no longer offers, and a stray key.
    seed({
      v: STORAGE_VERSION,
      ...kept,
      answers: { ...kept.answers, offer: ['services', 'retired-option'], legacyField: 'x' },
      changedAt: T0,
    })
    const clock = { now: T0 + 4 * DAY }
    const p = page(clock)
    p.mount()
    p.goTo('result')
    expect(storedDate()).toBe(T0)
    expect(p.s.answers.offer).toEqual(['services'])
  })
})

describe('3. an expired entry is removed before anything is shown', () => {
  it('just under the period: kept, restored, date unchanged', () => {
    seedDated(T0)
    const at = T0 + KEPT_ANSWERS_MS - 1
    expect(readEntry(raw(), N, at).kind).toBe('keep')
    const p = page({ now: at })
    p.mount()
    expect(p.s.answers.sector).toBe('field_service')
    expect(p.stage).toBe(kept.stage)
    expect(storedDate()).toBe(T0)
  })

  it('exactly at the period: still kept (removed only when more than the period has passed)', () => {
    seedDated(T0)
    expect(isExpired(T0, T0 + KEPT_ANSWERS_MS)).toBe(false)
    expect(loadSaved(N, T0 + KEPT_ANSWERS_MS)).not.toBeNull()
  })

  it('just over the period: removed on read, and the page starts as a first visit', () => {
    seedDated(T0)
    const at = T0 + KEPT_ANSWERS_MS + 1
    expect(isExpired(T0, at)).toBe(true)
    const p = page({ now: at })
    p.mount()
    expect(raw()).toBeNull()
    expect(p.s.answers.sector).toBeNull()
    expect(hasContent({ answers: p.s.answers, pencil: p.s.pencil, swapTicks: p.s.swapTicks, stage: 0 })).toBe(false)
    expect(p.stage).toBe(0)
    expect(p.s.source).toBe('own')
  })

  it('an expired entry is not written back by a screen move made before the next read', () => {
    writeSaved(kept, T0)
    // Same content, long after: the stored date stays, so the next read still removes it.
    writeSaved({ ...kept, stage: 2 }, T0 + 40 * DAY)
    expect(storedDate()).toBe(T0)
    expect(loadSaved(N, T0 + 40 * DAY)).toBeNull()
    expect(raw()).toBeNull()
  })

  it('an expired entry does not count as kept answers when an example is changed', () => {
    seedDated(T0)
    const q = page({ now: T0 + 31 * DAY })
    q.mount()
    q.openExample()
    q.edit({ kind: 'answers', patch: { ownQuestion: 'mine' } })
    expect(q.s.source).toBe('own')
    expect(loadSaved(N, T0 + 31 * DAY)!.answers.ownQuestion).toBe('mine')
    expect(storedDate()).toBe(T0 + 31 * DAY)
  })
})

describe('4. undated, badly dated and corrupt entries', () => {
  for (const [name, value] of [
    ['no date (saved before this change)', undefined],
    ['a date that is text', '2026-12-01'],
    ['a date that is not a whole number', 1.5],
    ['a date of zero', 0],
    ['a negative date', -5],
    ['a date in the future', T0 + 365 * DAY],
    ['NaN written as null', null],
  ] as const) {
    it(`${name}: stamped with the time of the read, then expires a period after it`, () => {
      if (value === undefined) seed({ v: STORAGE_VERSION, ...kept })
      else seedDated(value)
      const p = page({ now: T0 })
      p.mount()
      expect(p.s.answers.sector).toBe('field_service')
      expect(storedDate()).toBe(T0)
      // A later revisit with no change keeps the stamp, then the entry expires a period after it.
      expect(loadSaved(N, T0 + KEPT_ANSWERS_MS)).not.toBeNull()
      expect(storedDate()).toBe(T0)
      expect(loadSaved(N, T0 + KEPT_ANSWERS_MS + 1)).toBeNull()
      expect(raw()).toBeNull()
    })
  }

  it('an undated entry is never kept for ever: without any change it is gone one period after its first read', () => {
    seed({ v: STORAGE_VERSION, ...kept })
    loadSaved(N, T0)
    for (let d = 1; d <= KEPT_ANSWERS_DAYS; d++) expect(loadSaved(N, T0 + d * DAY)).not.toBeNull()
    expect(loadSaved(N, T0 + KEPT_ANSWERS_MS + 1)).toBeNull()
  })

  for (const [name, text] of [
    ['not JSON', '{not json'],
    ['a JSON array', '[]'],
    ['a bare number', '42'],
    ['another storage version', JSON.stringify({ v: 99, ...kept, changedAt: T0 })],
  ] as const) {
    it(`a corrupt entry (${name}) is removed on read`, () => {
      store.setItem(STORAGE_KEY, text)
      expect(loadSaved(N, T0)).toBeNull()
      expect(raw()).toBeNull()
    })
  }
})

describe('5. nothing else changes', () => {
  it('the clear controls still remove the entry', () => {
    const p = page({ now: T0 })
    p.mount()
    p.edit({ kind: 'answers', patch: kept.answers })
    expect(raw()).not.toBeNull()
    p.clear()
    expect(raw()).toBeNull()
  })

  it('an unchanged or changed example is never saved, and "Keep" leaves the kept entry and its date alone', () => {
    writeSaved(kept, T0)
    const before = raw()
    const clock = { now: T0 + 2 * DAY }
    const p = page(clock)
    p.mount()
    p.openExample()
    p.edit({ kind: 'answers', patch: { size: '250_999' } })
    p.leave()
    expect(raw()).toBe(before)
    expect(storedDate()).toBe(T0)
  })

  it('"Replace" is a change: the example is saved, dated now', () => {
    writeSaved(kept, T0)
    const clock = { now: T0 + 2 * DAY }
    const p = page(clock)
    p.mount()
    p.openExample()
    p.edit({ kind: 'tick', index: 0 })
    expect(storedDate()).toBe(T0)
    p.agree()
    expect(storedDate()).toBe(T0 + 2 * DAY)
  })

  it('the stored entry holds only the content, the screen and the date: nothing new leaves the browser', () => {
    writeSaved(kept, T0)
    expect(Object.keys(JSON.parse(raw()!)).sort()).toEqual(['answers', 'changedAt', 'pencil', 'stage', 'swapTicks', 'v'])
    expect(serialiseSaved(kept, T0)).toBe(raw())
  })
})

describe('6. answers removed during a visit stay removed (fact-check F2 and A5, 9 December 2026)', () => {
  const almost = (secondsLeft: number) => T0 - KEPT_ANSWERS_MS + secondsLeft * 1000

  it('F2: the replace notice goes, and the example becomes the visitor’s own, when the next edit finds the kept answers expired', () => {
    seedDated(almost(20))
    const clock = { now: T0 }
    const p = page(clock)
    p.mount()
    p.openExample(0)
    p.edit({ kind: 'tick', index: 0 })
    expect(needsReplaceAnswer(p.s)).toBe(true)
    expect(storedDate()).toBe(almost(20))
    clock.now += 23 * 1000
    p.edit({ kind: 'tick', index: 1 })
    expect(needsReplaceAnswer(p.s)).toBe(false)
    expect(p.s.source).toBe('own')
    // Saved as the visitor's own from now on, dated by this change.
    const stored = loadSaved(N, clock.now)!
    expect(stored.answers).toEqual(p.s.answers)
    expect(stored.swapTicks.slice(0, 2)).toEqual([true, true])
    expect(storedDate()).toBe(clock.now)
  })

  it('F2: "Keep my saved answers" after they expired does not land on an empty intro', () => {
    seedDated(almost(20))
    const clock = { now: T0 }
    const p = page(clock)
    p.mount()
    p.openExample(0)
    p.edit({ kind: 'tick', index: 0 })
    expect(needsReplaceAnswer(p.s)).toBe(true)
    clock.now += 23 * 1000
    p.keep()
    expect(p.stage).not.toBe('intro')
    expect(needsReplaceAnswer(p.s)).toBe(false)
    expect(p.s.source).toBe('own')
    expect(hasContent({ ...p.s, stage: 0 })).toBe(true)
    expect(p.s.answers.sector).toBe(EXAMPLES[0].answers.sector)
  })

  it('F2 neighbour: "Keep my saved answers" while they are still kept goes back to them, unchanged', () => {
    seedDated(almost(60))
    const clock = { now: T0 }
    const p = page(clock)
    p.mount()
    p.openExample(0)
    p.edit({ kind: 'tick', index: 0 })
    clock.now += 23 * 1000
    p.keep()
    expect(p.stage).toBe('intro')
    expect(p.s.answers).toEqual(kept.answers)
    expect(storedDate()).toBe(almost(60))
  })

  it('A5: a screen move in an open tab does not put back answers another tab removed as expired', () => {
    seedDated(almost(10))
    const clock = { now: T0 }
    const tabA = page(clock)
    tabA.mount()
    expect(tabA.s.answers).toEqual(kept.answers)
    clock.now += 20 * 1000
    const tabB = page(clock)
    tabB.mount()
    expect(raw()).toBeNull()
    tabA.goTo(2)
    tabA.goTo(3)
    expect(raw()).toBeNull()
  })

  it('A5: after that, a real change in the open tab is kept, dated by the change', () => {
    seedDated(almost(10))
    const clock = { now: T0 }
    const tabA = page(clock)
    tabA.mount()
    clock.now += 20 * 1000
    page(clock).mount()
    tabA.goTo(2)
    expect(raw()).toBeNull()
    tabA.edit({ kind: 'answers', patch: { ownQuestion: 'A real change' } })
    expect(loadSaved(N, clock.now)!.answers.ownQuestion).toBe('A real change')
    expect(storedDate()).toBe(clock.now)
  })

  it('A5 (superseded by F6): answers another tab removed while still in date are not written back by a screen move', () => {
    const changed = T0 - 5 * DAY
    seedDated(changed)
    const clock = { now: T0 }
    const tabA = page(clock)
    tabA.mount()
    store.removeItem(STORAGE_KEY)
    clock.now += 60 * 1000
    tabA.goTo(2)
    expect(raw()).toBeNull()
  })

  it('A5: the same at the level of writeSaved, with a set clock', () => {
    seedDated(almost(10))
    const entry = loadSavedEntry(N, T0)!
    const known = knownAfterRead(entry, null, N)!
    expect(known.changedAt).toBe(almost(10))
    expect(loadSaved(N, T0 + 20 * 1000)).toBeNull()
    expect(writeSaved(kept, T0 + 21 * 1000, known)).toEqual(known)
    expect(raw()).toBeNull()
    // Without what the tab knew, the same write would create a new entry dated now.
    writeSaved(kept, T0 + 21 * 1000)
    expect(storedDate()).toBe(T0 + 21 * 1000)
  })
})

describe('7. a screen move alone never creates, restores, replaces or removes the kept entry (fact-check F6, 9 December 2026)', () => {
  const other: SavedState = { ...kept, answers: { ...kept.answers, ownQuestion: 'Tab B’s own question' }, stage: 0 }

  it('F6 (1): "Clear my answers" in tab B stays cleared when tab A moves screen, to the result and back', () => {
    seedDated(T0 - 5 * DAY)
    const clock = { now: T0 }
    const tabA = page(clock)
    tabA.mount()
    const tabB = page(clock)
    tabB.mount()
    tabB.goTo('intro')
    tabB.clear()
    expect(raw()).toBeNull()
    clock.now += 1000
    tabA.goTo(2)
    tabA.goTo('result')
    tabA.goTo('intro')
    tabA.goTo(1)
    expect(raw()).toBeNull()
    // Tab B, refreshed, still finds nothing.
    page(clock).mount()
    expect(raw()).toBeNull()
  })

  it('F6 (1) neighbour: a real change in tab A after that saves what tab A shows, dated by the change', () => {
    seedDated(T0 - 5 * DAY)
    const clock = { now: T0 }
    const tabA = page(clock)
    tabA.mount()
    page(clock).clear()
    clock.now += 1000
    tabA.goTo(2)
    tabA.edit({ kind: 'tick', index: 2 })
    const stored = loadSaved(N, clock.now)!
    expect(stored.answers).toEqual(kept.answers)
    expect(stored.swapTicks[2]).toBe(true)
    expect(stored.stage).toBe(2)
    expect(storedDate()).toBe(clock.now)
  })

  it('F6 (2): a tab opened before anything was kept does not remove the other tab’s answers when it starts', () => {
    const clock = { now: T0 }
    const tabB = page(clock)
    tabB.mount()
    const tabA = page(clock)
    tabA.mount()
    tabA.goTo(0)
    tabA.edit({ kind: 'answers', patch: { sector: 'field_service' } })
    tabA.goTo(1)
    tabA.edit({ kind: 'answers', patch: { ownQuestion: 'Tab A’s question' } })
    const before = raw()
    expect(before).not.toBeNull()
    tabB.goTo(0)
    tabB.goTo(1)
    tabB.goTo('intro')
    expect(raw()).toBe(before)
    // Tab A refreshed: its answers and screen come back.
    clock.now += 1000
    const refreshed = page(clock)
    refreshed.mount()
    expect(refreshed.s.answers.ownQuestion).toBe('Tab A’s question')
    expect(refreshed.stage).toBe(1)
  })

  it('F6: a screen move does not replace another tab’s different answers, and does not move their screen', () => {
    seedDated(T0 - DAY, other)
    const clock = { now: T0 }
    const tabA = page(clock)
    seedDated(T0 - 2 * DAY)
    tabA.mount()
    seedDated(T0 - DAY, other)
    const before = raw()
    tabA.goTo(3)
    tabA.goTo('result')
    expect(raw()).toBe(before)
  })

  it('F6: a changed example when another tab clears: the notice stays until the next press, then the example is the visitor’s own', () => {
    seedDated(T0 - 5 * DAY)
    const clock = { now: T0 }
    const tabA = page(clock)
    tabA.mount()
    tabA.openExample(0)
    tabA.edit({ kind: 'tick', index: 0 })
    expect(needsReplaceAnswer(tabA.s)).toBe(true)
    page(clock).clear()
    // Nothing in this tab has read storage since, so the notice is still up (advisory, unchanged).
    expect(needsReplaceAnswer(tabA.s)).toBe(true)
    expect(raw()).toBeNull()
    clock.now += 1000
    tabA.edit({ kind: 'tick', index: 1 })
    expect(needsReplaceAnswer(tabA.s)).toBe(false)
    expect(loadSaved(N, clock.now)!.answers.sector).toBe(EXAMPLES[0].answers.sector)
    expect(storedDate()).toBe(clock.now)
  })

  it('first visit: Start alone writes nothing, so a refresh before the first answer shows the intro, as before', () => {
    const clock = { now: T0 }
    const p = page(clock)
    p.mount()
    p.goTo(0)
    expect(raw()).toBeNull()
    expect(store.writes).toBe(0)
    p.edit({ kind: 'answers', patch: { sector: 'field_service' } })
    expect(storedDate()).toBe(T0)
    expect(loadSaved(N, T0)!.stage).toBe(0)
  })

  it('one tab: each screen move records the screen (date unchanged), and a refresh restores it, the result included', () => {
    const clock = { now: T0 }
    const p = page(clock)
    p.mount()
    p.goTo(0)
    p.edit({ kind: 'answers', patch: { sector: 'field_service', ownQuestion: 'Mine' } })
    for (const where of [1, 2, 'result', 0, 'result'] as SavedStage[]) {
      clock.now += 60 * 1000
      p.goTo(where)
      expect(loadSaved(N, clock.now)!.stage).toBe(where)
      expect(storedDate()).toBe(T0)
      const refreshed = page(clock)
      refreshed.mount()
      expect(refreshed.stage).toBe(where)
      expect(refreshed.s.answers.ownQuestion).toBe('Mine')
    }
    // From the intro, the screen kept is the last one reached.
    p.goTo('intro')
    expect(loadSaved(N, clock.now)!.stage).toBe('result')
  })

  it('writeStage alone: never creates, replaces or removes; updates only the screen of an identical entry', () => {
    writeStage({ ...kept, stage: 2 }, T0)
    expect(raw()).toBeNull()
    seedDated(T0 - DAY, other)
    const before = raw()
    writeStage({ ...kept, stage: 2 }, T0)
    expect(raw()).toBe(before)
    seedDated(T0 - DAY)
    writeStage({ ...kept, stage: 'result' }, T0)
    expect(loadSaved(N, T0)!.stage).toBe('result')
    expect(storedDate()).toBe(T0 - DAY)
    seedDated(T0 - KEPT_ANSWERS_MS - 1000)
    const expired = raw()
    writeStage({ ...kept, stage: 3 }, T0)
    expect(raw()).toBe(expired)
  })
})
