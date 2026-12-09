'use client'

/**
 * The result page, in the order of the build specification v0.2, section 7.
 * Every visible word comes from `@/lib/working-map/content`; this file holds
 * layout only. What the visitor types into the pencil columns and keeper lines,
 * and the swap-test ticks, are held by the parent and kept in this browser
 * only (`saved-answers.ts`). They are never sent anywhere or read by a rule.
 */
import Link from 'next/link'
import { ArrowRight, Download, Printer } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  CHECKER_HREF,
  CHECKER_LINK_TEXT,
  GROUPS,
  RESULT_COPY as C,
  RULE_EXPLANATIONS,
  STAND_NOTE,
  SWAP_TEST,
  SWITCH_SUGGESTIONS,
} from '@/lib/working-map/content/result-copy'
import { Q_JOBS } from '@/lib/working-map/content/questions'
import { NEED_NONE } from '@/lib/working-map/content/jobs'
import { UI } from '@/lib/working-map/content/page-copy'
import { MAX_THINGS } from '@/lib/working-map/content/core'
import { answerSummary, fill } from '@/lib/working-map/labels'
import { headlineFor } from '@/lib/working-map/markdown'
import type { PencilNotes, Thing, WorkingMapResult as Result } from '@/lib/working-map/types'

const pencilInput =
  'w-full border-0 border-b border-dashed border-text-muted/60 bg-transparent px-0 py-1 text-sm text-text-primary placeholder:text-text-muted/70 focus:border-solid focus:border-stone-teal focus-visible:rounded-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-teal print:placeholder:text-transparent'

function SectionTitle({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 text-xl font-bold text-text-primary">{children}</h2>
}

function ThingCard({
  thing,
  marked,
  extra,
  keeper,
  onKeeper,
}: {
  thing: Thing
  marked: boolean
  extra: string[]
  keeper: string
  onKeeper: (v: string) => void
}) {
  return (
    <li
      className={`wm-card break-inside-avoid rounded-lg border p-3 ${
        marked ? 'border-stone-teal bg-stone-teal/5 print:border-black' : 'border-border-subtle bg-stone-charcoal'
      }`}
    >
      <div className="flex items-start justify-between gap-2">
        <h4 className="font-semibold text-text-primary">
          {thing.name}
          {marked && <span className="hidden print:inline"> *</span>}
        </h4>
        {marked && (
          <span className="shrink-0 rounded border print:hidden border-stone-teal px-1.5 py-0.5 text-[11px] font-medium text-stone-teal print:border-black print:text-black">
            {C.markedBadge}
          </span>
        )}
      </div>
      <p className="mt-1 text-sm text-text-primary">{thing.meaning}</p>
      <p className="mt-1 text-xs text-text-muted">
        {C.detailsLabel}: {[...thing.details, ...extra].join(', ')}
      </p>
      <label className="mt-2 flex items-baseline gap-2 text-xs text-text-muted">
        <span className="shrink-0">{UI.keeperLine}</span>
        <input value={keeper} onChange={(e) => onKeeper(e.target.value)} placeholder={C.keeperPlaceholder} className={pencilInput} />
      </label>
    </li>
  )
}

export function WorkingMapResultView({
  result,
  pencil,
  setPencil,
  swapTicks,
  onToggleTick,
  isExample,
  onPrint,
  onDownload,
  onEdit,
  onRestart,
}: {
  result: Result
  pencil: PencilNotes
  setPencil: (p: PencilNotes) => void
  swapTicks: boolean[]
  onToggleTick: (index: number) => void
  /** An unchanged worked example: its restart button closes it rather than clearing anything. */
  isExample: boolean
  onPrint: () => void
  onDownload: () => void
  onEdit: () => void
  onRestart: () => void
}) {
  const setJobField = (jobId: string, field: 'tool' | 'switchIf' | 'keeper', value: string) =>
    setPencil({ ...pencil, jobs: { ...pencil.jobs, [jobId]: { ...pencil.jobs[jobId], [field]: value } } })
  const setThingKeeper = (thingId: string, value: string) =>
    setPencil({ ...pencil, thingKeepers: { ...pencil.thingKeepers, [thingId]: value } })

  return (
    <div className="wm-print-root mx-auto max-w-5xl px-4 py-10 sm:px-6 lg:px-8 print:max-w-none print:p-0">
      {/* Headline */}
      <header className="mb-8">
        <p className="mb-3 rounded-md border border-silicon-amber/40 bg-silicon-amber/10 p-3 text-sm font-medium text-text-primary print:border-black">
          {C.firstDraft}
        </p>
        <h1 data-wm-focus="" tabIndex={-1} className="text-2xl font-bold text-text-primary focus:outline-none sm:text-3xl">{headlineFor(result)}</h1>
        <p className="mt-2 font-mono text-xs text-text-muted">
          {C.versionLabel}: {result.version}
        </p>
        <dl className="mt-4 grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
          {answerSummary(result.answers).map(([label, value]) => (
            <div key={label} className="flex gap-2">
              <dt className="text-text-muted">{label}:</dt>
              <dd className="text-text-primary">{value}</dd>
            </div>
          ))}
        </dl>
        <div className="mt-4 flex flex-wrap gap-2 print:hidden">
          <Button type="button" variant="outline" onClick={onEdit}>
            {C.editAnswers}
          </Button>
          <Button type="button" variant="ghost" onClick={onRestart}>
            {isExample ? C.closeExample : C.startAgain}
          </Button>
        </div>
      </header>

      {/* The map */}
      <section className="mb-10" aria-labelledby="wm-map">
        <SectionTitle>
          <span id="wm-map">{C.mapTitle}</span>
        </SectionTitle>
        <p className="mb-2 text-sm text-text-muted">{C.mapIntro}</p>
        {result.coreOnly && <p className="mb-2 text-sm text-text-primary">{C.coreOnly}</p>}
        {result.trimmed.length > 0 && (
          <p className="mb-2 text-sm text-text-primary">{fill(C.trimmed, { max: MAX_THINGS, things: result.trimmed.join(', ') })}</p>
        )}
        {result.markedThings.length > 0 && (
          <p className="mb-1 text-xs text-text-muted">
            {C.markedLegend}
            <span className="hidden print:inline"> (*)</span>
          </p>
        )}
        {result.highlightedLinks.length > 0 && <p className="mb-1 text-xs text-text-muted">{C.highlightedLegend}</p>}
        <div className="mt-4 space-y-8">
          {GROUPS.map((group) => {
            const things = result.things.filter((t) => t.group === group.id)
            if (things.length === 0) return null
            const ids = new Set(things.map((t) => t.id))
            const links = result.links.filter((l) => ids.has(l.things[0]))
            return (
              <div key={group.id}>
                <h3 className="mb-3 border-b border-border-subtle pb-1 font-mono text-xs uppercase tracking-wider text-stone-teal print:text-black">
                  {group.title}
                </h3>
                <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-4">
                  {things.map((t) => (
                    <ThingCard
                      key={t.id}
                      thing={t}
                      marked={result.markedThings.includes(t.id)}
                      extra={result.extraDetails[t.id] ?? []}
                      keeper={pencil.thingKeepers[t.id] ?? ''}
                      onKeeper={(v) => setThingKeeper(t.id, v)}
                    />
                  ))}
                </ul>
                {links.length > 0 && (
                  <ul className="wm-links mt-3 space-y-1 text-sm text-text-primary">
                    {links.map((l) => {
                      const hi = result.highlightedLinks.includes(l.id)
                      return (
                        <li key={l.id} className={hi ? 'border-l-4 border-silicon-amber pl-2 print:border-black' : 'pl-3'}>
                          {l.sentence}
                          {hi && <span className="ml-2 text-xs font-medium text-silicon-amber-strong print:text-black">({UI.highlightedBadge})</span>}
                        </li>
                      )
                    })}
                  </ul>
                )}
              </div>
            )
          })}
        </div>
      </section>

      {/* Test questions */}
      <section className="mb-10 break-inside-avoid">
        <SectionTitle>{C.questionsTitle}</SectionTitle>
        {result.questions.length === 0 && !result.ownQuestion && <p className="text-sm text-text-muted">{C.questionsNone}</p>}
        <ul className="space-y-3">
          {result.questions.map((q) => (
            <li key={q.question.id} className="wm-card rounded-lg border border-border-subtle bg-stone-charcoal p-3">
              <p className="font-medium text-text-primary">{q.question.text}</p>
              <p className="mt-1 text-sm text-text-muted">{fill(C.questionNeeds, { things: q.crosses.map((t) => t.name).join(', ') })}</p>
            </li>
          ))}
          {result.ownQuestion && (
            <li className="rounded-lg border border-border-subtle bg-stone-charcoal p-3">
              <p className="text-xs font-mono uppercase tracking-wider text-text-muted">{C.ownQuestionLabel}</p>
              {/* Shown back exactly as typed; React escapes it. */}
              <p className="mt-1 font-medium text-text-primary">{result.ownQuestion}</p>
              <p className="mt-1 text-sm text-text-muted">{C.ownQuestionNeeds}</p>
            </li>
          )}
        </ul>
      </section>

      {/* AI Work Sheet */}
      <section className="mb-10">
        <SectionTitle>{C.sheetTitle}</SectionTitle>
        {result.jobs.length === 0 ? (
          <p className="text-sm text-text-muted">{C.sheetNone}</p>
        ) : (
          <>
            <p className="mb-2 text-sm text-text-muted">{C.sheetIntro}</p>
            <p className="mb-1 text-sm font-medium text-text-primary">{C.pencilLine}</p>
            <p className="mb-4 text-xs text-text-muted print:hidden">{C.pencilPrivacy}</p>
            <datalist id="wm-switch-suggestions">
              {SWITCH_SUGGESTIONS.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
            <ul className="space-y-4">
              {result.jobs.map((j) => {
                const notes = pencil.jobs[j.job.id] ?? {}
                return (
                  <li key={j.job.id} className="wm-card break-inside-avoid rounded-lg border border-border-subtle bg-stone-charcoal p-4">
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-baseline sm:justify-between">
                      <h3 className="font-semibold text-text-primary">{j.job.label}</h3>
                      <span className="text-xs font-medium text-stone-teal print:text-black">
                        {C.colStatus}: {Q_JOBS.status[j.status]}
                      </span>
                    </div>
                    <dl className="mt-3 grid gap-3 text-sm sm:grid-cols-2 print:grid-cols-3">
                      <div>
                        <dt className="text-xs text-text-muted">{C.colWorksOn}</dt>
                        <dd className="mt-1 flex flex-wrap gap-1">
                          {j.worksOn.map((t) => (
                            <span key={t.id} className="wm-chip rounded border border-border-subtle px-1.5 py-0.5 text-xs text-text-primary">
                              {t.name}
                            </span>
                          ))}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs text-text-muted">{C.colCheck}</dt>
                        <dd className="mt-1 text-text-primary">{j.job.humanCheck}</dd>
                      </div>
                      <div className="sm:col-span-2 print:col-span-1">
                        <dt className="text-xs text-text-muted">{C.colNeeds}</dt>
                        <dd>
                          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-text-primary">
                            {(j.needs.length > 0 ? j.needs : [NEED_NONE]).map((n) => (
                              <li key={n}>{n}</li>
                            ))}
                          </ul>
                        </dd>
                      </div>
                    </dl>
                    {j.notes.length > 0 && (
                      <ul className="mt-3 space-y-1">
                        {j.notes.map((n) => (
                          <li key={n.rule} className="rounded-md border border-silicon-amber/40 bg-silicon-amber/10 p-2 text-sm text-text-primary print:border-black">
                            <span className="font-medium">{UI.noteLabel}:</span> {n.text}{' '}
                            {n.linksToChecker && (
                              <Link href={CHECKER_HREF} className="text-stone-teal underline underline-offset-4 print:text-black">
                                {CHECKER_LINK_TEXT}
                              </Link>
                            )}
                          </li>
                        ))}
                      </ul>
                    )}
                    <div className="mt-4 grid gap-3 border-t border-dashed border-border-subtle pt-3 sm:grid-cols-3">
                      <label className="block text-xs text-text-muted">
                        {C.colTool}
                        <input
                          value={notes.tool ?? ''}
                          onChange={(e) => setJobField(j.job.id, 'tool', e.target.value)}
                          placeholder={C.toolPlaceholder}
                          className={pencilInput}
                        />
                      </label>
                      <label className="block text-xs text-text-muted">
                        {C.colSwitchIf}
                        <input
                          value={notes.switchIf ?? ''}
                          onChange={(e) => setJobField(j.job.id, 'switchIf', e.target.value)}
                          placeholder={C.switchPlaceholder}
                          list="wm-switch-suggestions"
                          className={pencilInput}
                        />
                      </label>
                      <label className="block text-xs text-text-muted">
                        {C.colKeeper}
                        <input
                          value={notes.keeper ?? ''}
                          onChange={(e) => setJobField(j.job.id, 'keeper', e.target.value)}
                          placeholder={C.keeperPlaceholder}
                          className={pencilInput}
                        />
                      </label>
                    </div>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </section>

      {/* Swap test */}
      <section className="mb-10 break-inside-avoid">
        <SectionTitle>{C.swapTitle}</SectionTitle>
        <p className="mb-3 text-sm text-text-muted">{C.swapIntro}</p>
        <ul className="space-y-2">
          {SWAP_TEST.map((check, i) => (
            <li key={check}>
              <label className="flex items-start gap-3 text-sm text-text-primary">
                <input type="checkbox" checked={swapTicks[i] ?? false} onChange={() => onToggleTick(i)} className="mt-1 h-4 w-4 shrink-0 accent-[var(--stone-teal)]" />
                <span>{check}</span>
              </label>
            </li>
          ))}
        </ul>
      </section>

      {/* Where you appear to stand */}
      {result.stand && (
        <section className="mb-10 break-inside-avoid">
          <SectionTitle>{C.standTitle}</SectionTitle>
          <p className="text-text-primary">{result.stand}</p>
          <p className="mt-1 text-xs text-text-muted">{STAND_NOTE}</p>
        </section>
      )}

      {/* First moves */}
      <section className="mb-10 break-inside-avoid">
        <SectionTitle>{result.firstMoves.length === 3 ? C.movesTitle : C.movesTitleFew}</SectionTitle>
        <ol className="space-y-3">
          {result.firstMoves.map((m, i) => (
            <li key={m.rule} className="flex gap-3">
              <span className="font-mono text-sm font-bold text-stone-teal print:text-black">{i + 1}.</span>
              <span>
                <span className="block text-text-primary">{m.text}</span>
                <span className="block text-sm text-text-muted">
                  {C.whyLabel} {m.reason}
                </span>
              </span>
            </li>
          ))}
        </ol>
      </section>

      {/* Keepers and what this is not */}
      <section className="mb-10 grid gap-6 break-inside-avoid sm:grid-cols-2">
        <div>
          <SectionTitle>{C.keepersTitle}</SectionTitle>
          <p className="text-sm text-text-primary">{C.keepersBody}</p>
        </div>
        <div>
          <SectionTitle>{C.notTitle}</SectionTitle>
          <ul className="list-disc space-y-1 pl-5 text-sm text-text-primary">
            {C.notLines.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
        </div>
      </section>

      {/* Take it with you */}
      <section className="mb-10 rounded-lg border border-stone-teal/40 bg-stone-teal/5 p-5 print:hidden">
        <SectionTitle>{C.takeTitle}</SectionTitle>
        <p className="mb-4 text-sm text-text-muted">{C.takeIntro}</p>
        <div className="flex flex-col gap-3 sm:flex-row">
          <Button type="button" onClick={onPrint} className="bg-stone-teal text-ink-on-accent hover:bg-stone-teal/90">
            <Printer className="h-4 w-4" aria-hidden="true" />
            {C.printButton}
          </Button>
          <Button type="button" onClick={onDownload} className="bg-stone-teal text-ink-on-accent hover:bg-stone-teal/90">
            <Download className="h-4 w-4" aria-hidden="true" />
            {C.downloadButton}
          </Button>
        </div>
      </section>

      {/* How this result was made */}
      <section className="mb-10 break-inside-avoid print:hidden">
        <details className="rounded-lg border border-border-subtle bg-stone-charcoal p-4 print:border-0 print:p-0" open={false}>
          <summary className="cursor-pointer font-semibold text-text-primary">{C.rulesTitle}</summary>
          <p className="mt-2 text-sm text-text-muted">{C.rulesIntro}</p>
          <p className="mt-2 text-sm text-text-primary">{C.rulesFired}</p>
          <ul className="mt-1 list-disc space-y-0.5 pl-5 text-sm text-text-primary">
            {result.rulesFired.map((id) => (
              <li key={id}>{RULE_EXPLANATIONS[id]}</li>
            ))}
          </ul>
          <p className="mt-2 font-mono text-xs text-text-muted">
            {C.versionLabel}: {result.version}
          </p>
        </details>
      </section>

      {/* Go further */}
      <section className="mb-4 print:hidden">
        <SectionTitle>{C.furtherTitle}</SectionTitle>
        <ul className="grid gap-2 sm:grid-cols-2">
          {result.goFurther.map((g) => (
            <li key={g.id}>
              <Link href={g.href} className="flex items-center justify-between gap-2 rounded-lg border border-border-subtle bg-stone-charcoal p-3 text-sm font-medium text-stone-teal hover:border-stone-teal">
                {g.text}
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <p className="hidden text-xs print:block">
        {C.versionLabel}: {result.version}
      </p>
    </div>
  )
}
