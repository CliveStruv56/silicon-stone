import { useMemo } from 'react'
import { Card, Stack, Text } from '@sanity/ui'
import { useFormValue, type ObjectInputProps } from 'sanity'
import { findPassageBlock } from '@/lib/claim-passage'

/**
 * Custom input for a fact-check claim. Renders the standard fields, then a
 * guidance card.
 *
 * THIS COMPONENT MUST NOT WRITE TO THE DOCUMENT, and must not offer a copy
 * button. It used to have "Insert into article", which replaced the body
 * passage with the checker's `suggestedRevision`. That text is the checker's
 * commentary, not publishable prose: on 16 November 2026 it put "...are not
 * confirmed by the supplied evidence." into a live Briefing. The property now
 * is that no Studio control carries checker wording into a reader-facing
 * field; an editor writes the words in the body themselves. A guard test
 * (`ClaimCheckInput.test.ts`) pins this.
 *
 * Since 6 December 2026 the card also says what the claim is: a flag from an
 * automated second opinion, for the fact-checker to rule on. New reports carry
 * no suggested wording at all, only a reviewer note (`issue`); the whole-report
 * export for the fact-checker lives in FactCheckReportInput, never here.
 */

interface ClaimValue {
  originalText?: string
  verdict?: string
  suggestedRevision?: string
}

interface PortableBlock {
  _type?: string
  _key?: string
  children?: { text?: string }[]
}

export function ClaimCheckInput(props: ObjectInputProps) {
  const value = props.value as ClaimValue | undefined
  const body = useFormValue(['body']) as PortableBlock[] | undefined

  const hasRevision = !!value?.suggestedRevision?.trim()
  const canLocate = !!value?.originalText?.trim()
  const located = useMemo(
    () => (canLocate ? !!findPassageBlock(body, value?.originalText) : false),
    [body, canLocate, value],
  )

  const noIssue = value?.verdict === 'accurate'

  return (
    <Stack space={4}>
      {props.renderDefault(props)}
      <Card padding={3} radius={2} tone="caution" border>
        <Stack space={3}>
          <Text size={1} weight="medium">
            {noIssue
              ? 'The tool found no issue with this claim. That is its opinion, not a ruling.'
              : 'This is a flag from an automated second opinion, not a finding.'}
          </Text>
          <Text size={1} muted>
            Have the fact-checker rule on it against the research pack and primary sources
            (use “Copy flags for the fact-checker” at the top of the report). Change the article
            only after that ruling, and write the sentence in the body yourself. Nothing is
            published until you press Publish.
          </Text>
          {hasRevision && (
            <Text size={1} muted>
              This older report also holds suggested wording from the tool. It is not for
              publication, and Studio cannot put it into the article.
            </Text>
          )}
          {canLocate && (
            <Text size={1} muted>
              {located
                ? 'The original passage is still in the body, so you can find it with the text under "Original Text".'
                : 'The original passage is no longer in the body as written (the paragraph may have been edited).'}
            </Text>
          )}
        </Stack>
      </Card>
    </Stack>
  )
}
