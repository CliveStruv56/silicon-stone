/**
 * Answers kept in the visitor's own browser (Clive, 6 December 2026).
 *
 * What is kept: the nine answers, what the visitor typed into the pencil
 * columns and keeper lines, the swap-test ticks, and which screen they were
 * on. Where: this browser's `localStorage`, under one key, for this tool
 * only. Nothing here is ever sent to the server: there is no fetch, no
 * cookie, and no other tool reads the key. (A cross-tool shared profile is a
 * separate, undecided question; do not reuse this key for it.)
 *
 * Everything read back is untrusted: it may be from an older pack, edited by
 * hand or corrupt. `sanitiseSaved` keeps only values the current questions
 * know, so a stale or tampered entry can never reach the engine as an
 * unknown id, and an unreadable one is treated as nothing saved.
 *
 * The page copy that describes this (`SAVED`, `PRIVACY_LINE`, the
 * "Yours to keep" tile and `pencilPrivacy`) is a privacy claim and must stay
 * exactly true of this file.
 *
 * Expiry (Clive, 9 December 2026, replacing "no expiry" of 6 December): the
 * entry carries `changedAt`, the time its content (answers, typed text,
 * ticks) last changed. The screen reached is not content: moving between
 * screens, loading the page or saving identical content leaves `changedAt`
 * alone. Content is compared after cleaning, as the page reads it back, so a
 * pack change or a clean-up of the stored shape is not a change either. On
 * every read, an entry last changed more than `KEPT_ANSWERS_DAYS` ago is
 * removed before anything from it is returned. An entry with no date, an
 * unreadable date or a date in the future is stamped with the time it is
 * read, so it expires `KEPT_ANSWERS_DAYS` after that. An unreadable entry is
 * removed. Every function takes the current time, so tests can set the clock.
 */
import { Q_OFFER, Q_SECTOR, Q_SIZE, Q_SUPPLIERS, Q_SWITCH, Q_WHERE, Q_OWN_QUESTION, SCREENS } from './content/questions'
import { KEPT_ANSWERS_DAYS } from './content/page-copy'
import { EMPTY_ANSWERS, MAX_TEST_QUESTIONS, offeredJobs, offeredQuestions } from './engine'
import type { Answers, JobStatus, PencilNotes } from './types'

export const STORAGE_KEY = 'ss-working-map-starter'
/** Bumped if the saved shape changes; an entry with another version is ignored. */
export const STORAGE_VERSION = 1
/** How long kept answers last after their last change. The one place the period is set is `KEPT_ANSWERS_DAYS`. */
export const KEPT_ANSWERS_MS = KEPT_ANSWERS_DAYS * 24 * 60 * 60 * 1000

/** Where the visitor was: a question screen (0-based) or the result. The intro is never saved. */
export type SavedStage = number | 'result'

export interface SavedState {
  answers: Answers
  pencil: PencilNotes
  /** One boolean per swap-test check, in order. */
  swapTicks: boolean[]
  stage: SavedStage
}

const MAX_PENCIL = 200
/** Job and thing ids are short slugs; any other key (including `__proto__`) is dropped. */
const SAFE_ID = /^[a-z0-9_-]{1,40}$/

const str = (v: unknown, max: number): string => (typeof v === 'string' ? v.slice(0, max) : '')
const oneOf = <T extends string>(v: unknown, ids: readonly T[]): T | null =>
  typeof v === 'string' && (ids as readonly string[]).includes(v) ? (v as T) : null
/** Known ids only, in the visitor's own order (the first test question picked drives a first move), no repeats. */
const someOf = <T extends string>(v: unknown, ids: readonly T[]): T[] =>
  Array.isArray(v) ? [...new Set(v.filter((x): x is T => typeof x === 'string' && (ids as readonly string[]).includes(x)))] : []
const isRecord = (v: unknown): v is Record<string, unknown> => Boolean(v) && typeof v === 'object' && !Array.isArray(v)

export function sanitiseAnswers(raw: unknown): Answers {
  if (!isRecord(raw)) return EMPTY_ANSWERS
  const sector = oneOf(raw.sector, Q_SECTOR.options.map((o) => o.id))
  const questionIds = offeredQuestions({ sector }).map((q) => q.id)
  const jobIds = offeredJobs({ sector }).map((j) => j.id)
  const statuses: JobStatus[] = ['doing_now', 'would_like']
  const jobs: Record<string, JobStatus> = {}
  if (isRecord(raw.jobs)) {
    for (const id of jobIds) {
      const s = oneOf(raw.jobs[id], statuses)
      if (s) jobs[id] = s
    }
  }
  return {
    sector,
    size: oneOf(raw.size, Q_SIZE.options.map((o) => o.id)),
    offer: someOf(raw.offer, Q_OFFER.options.map((o) => o.id)),
    where: someOf(raw.where, Q_WHERE.options.map((o) => o.id)),
    questions: someOf(raw.questions, questionIds).slice(0, MAX_TEST_QUESTIONS),
    ownQuestion: str(raw.ownQuestion, Q_OWN_QUESTION.maxLength),
    suppliers: oneOf(raw.suppliers, Q_SUPPLIERS.options.map((o) => o.id)),
    jobs,
    switch: oneOf(raw.switch, Q_SWITCH.options.map((o) => o.id)),
  }
}

function sanitisePencil(raw: unknown): PencilNotes {
  const out: PencilNotes = { jobs: {}, thingKeepers: {} }
  if (!isRecord(raw)) return out
  if (isRecord(raw.jobs)) {
    for (const [id, v] of Object.entries(raw.jobs)) {
      if (!SAFE_ID.test(id) || !isRecord(v)) continue
      const row = { tool: str(v.tool, MAX_PENCIL), switchIf: str(v.switchIf, MAX_PENCIL), keeper: str(v.keeper, MAX_PENCIL) }
      if (row.tool || row.switchIf || row.keeper) out.jobs[id] = row
    }
  }
  if (isRecord(raw.thingKeepers)) {
    for (const [id, v] of Object.entries(raw.thingKeepers)) {
      if (!SAFE_ID.test(id)) continue
      const name = str(v, MAX_PENCIL)
      if (name) out.thingKeepers[id] = name
    }
  }
  return out
}

/** Parse a stored string. Anything unreadable, or from another storage version, is nothing saved. */
export function sanitiseSaved(text: string | null, swapCount: number): SavedState | null {
  return parseEntry(text, swapCount)?.state ?? null
}

/** The cleaned state and the raw `changedAt` value (unchecked), or null when the text is not a readable entry. */
function parseEntry(text: string | null, swapCount: number): { state: SavedState; changedAt: unknown } | null {
  if (!text) return null
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return null
  }
  if (!isRecord(raw) || raw.v !== STORAGE_VERSION) return null
  const answers = sanitiseAnswers(raw.answers)
  const ticks = Array.isArray(raw.swapTicks) ? raw.swapTicks : []
  const swapTicks = Array.from({ length: swapCount }, (_, i) => ticks[i] === true)
  let stage: SavedStage = 0
  if (raw.stage === 'result') stage = 'result'
  else if (typeof raw.stage === 'number' && Number.isInteger(raw.stage) && raw.stage >= 0 && raw.stage < SCREENS.length) stage = raw.stage
  return { state: { answers, pencil: sanitisePencil(raw.pencil), swapTicks, stage }, changedAt: raw.changedAt }
}

/** True when the state holds anything the visitor chose or typed. */
export function hasContent(state: SavedState): boolean {
  const a = state.answers
  return (
    Boolean(a.sector || a.size || a.suppliers || a.switch || a.ownQuestion) ||
    a.offer.length + a.where.length + a.questions.length + Object.keys(a.jobs).length > 0 ||
    Object.keys(state.pencil.jobs).length + Object.keys(state.pencil.thingKeepers).length > 0 ||
    state.swapTicks.some(Boolean)
  )
}

/** Stable text: object keys sorted, so the same content in another key order compares equal. */
function stable(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(stable).join(',')}]`
  if (value && typeof value === 'object') {
    const entries = Object.entries(value).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${stable(v)}`).join(',')}}`
  }
  return JSON.stringify(value)
}

/**
 * The content that dates an entry: answers, typed text and ticks, cleaned as
 * they would be read back. The screen reached is left out on purpose.
 */
export function contentKey(state: SavedState, swapCount: number): string {
  const cleaned = sanitiseSaved(JSON.stringify({ v: STORAGE_VERSION, ...state }), swapCount)
  if (!cleaned) return ''
  return stable({ answers: cleaned.answers, pencil: cleaned.pencil, swapTicks: cleaned.swapTicks })
}

export function serialiseSaved(state: SavedState, changedAt?: number): string {
  return JSON.stringify(changedAt === undefined ? { v: STORAGE_VERSION, ...state } : { v: STORAGE_VERSION, ...state, changedAt })
}

/** A usable date: a whole number of milliseconds, after 1970 and not after `now`. */
const validDate = (v: unknown, now: number): v is number => typeof v === 'number' && Number.isSafeInteger(v) && v > 0 && v <= now

/** True when an entry last changed at `changedAt` has outlived the keeping period at `now`. */
export const isExpired = (changedAt: number, now: number): boolean => now - changedAt > KEPT_ANSWERS_MS

/**
 * What a read of the stored text means at `now`:
 *   - 'none'   nothing is stored
 *   - 'remove' unreadable, or older than the keeping period: remove it, return nothing
 *   - 'keep'   in date: return it as it is
 *   - 'stamp'  no usable date: return it, and write it back dated `now`
 */
export type ReadOutcome =
  | { kind: 'none' }
  | { kind: 'remove' }
  | { kind: 'keep' | 'stamp'; state: SavedState; changedAt: number }

export function readEntry(text: string | null, swapCount: number, now: number): ReadOutcome {
  if (text === null) return { kind: 'none' }
  const parsed = parseEntry(text, swapCount)
  if (!parsed) return { kind: 'remove' }
  if (!validDate(parsed.changedAt, now)) return { kind: 'stamp', state: parsed.state, changedAt: now }
  if (isExpired(parsed.changedAt, now)) return { kind: 'remove' }
  return { kind: 'keep', state: parsed.state, changedAt: parsed.changedAt }
}

/** The browser's storage, or null where it is blocked (private modes, strict settings). Never throws. */
function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

/**
 * What this tab last knew of its kept entry: the cleaned content and the date
 * of its last change. A tab keeps it so that, if another tab removes the
 * entry (as expired), a later write here cannot put the same answers back
 * with a new date (fact-check A5, 9 December 2026).
 */
export interface KeptDate {
  key: string
  changedAt: number
}

/**
 * Read the kept answers with their date. An expired or unreadable entry is
 * removed first and nothing is returned; an undated one is stamped with `now`.
 */
export function loadSavedEntry(swapCount: number, now: number = Date.now()): { state: SavedState; changedAt: number } | null {
  try {
    const s = storage()
    if (!s) return null
    const outcome = readEntry(s.getItem(STORAGE_KEY), swapCount, now)
    if (outcome.kind === 'none') return null
    if (outcome.kind === 'remove') {
      s.removeItem(STORAGE_KEY)
      return null
    }
    if (outcome.kind === 'stamp') {
      try {
        s.setItem(STORAGE_KEY, serialiseSaved(outcome.state, outcome.changedAt))
      } catch {
        // Storage full: the entry is still returned for this visit.
      }
    }
    return { state: outcome.state, changedAt: outcome.changedAt }
  } catch {
    return null
  }
}

/** Read the kept answers (see `loadSavedEntry`). */
export function loadSaved(swapCount: number, now: number = Date.now()): SavedState | null {
  return loadSavedEntry(swapCount, now)?.state ?? null
}

/** What a tab knows after a read: the entry found, or (when none) what it knew before. */
export function knownAfterRead(
  entry: { state: SavedState; changedAt: number } | null,
  before: KeptDate | null,
  swapCount: number,
): KeptDate | null {
  return entry ? { key: contentKey(entry.state, swapCount), changedAt: entry.changedAt } : before
}

/**
 * Keep the state. `changedAt` moves to `now` only when the content differs
 * from what is stored (compared cleaned); otherwise the stored date stays,
 * however old. Nothing is written when the text would not change.
 *
 * `known` is what this tab last read or wrote. When the stored entry is gone
 * or different but the content is what this tab knew, the known date is kept,
 * and if that date is already past the keeping period nothing is written: a
 * write never puts back answers whose last change is older than the period.
 * Returns what the tab knows after the call.
 */
export function writeSaved(state: SavedState, now: number = Date.now(), known: KeptDate | null = null): KeptDate | null {
  try {
    const s = storage()
    if (!s) return known
    if (!hasContent(state)) {
      s.removeItem(STORAGE_KEY)
      return null
    }
    const swapCount = state.swapTicks.length
    const key = contentKey(state, swapCount)
    const previousText = s.getItem(STORAGE_KEY)
    const previous = parseEntry(previousText, swapCount)
    const sameContent = previous !== null && contentKey(previous.state, swapCount) === key
    let changedAt = now
    if (sameContent && validDate(previous.changedAt, now)) {
      changedAt = previous.changedAt
    } else if (!sameContent && known && known.key === key && validDate(known.changedAt, now)) {
      if (isExpired(known.changedAt, now)) return known
      changedAt = known.changedAt
    }
    const text = serialiseSaved(state, changedAt)
    if (text !== previousText) s.setItem(STORAGE_KEY, text)
    return { key, changedAt }
  } catch {
    // Storage full or blocked: the tool still works for this visit.
    return known
  }
}

/**
 * A screen move: record the screen reached, and nothing else. Writes only when
 * the stored entry holds exactly these answers (compared cleaned) and is not
 * past the keeping period; the date is left as it is. Never creates, restores,
 * replaces or removes an entry (fact-check F6, 9 December 2026).
 */
export function writeStage(state: SavedState, now: number = Date.now()): void {
  try {
    const s = storage()
    if (!s) return
    const swapCount = state.swapTicks.length
    const previousText = s.getItem(STORAGE_KEY)
    const previous = parseEntry(previousText, swapCount)
    if (!previous || !hasContent(state)) return
    if (contentKey(previous.state, swapCount) !== contentKey(state, swapCount)) return
    const dated = validDate(previous.changedAt, now)
    if (dated && isExpired(previous.changedAt as number, now)) return
    const text = serialiseSaved(
      { ...previous.state, stage: state.stage },
      typeof previous.changedAt === 'number' ? previous.changedAt : undefined,
    )
    if (text !== previousText) s.setItem(STORAGE_KEY, text)
  } catch {
    // Storage full or blocked: the tool still works for this visit.
  }
}

export function clearSaved(): void {
  try {
    storage()?.removeItem(STORAGE_KEY)
  } catch {
    // Nothing to clear.
  }
}
