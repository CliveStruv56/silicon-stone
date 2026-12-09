'use client'

/**
 * The three question screens. Every visible word comes from
 * `@/lib/working-map/content`; this file holds layout only.
 */
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  Q_JOBS,
  Q_OFFER,
  Q_OWN_QUESTION,
  Q_QUESTIONS,
  Q_SECTOR,
  Q_SIZE,
  Q_SUPPLIERS,
  Q_SWITCH,
  Q_WHERE,
  SCREENS,
  type Option,
} from '@/lib/working-map/content/questions'
import { FLOW, UI } from '@/lib/working-map/content/page-copy'
import { MAX_TEST_QUESTIONS, offeredJobs, offeredQuestions } from '@/lib/working-map/engine'
import { fill } from '@/lib/working-map/labels'
import type { Answers, JobStatus } from '@/lib/working-map/types'

/** Functional form reads the latest answers, so two quick clicks never overwrite each other. */
export type Patch = (patch: Partial<Answers> | ((current: Answers) => Partial<Answers>)) => void

function Why({ text }: { text: string }) {
  return (
    <details className="mt-2 text-sm text-text-muted">
      <summary className="cursor-pointer select-none text-stone-teal underline-offset-4 hover:underline">{FLOW.whyLabel}</summary>
      <p className="mt-1 leading-relaxed">{text}</p>
    </details>
  )
}

function Question({
  label,
  help,
  why,
  required,
  children,
}: {
  label: string
  help?: string
  why: string
  required?: boolean
  children: ReactNode
}) {
  return (
    <fieldset className="border-t border-border-subtle pt-6">
      <legend className="text-lg font-semibold text-text-primary">
        {label}
        {required ? (
          <span className="ml-2 align-middle font-mono text-xs uppercase tracking-wider text-silicon-amber-strong">{FLOW.neededMark}</span>
        ) : (
          <span className="ml-2 align-middle font-mono text-xs uppercase tracking-wider text-text-muted">{FLOW.optionalMark}</span>
        )}
      </legend>
      {help && <p className="mt-1 text-sm text-text-muted">{help}</p>}
      <Why text={why} />
      <div className="mt-4">{children}</div>
    </fieldset>
  )
}

function Choice<T extends string>({
  name,
  options,
  multiple,
  selected,
  onToggle,
}: {
  name: string
  options: Option<T>[]
  multiple?: boolean
  selected: T[]
  onToggle: (id: T) => void
}) {
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      {options.map((o) => {
        const checked = selected.includes(o.id)
        return (
          <label
            key={o.id}
            className={`flex cursor-pointer items-start gap-3 rounded-lg border p-3 transition-colors ${
              checked ? 'border-stone-teal bg-stone-teal/10' : 'border-border-subtle bg-stone-charcoal hover:border-stone-teal/60'
            }`}
          >
            <input
              type={multiple ? 'checkbox' : 'radio'}
              name={name}
              value={o.id}
              checked={checked}
              onChange={() => onToggle(o.id)}
              className="mt-1 h-4 w-4 shrink-0 accent-[var(--stone-teal)]"
            />
            <span>
              <span className="block text-sm font-medium text-text-primary">{o.label}</span>
              {o.hint && <span className="block text-xs text-text-muted">({o.hint})</span>}
            </span>
          </label>
        )
      })}
    </div>
  )
}

const toggleIn = <T,>(list: T[], id: T) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id])

function ScreenBusiness({ answers, patch }: { answers: Answers; patch: Patch }) {
  return (
    <div className="space-y-8">
      <Question label={Q_SECTOR.label} why={Q_SECTOR.why} required>
        <Choice name="sector" options={Q_SECTOR.options} selected={answers.sector ? [answers.sector] : []} onToggle={(id) => patch({ sector: id })} />
      </Question>
      <Question label={Q_SIZE.label} why={Q_SIZE.why} required>
        <Choice name="size" options={Q_SIZE.options} selected={answers.size ? [answers.size] : []} onToggle={(id) => patch({ size: id })} />
      </Question>
      <Question label={Q_OFFER.label} help={Q_OFFER.help} why={Q_OFFER.why}>
        <Choice name="offer" multiple options={Q_OFFER.options} selected={answers.offer} onToggle={(id) => patch((a) => ({ offer: toggleIn(a.offer, id) }))} />
      </Question>
      <Question label={Q_WHERE.label} help={Q_WHERE.help} why={Q_WHERE.why} required>
        <Choice name="where" multiple options={Q_WHERE.options} selected={answers.where} onToggle={(id) => patch((a) => ({ where: toggleIn(a.where, id) }))} />
      </Question>
    </div>
  )
}

function ScreenCannotSee({ answers, patch }: { answers: Answers; patch: Patch }) {
  const offered = offeredQuestions(answers)
  const full = answers.questions.length >= MAX_TEST_QUESTIONS
  const left = Q_OWN_QUESTION.maxLength - answers.ownQuestion.length
  return (
    <div className="space-y-8">
      <Question label={Q_QUESTIONS.label} help={Q_QUESTIONS.help} why={Q_QUESTIONS.why}>
        <div className="grid gap-2">
          {offered.map((q) => {
            const checked = answers.questions.includes(q.id)
            const disabled = !checked && full
            return (
              <label
                key={q.id}
                className={`flex items-start gap-3 rounded-lg border p-3 transition-colors ${
                  checked ? 'border-stone-teal bg-stone-teal/10' : 'border-border-subtle bg-stone-charcoal'
                } ${disabled ? 'cursor-not-allowed opacity-60' : 'cursor-pointer hover:border-stone-teal/60'}`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  disabled={disabled}
                  onChange={() => patch((a) => ({ questions: toggleIn(a.questions, q.id) }))}
                  className="mt-1 h-4 w-4 shrink-0 accent-[var(--stone-teal)]"
                />
                <span className="text-sm text-text-primary">{q.text}</span>
              </label>
            )
          })}
        </div>
        {full && <p className="mt-2 text-sm text-silicon-amber-strong" role="status">{Q_QUESTIONS.limitReached}</p>}
      </Question>
      <Question label={Q_OWN_QUESTION.label} help={Q_OWN_QUESTION.help} why={Q_OWN_QUESTION.why}>
        <textarea
          value={answers.ownQuestion}
          maxLength={Q_OWN_QUESTION.maxLength}
          onChange={(e) => patch({ ownQuestion: e.target.value })}
          placeholder={Q_OWN_QUESTION.placeholder}
          rows={2}
          aria-label={Q_OWN_QUESTION.label}
          className="w-full rounded-md border border-border-subtle bg-stone-charcoal px-3 py-2 text-sm text-text-primary focus:border-stone-teal focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-teal"
        />
        <p className="mt-1 text-xs text-text-muted">{fill(UI.charactersLeft, { n: left })}</p>
      </Question>
      <Question label={Q_SUPPLIERS.label} why={Q_SUPPLIERS.why} required>
        <Choice name="suppliers" options={Q_SUPPLIERS.options} selected={answers.suppliers ? [answers.suppliers] : []} onToggle={(id) => patch({ suppliers: id })} />
      </Question>
    </div>
  )
}

function ScreenAi({ answers, patch }: { answers: Answers; patch: Patch }) {
  const jobs = offeredJobs(answers)
  const setStatus = (id: string, status: JobStatus | null) =>
    patch((a) => {
      const next = { ...a.jobs }
      if (status) next[id] = status
      else delete next[id]
      return { jobs: next }
    })
  return (
    <div className="space-y-8">
      <Question label={Q_JOBS.label} help={Q_JOBS.help} why={Q_JOBS.why}>
        {answers.sector === 'field_service' && (
          <p className="mb-3 rounded-md border border-silicon-amber/40 bg-silicon-amber/10 p-3 text-sm text-text-primary">{Q_JOBS.fieldServiceNote}</p>
        )}
        <ul className="grid gap-2">
          {jobs.map((job) => {
            const status = answers.jobs[job.id]
            return (
              <li key={job.id} className={`rounded-lg border p-3 ${status ? 'border-stone-teal bg-stone-teal/10' : 'border-border-subtle bg-stone-charcoal'}`}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-sm font-medium text-text-primary">{job.label}</div>
                    <div className="text-xs text-text-muted">
                      {UI.jobExampleLead} {job.example}
                    </div>
                  </div>
                  <div className="flex shrink-0 flex-wrap gap-2" role="group" aria-label={job.label}>
                    {(Object.keys(Q_JOBS.status) as JobStatus[]).map((s) => (
                      <button
                        key={s}
                        type="button"
                        aria-pressed={status === s}
                        onClick={() => setStatus(job.id, status === s ? null : s)}
                        className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                          status === s
                            ? 'border-stone-teal bg-stone-teal text-ink-on-accent'
                            : 'border-border-subtle text-text-primary hover:border-stone-teal'
                        }`}
                      >
                        {Q_JOBS.status[s]}
                      </button>
                    ))}
                    {status && (
                      <button type="button" onClick={() => setStatus(job.id, null)} className="px-2 py-1.5 text-xs text-text-muted underline-offset-4 hover:underline">
                        {UI.clearChoice}
                      </button>
                    )}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      </Question>
      <Question label={Q_SWITCH.label} why={Q_SWITCH.why} required>
        <Choice name="switch" options={Q_SWITCH.options} selected={answers.switch ? [answers.switch] : []} onToggle={(id) => patch({ switch: id })} />
      </Question>
    </div>
  )
}

/** Which required answers each screen needs before Next. */
export function screenComplete(screen: number, a: Answers): boolean {
  if (screen === 0) return Boolean(a.sector && a.size && a.where.length > 0)
  if (screen === 1) return Boolean(a.suppliers)
  return Boolean(a.switch)
}

export function QuestionScreens({
  screen,
  answers,
  patch,
  onBack,
  onNext,
}: {
  screen: number
  answers: Answers
  patch: Patch
  onBack: () => void
  onNext: () => void
}) {
  const complete = screenComplete(screen, answers)
  const last = screen === SCREENS.length - 1
  return (
    <section data-wm-screen="" className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8" aria-labelledby="wm-screen-title">
      <div className="mb-2 font-mono text-xs uppercase tracking-wider text-stone-teal">
        {fill(FLOW.progress, { n: screen + 1, total: SCREENS.length })}
      </div>
      <div className="mb-6 flex gap-1" aria-hidden="true">
        {SCREENS.map((s, i) => (
          <div key={s.id} className={`h-1 flex-1 rounded ${i <= screen ? 'bg-stone-teal' : 'bg-border-subtle'}`} />
        ))}
      </div>
      {/* The screen's one h1, and where focus goes when the visitor arrives (WorkingMapStarter's FOCUS_MARK). */}
      <h1 id="wm-screen-title" data-wm-focus="" tabIndex={-1} className="mb-6 text-2xl font-bold text-text-primary focus:outline-none">
        {SCREENS[screen].title}
      </h1>
      {screen === 0 && <ScreenBusiness answers={answers} patch={patch} />}
      {screen === 1 && <ScreenCannotSee answers={answers} patch={patch} />}
      {screen === 2 && <ScreenAi answers={answers} patch={patch} />}
      <div className="mt-10 flex flex-col-reverse gap-3 border-t border-border-subtle pt-6 sm:flex-row sm:items-center sm:justify-between">
        <Button type="button" variant="outline" onClick={onBack}>
          {FLOW.back}
        </Button>
        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          {!complete && <p className="text-sm text-text-muted">{FLOW.required}</p>}
          <Button type="button" onClick={onNext} disabled={!complete} className="bg-stone-teal text-ink-on-accent hover:bg-stone-teal/90">
            {last ? FLOW.seeResult : FLOW.next}
          </Button>
        </div>
      </div>
    </section>
  )
}
