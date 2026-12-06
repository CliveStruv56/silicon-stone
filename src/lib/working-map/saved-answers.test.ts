/**
 * Answers kept in the visitor's browser (Clive, 6 December 2026). These tests
 * hold the properties the page promises: a round trip keeps everything; what
 * comes back from storage is untrusted and is cleaned to known values; an
 * unreadable entry is nothing saved; clearing removes it; and nothing in the
 * tool's code can send the answers anywhere.
 */
import fs from 'node:fs'
import path from 'node:path'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { EXAMPLES } from './content/examples'
import { SWAP_TEST } from './content/result-copy'
import { EMPTY_ANSWERS } from './engine'
import {
  STORAGE_KEY,
  clearSaved,
  hasContent,
  loadSaved,
  sanitiseSaved,
  serialiseSaved,
  writeSaved,
  type SavedState,
} from './saved-answers'

const N = SWAP_TEST.length
const example: SavedState = {
  answers: EXAMPLES[0].answers,
  pencil: { jobs: { draft: { tool: 'Our drafting tool', switchIf: 'the price changes sharply', keeper: 'Sam' } }, thingKeepers: { customer: 'Priya' } },
  swapTicks: [true, false, true, false],
  stage: 'result',
}

/** A minimal in-memory localStorage, so the read/write/clear path runs as it does in a browser. */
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

describe('saved answers: parsing what comes back', () => {
  it('round-trips the answers, the typed columns, the ticks and the screen', () => {
    expect(sanitiseSaved(serialiseSaved(example), N)).toEqual(example)
  })

  it('treats empty, corrupt or other-version entries as nothing saved', () => {
    expect(sanitiseSaved(null, N)).toBeNull()
    expect(sanitiseSaved('', N)).toBeNull()
    expect(sanitiseSaved('{not json', N)).toBeNull()
    expect(sanitiseSaved('[]', N)).toBeNull()
    expect(sanitiseSaved(JSON.stringify({ ...JSON.parse(serialiseSaved(example)), v: 99 }), N)).toBeNull()
  })

  it('keeps only ids the current questions know, so a stale or edited entry never reaches the engine', () => {
    const raw = {
      v: 1,
      answers: {
        sector: 'making_things',
        size: 'gigantic',
        offer: ['physical', 'weapons'],
        where: ['eu', 'mars'],
        questions: ['mt-single-source-part', 'not-a-question', 'ps-one-person-skill'],
        ownQuestion: 'x'.repeat(500),
        suppliers: 'teleport',
        jobs: { draft: 'doing_now', 'fs-plan-visits': 'doing_now', 'made-up': 'would_like', find: 'sometimes' },
        switch: 'yes_easily',
      },
      pencil: { jobs: { __proto__: { tool: 'x' }, 'bad id!': { tool: 'y' }, draft: { tool: 1, keeper: 'Sam' } }, thingKeepers: { customer: 'P'.repeat(400), x: 5 } },
      swapTicks: [true, 'yes', true, true, true, true],
      stage: 9,
    }
    const s = sanitiseSaved(JSON.stringify(raw), N)!
    expect(s.answers.sector).toBe('making_things')
    expect(s.answers.size).toBeNull()
    expect(s.answers.offer).toEqual(['physical'])
    expect(s.answers.where).toEqual(['eu'])
    // A professional-services question is not offered to a maker.
    expect(s.answers.questions).toEqual(['mt-single-source-part'])
    expect(s.answers.ownQuestion).toHaveLength(200)
    expect(s.answers.suppliers).toBeNull()
    // A field-service job is not offered to a maker; an unknown status is dropped.
    expect(s.answers.jobs).toEqual({ draft: 'doing_now' })
    expect(s.answers.switch).toBe('yes_easily')
    expect(Object.keys(s.pencil.jobs)).toEqual(['draft'])
    expect(s.pencil.jobs.draft).toEqual({ tool: '', switchIf: '', keeper: 'Sam' })
    expect(s.pencil.thingKeepers.customer).toHaveLength(200)
    expect(s.pencil.thingKeepers.x).toBeUndefined()
    expect(s.swapTicks).toEqual([true, false, true, true])
    expect(s.stage).toBe(0)
    expect(Object.getPrototypeOf(s.pencil.jobs)).toBe(Object.prototype)
  })

  it('knows when there is nothing worth keeping', () => {
    expect(hasContent({ answers: EMPTY_ANSWERS, pencil: { jobs: {}, thingKeepers: {} }, swapTicks: [false, false, false, false], stage: 0 })).toBe(false)
    expect(hasContent({ answers: EMPTY_ANSWERS, pencil: { jobs: {}, thingKeepers: {} }, swapTicks: [false, true, false, false], stage: 0 })).toBe(true)
    expect(hasContent(example)).toBe(true)
  })
})

describe('saved answers: the browser store', () => {
  let store: MemoryStorage
  beforeEach(() => {
    store = new MemoryStorage()
    ;(globalThis as { window?: unknown }).window = { localStorage: store }
  })
  afterEach(() => {
    delete (globalThis as { window?: unknown }).window
  })

  it('writes under one key for this tool, reads it back, and clears it', () => {
    writeSaved(example)
    expect([...store.data.keys()]).toEqual([STORAGE_KEY])
    expect(loadSaved(N)).toEqual(example)
    clearSaved()
    expect(store.data.size).toBe(0)
    expect(loadSaved(N)).toBeNull()
  })

  it('removes the entry rather than keeping an empty one', () => {
    writeSaved(example)
    writeSaved({ answers: EMPTY_ANSWERS, pencil: { jobs: {}, thingKeepers: {} }, swapTicks: [false, false, false, false], stage: 0 })
    expect(store.data.size).toBe(0)
  })

  it('never throws where storage is blocked', () => {
    ;(globalThis as { window?: unknown }).window = {
      get localStorage(): Storage {
        throw new Error('blocked')
      },
    }
    expect(() => writeSaved(example)).not.toThrow()
    expect(loadSaved(N)).toBeNull()
    expect(() => clearSaved()).not.toThrow()
  })
})

describe('nothing in the tool can send the answers anywhere', () => {
  const files = [
    'src/lib/working-map/saved-answers.ts',
    'src/lib/working-map/engine.ts',
    'src/lib/working-map/markdown.ts',
    'src/components/tools/working-map/WorkingMapStarter.tsx',
    'src/components/tools/working-map/QuestionScreens.tsx',
    'src/components/tools/working-map/WorkingMapResult.tsx',
  ]
  const SENDS = /\bfetch\s*\(|XMLHttpRequest|sendBeacon|WebSocket|EventSource|document\.cookie|sessionStorage|indexedDB|submitWithOfflineQueue|plausible|\bnavigator\.share/

  it('has no network, cookie or other storage call in its code', () => {
    const hits = files.filter((f) => SENDS.test(fs.readFileSync(path.resolve(f), 'utf8')))
    expect(hits).toEqual([])
  })

  it('keeps the answers under its own key and nowhere else', () => {
    const uses = files.filter((f) => /localStorage/.test(fs.readFileSync(path.resolve(f), 'utf8')))
    expect(uses).toEqual(['src/lib/working-map/saved-answers.ts'])
  })

  it('passes the newsletter card nothing but the tool name', () => {
    const source = fs.readFileSync(path.resolve('src/components/tools/working-map/WorkingMapStarter.tsx'), 'utf8')
    const cards = [...source.matchAll(/<ToolSubscribeCard\b([^>]*)\/>/g)].map((m) => m[1].trim())
    expect(cards).toEqual(['tool="working-map-starter"'])
  })

  it('the check bites on a planted call', () => {
    expect(SENDS.test('await fetch("/api/x", { body: JSON.stringify(answers) })')).toBe(true)
    expect(SENDS.test('document.cookie = "a=b"')).toBe(true)
  })
})
