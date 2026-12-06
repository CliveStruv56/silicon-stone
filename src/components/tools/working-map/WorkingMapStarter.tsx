'use client'

/**
 * Working Map Starter: intro, three question screens, result.
 *
 * Runs entirely in the browser. Answers and anything typed live in React
 * state only: no email is asked for, nothing is sent to a server, and nothing
 * is written to cookies or browser storage. The result comes from
 * `buildWorkingMap()`, a deterministic rule pack; no language model is used.
 */
import { useEffect, useMemo, useState } from 'react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { buildWorkingMap, EMPTY_ANSWERS } from '@/lib/working-map/engine'
import { fill } from '@/lib/working-map/labels'
import { workingMapMarkdown } from '@/lib/working-map/markdown'
import { EXAMPLES as EXAMPLE_CASES } from '@/lib/working-map/content/examples'
import { DOWNLOAD_FILENAME, EXAMPLES, HERO, METHOD, PRIVACY_LINE, TILES } from '@/lib/working-map/content/page-copy'
import { SCREENS } from '@/lib/working-map/content/questions'
import { SITE_URL } from '@/lib/site'
import type { Answers, PencilNotes } from '@/lib/working-map/types'
import { QuestionScreens, type Patch } from './QuestionScreens'
import { WorkingMapResultView } from './WorkingMapResult'

type Stage = 'intro' | number | 'result'

const EMPTY_PENCIL: PencilNotes = { jobs: {}, thingKeepers: {} }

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

function Intro({ onStart, onExample }: { onStart: () => void; onExample: (answers: Answers) => void }) {
  return (
    <>
      <section className="border-b border-border-subtle bg-slate-deep py-10 lg:py-12">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl">
            <Badge variant="outline" className="mb-4 border-stone-teal text-stone-teal">
              {HERO.badge}
            </Badge>
            <h1 className="mb-3 text-3xl font-bold text-text-primary sm:text-4xl">{HERO.title}</h1>
            <p className="max-w-3xl text-lg text-text-muted">{HERO.intro}</p>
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

  const result = useMemo(() => (stage === 'result' ? buildWorkingMap(answers) : null), [stage, answers])

  useEffect(() => {
    window.scrollTo({ top: 0 })
  }, [stage])

  const patch: Patch = (p) => setAnswers((a) => ({ ...a, ...(typeof p === 'function' ? p(a) : p) }))

  if (stage === 'intro') {
    return (
      <Intro
        onStart={() => setStage(0)}
        onExample={(a) => {
          setAnswers(structuredClone(a))
          setPencil(EMPTY_PENCIL)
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
    <WorkingMapResultView
      result={result!}
      pencil={pencil}
      setPencil={setPencil}
      onPrint={() => window.print()}
      onDownload={() =>
        downloadText(
          workingMapMarkdown(result!, pencil, { date: today(), siteUrl: SITE_URL }),
          fill(DOWNLOAD_FILENAME, { date: today() }),
        )
      }
      onEdit={() => setStage(0)}
      onRestart={() => {
        setAnswers(EMPTY_ANSWERS)
        setPencil(EMPTY_PENCIL)
        setStage('intro')
      }}
    />
  )
}
