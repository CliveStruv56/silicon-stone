'use client'

/**
 * Working Map Starter: intro, three question screens, result.
 *
 * Runs entirely in the browser. Answers, anything typed and the swap-test
 * ticks are kept in this browser's local storage (`saved-answers.ts`) so a
 * refresh does not lose them; the visitor can clear them. Nothing is sent to
 * a server and no cookie is set. No email is needed to see, print or download
 * the result; the newsletter card below the result is optional and sends only
 * the address typed into it. The result comes from `buildWorkingMap()`, a
 * deterministic rule pack; no language model is used.
 */
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { buildWorkingMap, EMPTY_ANSWERS } from '@/lib/working-map/engine'
import { fill } from '@/lib/working-map/labels'
import { workingMapMarkdown } from '@/lib/working-map/markdown'
import { EXAMPLES as EXAMPLE_CASES } from '@/lib/working-map/content/examples'
import { DOWNLOAD_FILENAME, EXAMPLES, HERO, METHOD, PRIVACY_LINE, SAVED, TILES } from '@/lib/working-map/content/page-copy'
import { SCREENS } from '@/lib/working-map/content/questions'
import { SWAP_TEST } from '@/lib/working-map/content/result-copy'
import { clearSaved, hasContent, loadSaved, writeSaved, type SavedStage } from '@/lib/working-map/saved-answers'
import { ToolSubscribeCard } from '@/components/tools/ToolSubscribeCard'
import { SITE_URL } from '@/lib/site'
import type { Answers, PencilNotes } from '@/lib/working-map/types'
import { QuestionScreens, type Patch } from './QuestionScreens'
import { WorkingMapResultView } from './WorkingMapResult'

type Stage = 'intro' | number | 'result'

const EMPTY_PENCIL: PencilNotes = { jobs: {}, thingKeepers: {} }
const noTicks = () => SWAP_TEST.map(() => false)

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

function SavedNotice({ saved, cleared, onResume, onClear }: { saved: boolean; cleared: boolean; onResume: () => void; onClear: () => void }) {
  if (cleared) {
    return (
      <p role="status" className="mb-6 rounded-md border border-border-subtle bg-stone-charcoal/60 p-3 text-sm text-text-primary">
        {SAVED.cleared}
      </p>
    )
  }
  if (!saved) return null
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-md border border-stone-teal/40 bg-stone-teal/5 p-3 sm:flex-row sm:items-center">
      <p className="flex-1 text-sm text-text-primary">{SAVED.found}</p>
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
            <h1 className="mb-3 text-3xl font-bold text-text-primary sm:text-4xl">{HERO.title}</h1>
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
  const [stage, setStage] = useState<Stage>('intro')
  const [answers, setAnswers] = useState<Answers>(EMPTY_ANSWERS)
  const [pencil, setPencil] = useState<PencilNotes>(EMPTY_PENCIL)
  const [swapTicks, setSwapTicks] = useState<boolean[]>(noTicks)
  /** 'example' while an unchanged worked example is on screen: it is never saved over the visitor's own answers. */
  const [source, setSource] = useState<'own' | 'example'>('own')
  const [loaded, setLoaded] = useState(false)
  const [cleared, setCleared] = useState(false)
  /** The last question screen or result, so the intro's "carry on" returns there. */
  const lastStage = useRef<SavedStage>(0)

  const result = useMemo(() => (stage === 'result' ? buildWorkingMap(answers) : null), [stage, answers])

  // Read anything this browser kept from an earlier visit, once, after the first render.
  useEffect(() => {
    const saved = loadSaved(SWAP_TEST.length)
    if (saved && hasContent(saved)) {
      setAnswers(saved.answers)
      setPencil(saved.pencil)
      setSwapTicks(saved.swapTicks)
      lastStage.current = saved.stage
      setStage(saved.stage)
    }
    setLoaded(true)
  }, [])

  useEffect(() => {
    if (stage !== 'intro') lastStage.current = stage
  }, [stage])

  // Keep the visitor's own answers in this browser. Never before the first read, and never an unchanged example.
  useEffect(() => {
    if (!loaded || source !== 'own') return
    writeSaved({ answers, pencil, swapTicks, stage: stage === 'intro' ? lastStage.current : stage })
  }, [loaded, source, answers, pencil, swapTicks, stage])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [stage])

  const own = useCallback(() => {
    setSource('own')
    setCleared(false)
  }, [])

  const patch: Patch = (p) => {
    own()
    setAnswers((a) => ({ ...a, ...(typeof p === 'function' ? p(a) : p) }))
  }
  const editPencil = (p: PencilNotes) => {
    own()
    setPencil(p)
  }
  const toggleTick = (i: number) => {
    own()
    setSwapTicks((t) => t.map((v, j) => (j === i ? !v : v)))
  }
  const clearAll = () => {
    clearSaved()
    setAnswers(EMPTY_ANSWERS)
    setPencil(EMPTY_PENCIL)
    setSwapTicks(noTicks())
    setSource('own')
    lastStage.current = 0
    setCleared(true)
    setStage('intro')
  }

  /** Leaving an unchanged example: put the visitor's own kept answers (if any) back, without clearing them. */
  const leaveExample = () => {
    const saved = loadSaved(SWAP_TEST.length)
    setAnswers(saved?.answers ?? EMPTY_ANSWERS)
    setPencil(saved?.pencil ?? EMPTY_PENCIL)
    setSwapTicks(saved?.swapTicks ?? noTicks())
    lastStage.current = saved?.stage ?? 0
    setSource('own')
    setStage('intro')
  }

  if (stage === 'intro') {
    const hasAnswers = loaded && hasContent({ answers, pencil, swapTicks, stage: 0 })
    return (
      <Intro
        notice={<SavedNotice saved={hasAnswers} cleared={cleared} onResume={() => setStage(lastStage.current)} onClear={clearAll} />}
        onStart={() => {
          setCleared(false)
          setStage(0)
        }}
        onExample={(a) => {
          setAnswers(structuredClone(a))
          setPencil(EMPTY_PENCIL)
          setSwapTicks(noTicks())
          setSource('example')
          setCleared(false)
          setStage('result')
        }}
      />
    )
  }

  if (typeof stage === 'number') {
    return (
      <QuestionScreens
        screen={stage}
        answers={answers}
        patch={patch}
        onBack={() => setStage(stage === 0 ? 'intro' : stage - 1)}
        onNext={() => setStage(stage === SCREENS.length - 1 ? 'result' : stage + 1)}
      />
    )
  }

  return (
    <>
      <WorkingMapResultView
        result={result!}
        pencil={pencil}
        setPencil={editPencil}
        swapTicks={swapTicks}
        onToggleTick={toggleTick}
        isExample={source === 'example'}
        onPrint={() => window.print()}
        onDownload={() =>
          downloadText(
            workingMapMarkdown(result!, pencil, { date: today(), siteUrl: SITE_URL, swapTicks }),
            fill(DOWNLOAD_FILENAME, { date: today() }),
          )
        }
        onEdit={() => setStage(0)}
        onRestart={source === 'example' ? leaveExample : clearAll}
      />
      {/* Optional, below the result, never needed to see, print or download it. It sends only the address typed into it. */}
      <div className="mx-auto max-w-5xl px-4 pb-6 sm:px-6 lg:px-8 print:hidden">
        <ToolSubscribeCard tool="working-map-starter" />
      </div>
    </>
  )
}
