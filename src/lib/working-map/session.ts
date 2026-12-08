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
  | { type: 'clear' }

export const EMPTY_PENCIL: PencilNotes = { jobs: {}, thingKeepers: {} }
export const noTicks = (): boolean[] => SWAP_TEST.map(() => false)

export const initialSession = (): Session => ({
  answers: EMPTY_ANSWERS,
  pencil: EMPTY_PENCIL,
  swapTicks: noTicks(),
  source: 'own',
  loaded: false,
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
        ? { ...fromSaved(action.saved), source: 'own', loaded: true }
        : { ...s, loaded: true }
    case 'open-example':
      return {
        answers: structuredClone(action.answers),
        pencil: EMPTY_PENCIL,
        swapTicks: noTicks(),
        source: 'example',
        loaded: s.loaded,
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
      // The only place an example becomes the visitor's own: nothing kept, so nothing to replace.
      if (s.source === 'example') next.source = action.kept ? 'example-changed' : 'own'
      return next
    }
    case 'replace-kept':
      return s.source === 'example-changed' ? { ...s, source: 'own' } : s
    case 'leave-example':
      return s.source === 'own' ? s : { ...fromSaved(action.saved), source: 'own', loaded: s.loaded }
    case 'clear':
      return { ...s, answers: EMPTY_ANSWERS, pencil: EMPTY_PENCIL, swapTicks: noTicks(), source: 'own' }
  }
}

/** What to write to the browser right now: the visitor's own answers once storage has been read, otherwise nothing. */
export function savePlan(s: Session, stage: SavedStage): SavedState | null {
  if (!s.loaded || s.source !== 'own') return null
  return { answers: s.answers, pencil: s.pencil, swapTicks: s.swapTicks, stage }
}

/** True while the page must ask before anything is saved. */
export const needsReplaceAnswer = (s: Session): boolean => s.source === 'example-changed'
