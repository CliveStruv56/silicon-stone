'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, RefreshCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { QuestionCard } from '@/components/tools/checker-v2/QuestionCard'
import { FollowOnOffering } from '@/components/advisory/FollowOnOffering'
import {
  EMPTY_FLOW,
  applyAnswer,
  canAdvance,
  currentQuestion,
  flowProgress,
  goBack,
  goNext,
  isFinished,
  isLastQuestion,
  type FlowState,
} from '@/lib/compliance-v2/flow'
import type { AssessmentAnswerV2 } from '@/lib/compliance-v2/types'
import { RULE_PACK } from '@/lib/rulepack'
import { offeringById } from '@/lib/offering'
import { EXPOSURE_QUESTIONS } from '@/lib/exposure/questions'
import { evaluateExposure, type AreaKind, type ExposureArea, type ExposureResult } from '@/lib/exposure/engine'
import { EXTRACTS, type ExtractId } from '@/lib/exposure/extracts'

const Q = EXPOSURE_QUESTIONS
const briefing = offeringById('advisory-briefing')
const diagnostic = offeringById('exposure-diagnostic')

const KIND_LABEL: Record<AreaKind, string> = {
  duty: 'Owed',
  conditional: 'Owed if it applies to you',
  signal: 'Check each system',
  prompt: 'Check each system',
  concession: 'Relief',
}

const VERDICT: Record<ExposureResult['scope']['outcome'], string> = {
  in_scope: 'On these answers, the EU AI Act applies to your organisation',
  likely_in_scope: 'The EU AI Act is likely to apply to your organisation',
  scope_uncertain: 'We cannot yet tell whether the EU AI Act applies to you',
  out_of_scope: 'On these answers, the EU AI Act does not apply to you',
}

const FAMILY_LABEL = new Map(
  (Q.find((question) => question.id === 'intended_use_family')?.options ?? []).map((option) => [option.value, option.label]),
)

function Extract({ id }: { id: ExtractId }) {
  const extract = EXTRACTS[id]
  return (
    <blockquote className="mt-3 border-l-2 border-stone-teal/60 pl-4 text-sm italic leading-relaxed text-text-muted">
      “{extract.text}”
      <footer className="mt-1 not-italic text-xs">
        <Link href={`/tools/compliance-checker/provisions/${extract.article}`} className="text-stone-teal underline underline-offset-4">
          {extract.citation}
        </Link>
      </footer>
    </blockquote>
  )
}

function AreaCard({ area }: { area: ExposureArea }) {
  return (
    <Card className="bg-stone-charcoal border-border-subtle">
      <CardHeader>
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant="outline" className="border-stone-teal text-stone-teal">{KIND_LABEL[area.kind]}</Badge>
          {area.milestone && (
            <span className="text-xs text-text-muted">
              {area.milestoneStatus === 'in-force' ? 'In force since' : 'Applies from'} {area.milestone.date}
            </span>
          )}
        </div>
        <CardTitle className="mt-2 text-lg text-text-primary">{area.title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm leading-relaxed text-text-muted">{area.summary}</p>
        {area.extract && <Extract id={area.extract} />}
        <div className="mt-4 flex flex-wrap gap-x-5 gap-y-2 text-sm">
          {area.article && (
            <Link href={`/tools/compliance-checker/provisions/${area.article}`} className="text-stone-teal underline underline-offset-4">
              Read Article {area.article}
            </Link>
          )}
          {area.checkFamilies?.map((family) => (
            <Link key={family} href="/tools/compliance-checker" className="text-stone-teal underline underline-offset-4">
              Check a system: {FAMILY_LABEL.get(family) ?? family}
            </Link>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}

function Result({ result, establishedOutside, provides }: { result: ExposureResult; establishedOutside: boolean; provides: boolean }) {
  const inScope = result.scope.outcome !== 'out_of_scope'
  return (
    <div className="space-y-6">
      <Card className="bg-stone-charcoal border-border-subtle">
        <CardHeader>
          <div className="text-xs font-mono uppercase tracking-wider text-stone-teal">Your result · confidence {result.confidence}</div>
          <CardTitle className="mt-2 text-2xl text-text-primary">{VERDICT[result.scope.outcome]}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="leading-relaxed text-text-muted">{result.scope.explanation}</p>
          {inScope && establishedOutside && (
            <div>
              <p className="text-sm text-text-muted">Being outside the EU does not settle it. The Act applies to:</p>
              {provides && <Extract id="article-2-1-a" />}
              <Extract id="article-2-1-c" />
            </div>
          )}
          {inScope && result.roles.length > 0 && (
            <div>
              <p className="text-sm font-medium text-text-primary">Your likely roles</p>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-text-muted">
                {result.roles.map((role) => <li key={role}>{role}</li>)}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {result.areas.length > 0 && (
        <section aria-labelledby="areas-heading" className="space-y-4">
          <h2 id="areas-heading" className="text-xl font-semibold text-text-primary">Where the Act reaches you</h2>
          {result.areas.map((area) => <AreaCard key={area.id} area={area} />)}
        </section>
      )}

      {result.readiness.length > 0 && (
        <section aria-labelledby="first-steps" className="rounded-lg border border-border-subtle p-6">
          <h2 id="first-steps" className="text-lg font-semibold text-text-primary">First steps</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-text-muted">
            {result.readiness.map((step) => <li key={step}>{step}</li>)}
          </ul>
        </section>
      )}

      {result.revisitIf.length > 0 && (
        <section aria-labelledby="revisit" className="rounded-lg border border-border-subtle p-6">
          <h2 id="revisit" className="text-lg font-semibold text-text-primary">Check again if</h2>
          <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-relaxed text-text-muted">
            {result.revisitIf.map((item) => <li key={item}>{item}</li>)}
          </ul>
        </section>
      )}

      <p className="text-sm">
        <Link href="/ai-act-deadlines" className="text-stone-teal underline underline-offset-4">See every AI Act date and what is in force today</Link>
      </p>

      {inScope && (
        <FollowOnOffering
          offering={result.briefingFirst ? briefing : diagnostic}
          eyebrow="Take your result further"
          intro={
            result.briefingFirst
              ? 'Work through which of these areas reach your systems, your role and your suppliers, and what to do first, with an independent adviser.'
              : 'Review your AI systems, vendor evidence and dependencies across the organisation, with a written report and prioritised actions.'
          }
          ctaLabel={result.briefingFirst ? 'Explore the Advisory Briefing' : 'Explore the Exposure Diagnostic'}
          note="Includes preparation from your Exposure Check result."
        />
      )}

      <p className="text-xs leading-relaxed text-text-muted">
        A first-pass triage against the text of the Act, not legal advice. Rule pack {RULE_PACK.manifest.version}, consolidated text CELEX {RULE_PACK.manifest.provenance.celex}. No language model decides this result, and your answers are not stored.
      </p>
    </div>
  )
}

export function ExposureCheck() {
  const [flow, setFlow] = useState<FlowState>(EMPTY_FLOW)
  const [showResult, setShowResult] = useState(false)
  const [today] = useState(() => new Date())

  const question = currentQuestion(flow, Q)
  const progress = flowProgress(flow, Q)
  const finished = isFinished(flow, Q)
  const lastQuestion = isLastQuestion(flow, Q)

  const result = useMemo(
    () => (showResult ? evaluateExposure(flow.answers, RULE_PACK, today) : null),
    [flow.answers, showResult, today],
  )

  const onAnswer = (answer: AssessmentAnswerV2) => setFlow((state) => applyAnswer(state, answer.questionId, answer, Q))

  if (result) {
    const establishment = flow.answers.organisation_establishment
    const establishedOutside =
      establishment?.state === 'answered' && establishment.value !== 'eu_eea'
    const activity = flow.answers.organisation_activity
    const provides =
      activity?.state === 'answered' &&
      Array.isArray(activity.value) &&
      activity.value.some((value) => value === 'built_or_commissioned' || value === 'supplied_under_own_name')
    return (
      <div className="space-y-6">
        <Result result={result} establishedOutside={establishedOutside} provides={provides} />
        <div className="flex flex-wrap gap-3">
          <Button variant="ghost" onClick={() => setShowResult(false)} className="text-text-muted">
            <ArrowLeft className="h-4 w-4" />
            Back to the questions
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              setFlow(EMPTY_FLOW)
              setShowResult(false)
            }}
            className="text-text-muted"
          >
            <RefreshCcw className="h-4 w-4" />
            Start again
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      <div>
        <div className="flex items-center justify-between text-xs text-text-muted">
          <span>Progress</span>
          <span>{progress}%</span>
        </div>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-surface-elevated">
          <div className="h-full bg-stone-teal transition-all" style={{ width: `${progress}%` }} />
        </div>
      </div>

      {question && (
        <QuestionCard key={question.id} question={question} answer={flow.answers[question.id]} warnings={[]} onAnswer={onAnswer} />
      )}

      <div className="flex items-center justify-between">
        <Button
          variant="ghost"
          onClick={() => setFlow(goBack)}
          disabled={flow.index === 0}
          className="text-text-muted hover:text-text-primary"
        >
          <ArrowLeft className="h-4 w-4" />
          Back
        </Button>
        <div className="flex items-center gap-2">
          {!lastQuestion && (
            <Button
              onClick={() => setFlow((state) => goNext(state, Q))}
              disabled={!canAdvance(flow, Q)}
              className="bg-accent-fill text-ink-on-accent hover:bg-accent-fill/90"
            >
              Continue
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
          {finished && lastQuestion && (
            <Button onClick={() => setShowResult(true)} className="bg-accent-fill text-ink-on-accent hover:bg-accent-fill/90">
              See the result
              <ArrowRight className="h-4 w-4" />
            </Button>
          )}
        </div>
      </div>
    </div>
  )
}
