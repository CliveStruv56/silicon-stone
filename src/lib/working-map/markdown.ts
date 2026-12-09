/**
 * The Markdown export: the same content as the result page, as text, with
 * links as sentences and the AI Work Sheet as a table. Built in the browser
 * from the result and what the visitor typed; nothing is sent anywhere.
 *
 * Free text (the visitor's own question, the pencil columns, keeper names) is
 * escaped, so it can never turn into a heading, link or table break.
 */
import { CHECKER_HREF, CHECKER_LINK_TEXT, GROUPS, RESULT_COPY, RULE_EXPLANATIONS, STAND_NOTE, SWAP_TEST } from './content/result-copy'
import { Q_JOBS } from './content/questions'
import { NEED_NONE } from './content/jobs'
import { TOOL_PATH } from './content/page-copy'
import { answerSummary, fill } from './labels'
import type { PencilNotes, WorkingMapResult } from './types'

/** Escape Markdown control characters and fold line breaks into spaces. */
export function escapeMarkdown(text: string): string {
  return text
    .replace(/[\r\n\t]+/g, ' ')
    .replace(/([\\`*_{}[\]()<>#+!|~])/g, '\\$1')
    .replace(/^(\s*)([-=])/, '$1\\$2')
    .trim()
}

export function headlineFor(result: WorkingMapResult): string {
  const values = { things: result.things.length, links: result.links.length, jobs: result.jobs.length }
  const template =
    result.jobs.length === 0 ? RESULT_COPY.headlineNoJobs : result.jobs.length === 1 ? RESULT_COPY.headlineOneJob : RESULT_COPY.headline
  return fill(template, values)
}

const BLANK = '\\_\\_\\_\\_\\_\\_\\_\\_'

export function workingMapMarkdown(
  result: WorkingMapResult,
  pencil: PencilNotes,
  options: { date: string; siteUrl: string; swapTicks?: boolean[] },
): string {
  const c = RESULT_COPY
  const out: string[] = []
  const base = options.siteUrl.replace(/\/$/, '')
  const toolUrl = `${base}${TOOL_PATH}`

  out.push(`# ${c.mdTitle}`)
  out.push('')
  out.push(`**${headlineFor(result)}**`)
  out.push('')
  out.push(`_${c.firstDraft}_`)
  out.push('')
  out.push(`- ${c.versionLabel}: ${result.version}`)
  out.push(`- ${c.mdDate}: ${options.date}`)
  for (const [label, value] of answerSummary(result.answers)) out.push(`- ${label}: ${value}`)
  out.push('')

  // The map.
  out.push(`## ${c.mapTitle}`)
  out.push('')
  out.push(c.mapIntro)
  if (result.coreOnly) out.push('', c.coreOnly)
  if (result.trimmed.length > 0) out.push('', fill(c.trimmed, { max: 18, things: result.trimmed.join(', ') }))
  if (result.markedThings.length > 0) out.push('', `${c.markedLegend} (\\*)`)
  if (result.highlightedLinks.length > 0) out.push('', `${c.highlightedLegend} (!)`)
  for (const group of GROUPS) {
    const things = result.things.filter((t) => t.group === group.id)
    if (things.length === 0) continue
    out.push('', `### ${group.title}`, '')
    out.push(`| ${c.mdColThing} | ${c.mdColMeaning} | ${c.detailsLabel} | ${c.keeperLabel} |`)
    out.push('| --- | --- | --- | --- |')
    for (const t of things) {
      const mark = result.markedThings.includes(t.id) ? ' \\*' : ''
      const details = [...t.details, ...(result.extraDetails[t.id] ?? [])].join(', ')
      const keeper = pencil.thingKeepers[t.id] ? escapeMarkdown(pencil.thingKeepers[t.id]) : BLANK
      out.push(`| ${t.name}${mark} | ${t.meaning} | ${details} | ${keeper} |`)
    }
    const groupIds = new Set(things.map((t) => t.id))
    // A link sits under the group of the first thing it names.
    const links = result.links.filter((l) => groupIds.has(l.things[0]))
    if (links.length > 0) {
      out.push('', `${c.linksLabel}:`, '')
      for (const l of links) out.push(`- ${l.sentence}${result.highlightedLinks.includes(l.id) ? ' (!)' : ''}`)
    }
  }
  out.push('')

  // Test questions.
  out.push(`## ${c.questionsTitle}`, '')
  if (result.questions.length === 0 && !result.ownQuestion) out.push(c.questionsNone)
  for (const q of result.questions) {
    out.push(`- **${q.question.text}** ${fill(c.questionNeeds, { things: q.crosses.map((t) => t.name).join(', ') })}`)
  }
  if (result.ownQuestion) {
    out.push(`- **${c.ownQuestionLabel}:** ${escapeMarkdown(result.ownQuestion)} ${c.ownQuestionNeeds}`)
  }
  out.push('')

  // The AI Work Sheet.
  out.push(`## ${c.sheetTitle}`, '')
  if (result.jobs.length === 0) {
    out.push(c.sheetNone)
  } else {
    out.push(c.sheetIntro, '', `_${c.pencilLine}_`, '')
    out.push(
      `| ${c.colJob} | ${c.colStatus} | ${c.colWorksOn} | ${c.colNeeds} | ${c.colCheck} | ${c.colTool} | ${c.colSwitchIf} | ${c.colKeeper} |`,
    )
    out.push('| --- | --- | --- | --- | --- | --- | --- | --- |')
    for (const j of result.jobs) {
      const notes = pencil.jobs[j.job.id] ?? {}
      const cell = (v: string | undefined) => (v && v.trim() ? escapeMarkdown(v) : BLANK)
      out.push(
        `| ${j.job.label} | ${Q_JOBS.status[j.status]} | ${j.worksOn.map((t) => t.name).join(', ')} | ${j.needs.length > 0 ? j.needs.join(' ') : NEED_NONE} | ${j.job.humanCheck} | ${cell(notes.tool)} | ${cell(notes.switchIf)} | ${cell(notes.keeper)} |`,
      )
    }
    const noted = result.jobs.filter((j) => j.notes.length > 0)
    if (noted.length > 0) {
      out.push('', `${c.mdNotesLabel}:`, '')
      for (const j of noted) {
        for (const n of j.notes) {
          const link = n.linksToChecker ? ` ${CHECKER_LINK_TEXT}: ${base}${CHECKER_HREF}` : ''
          out.push(`- ${j.job.label}: ${n.text}${link}`)
        }
      }
    }
  }
  out.push('')

  // Swap test, stand, first moves.
  out.push(`## ${c.swapTitle}`, '', c.mdSwapUnticked, '')
  SWAP_TEST.forEach((check, i) => out.push(`- [${options.swapTicks?.[i] ? 'x' : ' '}] ${check}`))
  out.push('')
  if (result.stand) {
    out.push(`## ${c.standTitle}`, '', result.stand, '', `_${STAND_NOTE}_`, '')
  }
  out.push(`## ${result.firstMoves.length === 3 ? c.movesTitle : c.movesTitleFew}`, '')
  result.firstMoves.forEach((m, i) => out.push(`${i + 1}. ${m.text} ${c.whyLabel} ${m.reason}`))
  out.push('')

  out.push(`## ${c.keepersTitle}`, '', c.keepersBody, '')
  out.push(`## ${c.notTitle}`, '')
  for (const line of c.notLines) out.push(`- ${line}`)
  out.push('')
  // Rule ids (S1, J2 ...) are internal: the visitor reads only what each rule did.
  out.push(`## ${c.rulesTitle}`, '', c.rulesIntro, '', c.rulesFired, '')
  for (const id of result.rulesFired) out.push(`- ${RULE_EXPLANATIONS[id]}`)
  out.push('')
  out.push('---', '', `${c.versionLabel}: ${result.version}. ${fill(c.mdMadeWith, { url: toolUrl })}`, '')
  return out.join('\n')
}
