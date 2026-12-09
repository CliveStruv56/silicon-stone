/**
 * The property the page promises about kept answers (round-two fact-check B2):
 *
 *   A visitor's kept answers are only ever replaced after the visitor has been
 *   told and has agreed, or when they clear them.
 *
 * These tests drive the real reducer, the real save plan and the real
 * read/write functions against an in-memory storage, the way the page does:
 * after every action, whatever `savePlan` says is written. They stand in for
 * the browser, because the repo's tests run without a DOM; the browser walk
 * is recorded in the round-three hand-back.
 */
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { EXAMPLES } from './content/examples'
import { SWAP_TEST } from './content/result-copy'
import { STORAGE_KEY, loadSaved, writeSaved, writeStage, clearSaved, hasContent, type SavedState } from './saved-answers'
import {
  initialSession,
  needsReplaceAnswer,
  savePlan,
  saveStep,
  sessionReducer,
  type Session,
  type SessionAction,
} from './session'

const N = SWAP_TEST.length

class MemoryStorage {
  data = new Map<string, string>()
  getItem(k: string) {
    return this.data.has(k) ? this.data.get(k)! : null
  }
  setItem(k: string, v: string) {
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

const keptAnswers: SavedState = {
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

/** The page: dispatch an action, then write what the save plan allows. Returns the new session. */
function page() {
  let s = initialSession()
  let stage: SavedState['stage'] = 'result'
  let savedChanges = 0
  const run = (a: SessionAction) => {
    // As the page does: the screen follows what was read back.
    if ((a.type === 'loaded' || a.type === 'leave-example') && a.saved) stage = a.saved.stage
    s = sessionReducer(s, a)
    // As the page does (`saveStep`): a real change writes the content, anything else only the screen.
    const step = saveStep(s, stage, savedChanges)
    if (step?.kind === 'content') {
      writeSaved(step.plan)
      savedChanges = s.changes
    } else if (step) writeStage(step.plan)
    return s
  }
  return {
    get s(): Session {
      return s
    },
    /** First read of storage, as on mount. */
    mount: () => run({ type: 'loaded', saved: loadSaved(N) }),
    openExample: (i = 0) => run({ type: 'open-example', answers: EXAMPLES[i].answers }),
    /** Any edit; the page reads storage at that moment to learn whether answers are kept. */
    edit: (edit: Extract<SessionAction, { type: 'edit' }>['edit']) => {
      const stored = loadSaved(N)
      return run({ type: 'edit', edit, kept: stored ? hasContent(stored) : false })
    },
    agree: () => run({ type: 'replace-kept' }),
    leave: () => run({ type: 'leave-example', saved: loadSaved(N) }),
    clear: () => {
      clearSaved()
      return run({ type: 'clear' })
    },
  }
}

const rawKept = () => store.getItem(STORAGE_KEY)
const seedKept = () => writeSaved(keptAnswers)

describe('kept answers survive a worked example until the visitor agrees', () => {
  it('an unchanged example is never saved', () => {
    seedKept()
    const before = rawKept()
    const p = page()
    p.mount()
    p.openExample()
    expect(rawKept()).toBe(before)
    expect(p.s.source).toBe('example')
  })

  it('changing an answer in an example does not replace the kept answers, and the visitor is asked', () => {
    seedKept()
    const before = rawKept()
    const p = page()
    p.mount()
    p.openExample()
    p.edit({ kind: 'answers', patch: { size: '250_999', ownQuestion: 'changed' } })
    expect(rawKept()).toBe(before)
    expect(p.s.source).toBe('example-changed')
    expect(needsReplaceAnswer(p.s)).toBe(true)
    expect(loadSaved(N)!.answers.sector).toBe('field_service')
  })

  it('a typed column, a keeper name and a swap-test tick are held back the same way', () => {
    seedKept()
    const before = rawKept()
    const p = page()
    p.mount()
    p.openExample()
    p.edit({ kind: 'pencil', pencil: { jobs: { draft: { tool: 'x', switchIf: '', keeper: 'Sam' } }, thingKeepers: { customer: 'Sam' } } })
    p.edit({ kind: 'tick', index: 2 })
    expect(rawKept()).toBe(before)
    expect(p.s.source).toBe('example-changed')
  })

  it('many edits in a row still change nothing in storage', () => {
    seedKept()
    const before = rawKept()
    const p = page()
    p.mount()
    p.openExample(1)
    for (let i = 0; i < 12; i++) p.edit({ kind: 'tick', index: i % N })
    expect(rawKept()).toBe(before)
  })

  it('"Keep my answers" (leaving the example) puts the kept answers back, untouched', () => {
    seedKept()
    const before = rawKept()
    const p = page()
    p.mount()
    p.openExample()
    p.edit({ kind: 'answers', patch: { size: '250_999' } })
    p.leave()
    expect(rawKept()).toBe(before)
    expect(p.s.source).toBe('own')
    expect(p.s.answers).toEqual(keptAnswers.answers)
    expect(p.s.pencil).toEqual(keptAnswers.pencil)
    expect(p.s.swapTicks).toEqual(keptAnswers.swapTicks)
  })

  it('leaving an unchanged example leaves the kept answers alone too', () => {
    seedKept()
    const before = rawKept()
    const p = page()
    p.mount()
    p.openExample()
    p.leave()
    expect(rawKept()).toBe(before)
    expect(p.s.answers).toEqual(keptAnswers.answers)
  })

  it('saving happens only when the visitor agrees, and then the example replaces the kept answers', () => {
    seedKept()
    const p = page()
    p.mount()
    p.openExample()
    p.edit({ kind: 'answers', patch: { ownQuestion: 'my own words' } })
    expect(loadSaved(N)!.answers.sector).toBe('field_service')
    p.agree()
    expect(p.s.source).toBe('own')
    const now = loadSaved(N)!
    expect(now.answers.sector).toBe(EXAMPLES[0].answers.sector)
    expect(now.answers.ownQuestion).toBe('my own words')
    expect(needsReplaceAnswer(p.s)).toBe(false)
  })

  it('after agreeing, further edits are saved as the visitor\'s own', () => {
    seedKept()
    const p = page()
    p.mount()
    p.openExample()
    p.edit({ kind: 'tick', index: 0 })
    p.agree()
    p.edit({ kind: 'tick', index: 1 })
    expect(loadSaved(N)!.swapTicks.slice(0, 2)).toEqual([true, true])
  })

  it('agreeing when nothing was asked changes nothing (an unchanged example stays unsaved)', () => {
    seedKept()
    const before = rawKept()
    const p = page()
    p.mount()
    p.openExample()
    p.agree()
    expect(p.s.source).toBe('example')
    expect(rawKept()).toBe(before)
  })
})

describe('neighbouring paths', () => {
  it('a refresh while an example is open (changed or not) brings the kept answers back', () => {
    seedKept()
    const before = rawKept()
    const p = page()
    p.mount()
    p.openExample()
    p.edit({ kind: 'answers', patch: { size: '250_999' } })
    const reloaded = page()
    reloaded.mount()
    expect(rawKept()).toBe(before)
    expect(reloaded.s.answers).toEqual(keptAnswers.answers)
    expect(reloaded.s.source).toBe('own')
  })

  it('a refresh after the visitor agreed brings back what they agreed to save', () => {
    seedKept()
    const p = page()
    p.mount()
    p.openExample()
    p.edit({ kind: 'answers', patch: { ownQuestion: 'agreed text' } })
    p.agree()
    const reloaded = page()
    reloaded.mount()
    expect(reloaded.s.answers.ownQuestion).toBe('agreed text')
  })

  it('switching from one example to another never saves either', () => {
    seedKept()
    const before = rawKept()
    const p = page()
    p.mount()
    p.openExample(0)
    p.edit({ kind: 'tick', index: 0 })
    p.leave()
    p.openExample(1)
    p.edit({ kind: 'answers', patch: { size: '250_999' } })
    expect(rawKept()).toBe(before)
    p.openExample(2)
    expect(rawKept()).toBe(before)
    expect(p.s.source).toBe('example')
  })

  it('opening another example straight over a changed one leaves the kept answers, and the ask starts again', () => {
    seedKept()
    const before = rawKept()
    const p = page()
    p.mount()
    p.openExample(0)
    p.edit({ kind: 'tick', index: 0 })
    p.openExample(1)
    expect(p.s.source).toBe('example')
    expect(rawKept()).toBe(before)
    p.edit({ kind: 'tick', index: 1 })
    expect(p.s.source).toBe('example-changed')
    expect(rawKept()).toBe(before)
  })

  it('nothing is written before storage has been read (a fast edit cannot beat the first read)', () => {
    seedKept()
    const before = rawKept()
    const p = page()
    // No mount(): the page has not read storage yet.
    p.edit({ kind: 'tick', index: 0 })
    expect(rawKept()).toBe(before)
  })

  it('with nothing kept, changing an example is the visitor\'s own answers straight away (nothing to replace)', () => {
    const p = page()
    p.mount()
    p.openExample()
    expect(rawKept()).toBeNull()
    p.edit({ kind: 'answers', patch: { ownQuestion: 'mine now' } })
    expect(p.s.source).toBe('own')
    expect(loadSaved(N)!.answers.ownQuestion).toBe('mine now')
  })

  it('"Clear my answers" is the visitor\'s own act: it removes the kept answers', () => {
    seedKept()
    const p = page()
    p.mount()
    p.clear()
    expect(rawKept()).toBeNull()
    expect(p.s.answers.sector).toBeNull()
  })

  it('clearing, then opening and changing an example, saves it as theirs with nothing to replace', () => {
    seedKept()
    const p = page()
    p.mount()
    p.clear()
    p.openExample()
    p.edit({ kind: 'tick', index: 0 })
    expect(p.s.source).toBe('own')
    expect(loadSaved(N)!.swapTicks[0]).toBe(true)
  })

  it('their own answers still save as they type, with no question asked', () => {
    const p = page()
    p.mount()
    p.edit({ kind: 'answers', patch: { sector: 'making_things' } })
    expect(p.s.source).toBe('own')
    expect(loadSaved(N)!.answers.sector).toBe('making_things')
  })

  it('the save plan is empty for any example state', () => {
    for (const source of ['example', 'example-changed'] as const) {
      expect(savePlan({ ...initialSession(), loaded: true, source }, 0)).toBeNull()
    }
    expect(savePlan({ ...initialSession(), loaded: false, source: 'own' }, 0)).toBeNull()
    expect(savePlan({ ...initialSession(), loaded: true, source: 'own' }, 0)).not.toBeNull()
  })
})
