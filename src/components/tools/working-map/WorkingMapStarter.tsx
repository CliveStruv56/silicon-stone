'use client'

/**
 * Working Map Starter: intro, three question screens, result.
 *
 * Runs entirely in the browser. Answers, anything typed and the swap-test
 * ticks are kept in this browser's local storage (`saved-answers.ts`) so a
 * refresh does not lose them; the visitor can clear them, and they are
 * removed on the first read more than `KEPT_ANSWERS_DAYS` after their last
 * change (Clive, 9 December 2026). Nothing is sent to
 * a server and no cookie is set. No email is needed to see, print or download
 * the result; the newsletter card below the result is optional and sends only
 * the address typed into it. The result comes from `buildWorkingMap()`, a
 * deterministic rule pack; no language model is used.
 *
 * Kept answers are only ever replaced after the visitor has been told and has
 * agreed, or when they clear them. A worked example is never saved; changing
 * one while answers are kept shows `ReplaceNotice` and still saves nothing
 * until the visitor agrees. The rules are in `session.ts`.
 */
import { useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { buildWorkingMap } from '@/lib/working-map/engine'
import { fill } from '@/lib/working-map/labels'
import { workingMapMarkdown } from '@/lib/working-map/markdown'
import { EXAMPLES as EXAMPLE_CASES } from '@/lib/working-map/content/examples'
import { DOWNLOAD_FILENAME, EXAMPLES, HERO, METHOD, PRIVACY_LINE, REPLACE, SAVED, TILES } from '@/lib/working-map/content/page-copy'
import { SCREENS } from '@/lib/working-map/content/questions'
import { SWAP_TEST } from '@/lib/working-map/content/result-copy'
import {
  clearSaved,
  hasContent,
  knownAfterRead,
  loadSavedEntry,
  writeSaved,
  writeStage,
  type KeptDate,
  type SavedStage,
  type SavedState,
} from '@/lib/working-map/saved-answers'
import { initialSession, keptAnswers, needsReplaceAnswer, saveStep, sessionReducer, type Edit } from '@/lib/working-map/session'
import { ToolSubscribeCard } from '@/components/tools/ToolSubscribeCard'
import { SITE_URL } from '@/lib/site'
import type { Answers, PencilNotes } from '@/lib/working-map/types'
import { QuestionScreens, type Patch } from './QuestionScreens'
import { WorkingMapResultView } from './WorkingMapResult'

type Stage = 'intro' | number | 'result'

function downloadText(text: string, filename: string) {
  const blob = new Blob([text], { type: 'text/markdown;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

const today = () => new Date().toISOString().slice(0, 10)

/**
 * Focus target for a screen change. On every screen the first element
 * carrying this attribute is where focus goes when the visitor moves to it:
 * the intro's notice if one shows, otherwise the screen's h1. Focus on a
 * heading makes a screen reader read it, so the change is announced without
 * a second live region.
 */
const FOCUS_MARK = 'data-wm-focus'
const focusTarget = { [FOCUS_MARK]: '', tabIndex: -1 } as const

function SavedNotice({ saved, cleared, onResume, onClear }: { saved: boolean; cleared: boolean; onResume: () => void; onClear: () => void }) {
  if (cleared) {
    return (
      <p role="status" {...focusTarget} className="mb-6 rounded-md border border-border-subtle bg-stone-charcoal/60 p-3 text-sm text-text-primary focus:outline-none">
        {SAVED.cleared}
      </p>
    )
  }
  if (!saved) return null
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-md border border-stone-teal/40 bg-stone-teal/5 p-3 sm:flex-row sm:items-center">
      <p {...focusTarget} className="flex-1 text-sm text-text-primary focus:outline-none">{SAVED.found}</p>
      <div className="flex flex-wrap gap-2">
        <Button type="button" size="sm" onClick={onResume} className="bg-stone-teal text-ink-on-accent hover:bg-stone-teal/90">
          {SAVED.resume}
        </Button>
        <Button type="button" size="sm" variant="outline" onClick={onClear}>
          {SAVED.clear}
        </Button>
      </div>
    </div>
  )
}

/**
 * The replace notice. It must be in view wherever the visitor can type or
 * answer while changes to an example are not being saved, on the result and on
 * every question screen. So the bar is `sticky` and a direct child of the
 * page's tall content column (a sticky element only sticks inside its parent,
 * so it must not sit in a wrapper that holds nothing else). The bar itself is
 * always mounted and empty when there is nothing to say, so the polite live
 * region announces the notice when it appears. Compact, opaque, hidden in print.
 * It sits above the site header (which is itself sticky, and returns on a
 * phone when the visitor scrolls up). While it shows, the page's scroll
 * padding is the taller of the bar and the site header (the header's height
 * changes with the width: 64, 93 and 70px at 768, 1024 and 1280), so a field
 * scrolled or tabbed to is never left under either.
 */
function ReplaceBar({ show, onReplace, onKeep }: { show: boolean; onReplace: () => void; onKeep: () => void }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = document.documentElement
    const el = ref.current
    if (!show || !el) return
    // The site header: the page's only header outside <main>.
    const header = document.querySelector<HTMLElement>('header:not(main header)')
    const apply = () => root.style.setProperty('scroll-padding-top', `${Math.max(el.offsetHeight, header?.offsetHeight ?? 0)}px`)
    apply()
    const ro = new ResizeObserver(apply)
    ro.observe(el)
    if (header) ro.observe(header)
    return () => {
      ro.disconnect()
      root.style.removeProperty('scroll-padding-top')
    }
  }, [show])
  return (
    <div ref={ref} role="status" aria-live="polite" className="sticky top-0 z-[60] print:hidden">
      {show && (
        <div className="border-b border-silicon-amber/60 bg-slate-deep shadow-md">
          <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 py-2 sm:flex-row sm:items-center sm:gap-4 sm:px-6 lg:px-8">
            <p className="flex-1 text-sm leading-snug text-text-primary">{REPLACE.notice}</p>
            <div className="flex flex-wrap gap-2">
              <Button type="button" size="sm" onClick={onKeep} className="bg-stone-teal text-ink-on-accent hover:bg-stone-teal/90">
                {REPLACE.keep}
              </Button>
              <Button type="button" size="sm" variant="outline" onClick={onReplace}>
                {REPLACE.replace}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

function Intro({
  onStart,
  onExample,
  notice,
}: {
  onStart: () => void
  onExample: (answers: Answers) => void
  notice: React.ReactNode
}) {
  return (
    <>
      <section className="border-b border-border-subtle bg-slate-deep py-10 lg:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl">
            {notice}
            <Badge variant="outline" className="mb-4 border-stone-teal text-stone-teal">
              {HERO.badge}
            </Badge>
            <h1 {...focusTarget} className="mb-3 text-3xl font-bold text-text-primary focus:outline-none sm:text-4xl">{HERO.title}</h1>
            <p className="max-w-3xl text-lg text-text-muted">{HERO.intro}</p>
            <p className="mt-2 max-w-3xl text-text-muted">{HERO.use}</p>
            <p className="mt-4 max-w-3xl border-l-4 border-silicon-amber pl-4 text-text-primary">{HERO.point}</p>
            <div className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {TILES.map(([title, copy]) => (
                <div key={title} className="rounded-lg border border-border-subtle bg-stone-charcoal/60 p-4">
                  <div className="text-sm font-semibold text-text-primary">{title}</div>
                  <div className="mt-1 text-xs text-text-muted">{copy}</div>
                </div>
              ))}
            </div>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
              <Button type="button" size="lg" onClick={onStart} className="bg-stone-teal text-ink-on-accent hover:bg-stone-teal/90">
                {HERO.start}
              </Button>
              <p className="text-sm text-text-muted">{PRIVACY_LINE}</p>
            </div>
            <p className="mt-5 text-sm text-text-muted opacity-80">{HERO.disclaimer}</p>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <h2 className="mb-2 text-2xl font-bold text-text-primary">{METHOD.title}</h2>
        <p className="mb-6 max-w-3xl text-text-muted">{METHOD.intro}</p>
        <ol className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {METHOD.steps.map(([title, body], i) => (
            <li key={title} className="border-t border-border-subtle pt-4">
              <div className="mb-1 font-mono text-xs uppercase tracking-wider text-stone-teal">
                {i < METHOD.steps.length - 1 ? i + 1 : '✓'}
              </div>
              <h3 className="mb-1 font-semibold text-text-primary">{title}</h3>
              <p className="text-sm leading-relaxed text-text-muted">{body}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-12 sm:px-6 lg:px-8">
        <h2 className="mb-2 text-2xl font-bold text-text-primary">{EXAMPLES.title}</h2>
        <p className="mb-6 max-w-3xl text-text-muted">{EXAMPLES.intro}</p>
        <ul className="grid gap-4 md:grid-cols-3">
          {EXAMPLE_CASES.map((e) => (
            <li key={e.id} className="flex flex-col rounded-lg border border-border-subtle bg-stone-charcoal p-4">
              <h3 className="font-semibold text-text-primary">{e.title}</h3>
              <p className="mt-1 flex-1 text-sm text-text-muted">{e.summary}</p>
              <Button type="button" variant="outline" className="mt-4 self-start" onClick={() => onExample(e.answers)}>
                {EXAMPLES.button}
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </>
  )
}

export function WorkingMapStarter() {
  const [stage, setStageNow] = useState<Stage>('intro')
  /** Counts the visitor's own moves, so focus moves only for them, never for the restore on load. */
  const [arrivals, setArrivals] = useState(0)
  const arrived = useRef(0)
  const setStage = (next: Stage) => {
    setArrivals((n) => n + 1)
    setStageNow(next)
  }
  const [session, dispatch] = useReducer(sessionReducer, undefined, initialSession)
  const { answers, pencil, swapTicks, source } = session
  const [cleared, setCleared] = useState(false)
  /** The last question screen or result, so the intro's "carry on" returns there. */
  const lastStage = useRef<SavedStage>(0)
  /** What this tab last read or wrote of its kept answers, so a write never brings back expired ones. */
  const known = useRef<KeptDate | null>(null)
  /** Read the kept answers now (an expired entry is removed by the read). */
  const readKept = (): SavedState | null => {
    const entry = loadSavedEntry(SWAP_TEST.length)
    known.current = knownAfterRead(entry, known.current, SWAP_TEST.length)
    return entry?.state ?? null
  }

  const result = useMemo(() => (stage === 'result' ? buildWorkingMap(answers) : null), [stage, answers])

  // Read anything this browser kept from an earlier visit, once, after the first render.
  useEffect(() => {
    const saved = readKept()
    if (saved && hasContent(saved)) {
      lastStage.current = saved.stage
      // Restored, not moved to: the page does not take focus on load.
      setStageNow(saved.stage)
    }
    dispatch({ type: 'loaded', saved })
  }, [])

  useEffect(() => {
    if (stage !== 'intro') lastStage.current = stage
  }, [stage])

  // Keep the visitor's own answers in this browser. `savePlan` says nothing to write before the first read,
  // for an example, or for an example that has been changed and not yet agreed to replace the kept answers.
  // Only a real change in this tab writes the content; a screen move only updates the screen on an entry that
  // already holds exactly these answers, so it never brings back or removes what another tab cleared or wrote.
  const savedChanges = useRef(0)
  useEffect(() => {
    const step = saveStep(session, stage === 'intro' ? lastStage.current : stage, savedChanges.current)
    if (!step) return
    if (step.kind === 'stage') return writeStage(step.plan)
    known.current = writeSaved(step.plan, Date.now(), known.current)
    savedChanges.current = session.changes
  }, [session, stage])

  // Each new screen starts at the top. When the visitor moved there, focus goes to its start (see FOCUS_MARK).
  useEffect(() => {
    window.scrollTo({ top: 0 })
    if (arrivals === arrived.current) return
    arrived.current = arrivals
    document.querySelector<HTMLElement>(`[${FOCUS_MARK}]`)?.focus({ preventScroll: true })
  }, [stage, arrivals])

  /** Is anything of the visitor's already kept in this browser? Read at the moment of the change. */
  const keptNow = () => keptAnswers(readKept())
  const edit = (e: Edit) => {
    setCleared(false)
    dispatch({ type: 'edit', edit: e, kept: keptNow() })
  }

  const patch: Patch = (p) => edit({ kind: 'answers', patch: p })
  const editPencil = (p: PencilNotes) => edit({ kind: 'pencil', pencil: p })
  const toggleTick = (i: number) => edit({ kind: 'tick', index: i })
  const clearAll = () => {
    clearSaved()
    known.current = null
    dispatch({ type: 'clear' })
    lastStage.current = 0
    setCleared(true)
    setStage('intro')
  }

  /** Leaving a worked example, changed or not: the visitor's own kept answers (if any) come back, untouched. */
  const leaveExample = () => {
    const saved = readKept()
    dispatch({ type: 'leave-example', saved })
    lastStage.current = saved?.stage ?? 0
    setStage('intro')
  }
  /** "Keep my saved answers": back to them if they are still kept; if they have gone, the example simply becomes the visitor's own. */
  const keepKept = () => {
    const saved = readKept()
    dispatch({ type: 'keep-kept', saved })
    if (!keptAnswers(saved)) return
    lastStage.current = saved.stage
    setStage('intro')
  }
  const bar = <ReplaceBar show={needsReplaceAnswer(session)} onReplace={() => dispatch({ type: 'replace-kept' })} onKeep={keepKept} />

  if (stage === 'intro') {
    const hasAnswers = session.loaded && source === 'own' && hasContent({ answers, pencil, swapTicks, stage: 0 })
    return (
      <Intro
        notice={<SavedNotice saved={hasAnswers} cleared={cleared} onResume={() => setStage(lastStage.current)} onClear={clearAll} />}
        onStart={() => {
          setCleared(false)
          setStage(0)
        }}
        onExample={(a) => {
          dispatch({ type: 'open-example', answers: a })
          setCleared(false)
          setStage('result')
        }}
      />
    )
  }

  if (typeof stage === 'number') {
    return (
      <>
        {bar}
        <QuestionScreens
          screen={stage}
          answers={answers}
          patch={patch}
          // Back from the first screen on an example is leaving it: the visitor's own kept answers return.
          onBack={() => (stage > 0 ? setStage(stage - 1) : source === 'own' ? setStage('intro') : leaveExample())}
          onNext={() => setStage(stage === SCREENS.length - 1 ? 'result' : stage + 1)}
        />
      </>
    )
  }

  return (
    <>
      {bar}
      <WorkingMapResultView
        result={result!}
        pencil={pencil}
        setPencil={editPencil}
        swapTicks={swapTicks}
        onToggleTick={toggleTick}
        isExample={source !== 'own'}
        onPrint={() => window.print()}
        onDownload={() =>
          downloadText(
            workingMapMarkdown(result!, pencil, { date: today(), siteUrl: SITE_URL, swapTicks }),
            fill(DOWNLOAD_FILENAME, { date: today() }),
          )
        }
        onEdit={() => setStage(0)}
        onRestart={source === 'own' ? clearAll : leaveExample}
      />
      {/* Optional, below the result, never needed to see, print or download it. It sends only the address typed into it. */}
      <div className="mx-auto max-w-5xl px-4 pb-6 sm:px-6 lg:px-8 print:hidden">
        <ToolSubscribeCard tool="working-map-starter" />
      </div>
    </>
  )
}
