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
 */
import { Q_OFFER, Q_SECTOR, Q_SIZE, Q_SUPPLIERS, Q_SWITCH, Q_WHERE, Q_OWN_QUESTION, SCREENS } from './content/questions'
import { EMPTY_ANSWERS, MAX_TEST_QUESTIONS, offeredJobs, offeredQuestions } from './engine'
import type { Answers, JobStatus, PencilNotes } from './types'

export const STORAGE_KEY = 'ss-working-map-starter'
/** Bumped if the saved shape changes; an entry with another version is ignored. */
export const STORAGE_VERSION = 1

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
  return { answers, pencil: sanitisePencil(raw.pencil), swapTicks, stage }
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

export function serialiseSaved(state: SavedState): string {
  return JSON.stringify({ v: STORAGE_VERSION, ...state })
}

/** The browser's storage, or null where it is blocked (private modes, strict settings). Never throws. */
function storage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

export function loadSaved(swapCount: number): SavedState | null {
  try {
    return sanitiseSaved(storage()?.getItem(STORAGE_KEY) ?? null, swapCount)
  } catch {
    return null
  }
}

export function writeSaved(state: SavedState): void {
  try {
    const s = storage()
    if (!s) return
    if (hasContent(state)) s.setItem(STORAGE_KEY, serialiseSaved(state))
    else s.removeItem(STORAGE_KEY)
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
