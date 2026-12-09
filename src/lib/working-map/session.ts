/**
 * Who owns what is on screen, and so what may be written to the browser's
 * kept answers (Clive, 8 December 2026, after the round-two fact-check B2).
 *
 * The property this file holds, and `session.test.ts` proves:
 *
 *   A visitor's kept answers are only ever replaced after the visitor has
 *   been told and has agreed, or when they clear them.
 *
 * How: the screen is in one of three states.
 *   - 'own'             the visitor's own answers. Every change is saved.
 *   - 'example'         a worked example, not yet changed. Never saved.
 *   - 'example-changed' a worked example the visitor has changed while
 *                       answers are already kept. Still never saved. The
 *                       page tells the visitor that saving would replace
 *                       their kept answers and asks. Only `replace-kept`
 *                       (the visitor agreeing) makes it 'own'.
 * An example changed when nothing is kept becomes 'own' straight away: there
 * is nothing to replace. Leaving an example always puts the kept answers back.
 *
 * Kept answers can expire, or be cleared in another tab, while a changed
 * example is open (fact-check F2, 9 December 2026). So 'example-changed'
 * lasts only while the latest read still finds answers kept: any read that
 * finds nothing (the next edit, or pressing "Keep my saved answers") makes
 * the example the visitor's own, as if nothing had been kept to begin with.
 *
 * Only a real change writes the content (fact-check F6, 9 December 2026).
 * `changes` counts the visitor's own changes to their answers, notes and
 * ticks in this tab (and their agreeing to make a changed example their
 * own). The page writes the content only when it has moved since the last
 * write; a screen move alone may only update the screen recorded on an entry
 * that already holds exactly this tab's answers (`writeStage`), so it never
 * creates, restores, replaces or removes the entry another tab left.
 *
 * Pure: the component reads the browser's storage and passes in what it
 * found (`kept`, `saved`); nothing here touches storage.
 */
import { SWAP_TEST } from './content/result-copy'
import { EMPTY_ANSWERS } from './engine'
import { hasContent, type SavedStage, type SavedState } from './saved-answers'
import type { Answers, PencilNotes } from './types'

export type Source = 'own' | 'example' | 'example-changed'

export interface Session {
  answers: Answers
  pencil: PencilNotes
  swapTicks: boolean[]
  source: Source
  /** The browser's storage has been read once. Nothing is written before that. */
  loaded: boolean
  /** How many real changes this tab has made to the visitor's own answers (see above). */
  changes: number
}

export type AnswersPatch = Partial<Answers> | ((current: Answers) => Partial<Answers>)

export type Edit =
  | { kind: 'answers'; patch: AnswersPatch }
  | { kind: 'pencil'; pencil: PencilNotes }
  | { kind: 'tick'; index: number }

export type SessionAction =
  | { type: 'loaded'; saved: SavedState | null }
  | { type: 'open-example'; answers: Answers }
  | { type: 'edit'; edit: Edit; /** True when this browser already holds the visitor's kept answers. */ kept: boolean }
  | { type: 'replace-kept' }
  | { type: 'leave-example'; saved: SavedState | null }
  /** The visitor pressed "Keep my saved answers"; `saved` is what a read found at that moment. */
  | { type: 'keep-kept'; saved: SavedState | null }
  | { type: 'clear' }

export const EMPTY_PENCIL: PencilNotes = { jobs: {}, thingKeepers: {} }
export const noTicks = (): boolean[] => SWAP_TEST.map(() => false)

export const initialSession = (): Session => ({
  answers: EMPTY_ANSWERS,
  pencil: EMPTY_PENCIL,
  swapTicks: noTicks(),
  source: 'own',
  loaded: false,
  changes: 0,
})

const fromSaved = (saved: SavedState | null) => ({
  answers: saved?.answers ?? EMPTY_ANSWERS,
  pencil: saved?.pencil ?? EMPTY_PENCIL,
  swapTicks: saved?.swapTicks ?? noTicks(),
})

export function sessionReducer(s: Session, action: SessionAction): Session {
  switch (action.type) {
    case 'loaded':
      return action.saved && hasContent(action.saved)
        ? { ...fromSaved(action.saved), source: 'own', loaded: true, changes: s.changes }
        : { ...s, loaded: true }
    case 'open-example':
      return {
        answers: structuredClone(action.answers),
        pencil: EMPTY_PENCIL,
        swapTicks: noTicks(),
        source: 'example',
        loaded: s.loaded,
        changes: s.changes,
      }
    case 'edit': {
      const { edit } = action
      const next: Session = { ...s }
      if (edit.kind === 'answers') {
        next.answers = { ...s.answers, ...(typeof edit.patch === 'function' ? edit.patch(s.answers) : edit.patch) }
      } else if (edit.kind === 'pencil') {
        next.pencil = edit.pencil
      } else {
        next.swapTicks = s.swapTicks.map((v, j) => (j === edit.index ? !v : v))
      }
      // An example becomes the visitor's own only when nothing is kept, so there is nothing to replace.
      // Re-decided on every edit: kept answers that expired since the last one no longer hold it back.
      if (s.source !== 'own') next.source = action.kept ? 'example-changed' : 'own'
      if (next.source === 'own') next.changes = s.changes + 1
      return next
    }
    case 'replace-kept':
      return s.source === 'example-changed' ? { ...s, source: 'own', changes: s.changes + 1 } : s
    case 'leave-example':
      return s.source === 'own' ? s : { ...fromSaved(action.saved), source: 'own', loaded: s.loaded, changes: s.changes }
    case 'keep-kept':
      if (s.source !== 'example-changed') return s
      // The kept answers are gone (expired, or cleared elsewhere): nothing to go back to, so the example is now theirs.
      if (!keptAnswers(action.saved)) return { ...s, source: 'own', changes: s.changes + 1 }
      return { ...fromSaved(action.saved), source: 'own', loaded: s.loaded, changes: s.changes }
    case 'clear':
      return { ...s, answers: EMPTY_ANSWERS, pencil: EMPTY_PENCIL, swapTicks: noTicks(), source: 'own' }
  }
}

/** What to write to the browser right now: the visitor's own answers once storage has been read, otherwise nothing. */
/** True when a read found the visitor's own answers kept. */
export const keptAnswers = (saved: SavedState | null): saved is SavedState => Boolean(saved && hasContent(saved))

export function savePlan(s: Session, stage: SavedStage): SavedState | null {
  if (!s.loaded || s.source !== 'own') return null
  return { answers: s.answers, pencil: s.pencil, swapTicks: s.swapTicks, stage }
}

/**
 * How the page saves after a session or screen update: 'content' when this tab
 * has made a real change since its last content write (`savedChanges`), so the
 * entry is written or removed; otherwise 'stage', which only updates the screen
 * on an entry already holding exactly these answers; null when nothing may be
 * written at all (see `savePlan`).
 */
export function saveStep(
  s: Session,
  stage: SavedStage,
  savedChanges: number,
): { kind: 'content' | 'stage'; plan: SavedState } | null {
  const plan = savePlan(s, stage)
  if (!plan) return null
  return { kind: s.changes !== savedChanges ? 'content' : 'stage', plan }
}

/** True while the page must ask before anything is saved. */
export const needsReplaceAnswer = (s: Session): boolean => s.source === 'example-changed'
