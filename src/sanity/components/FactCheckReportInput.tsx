import { useCallback, useState } from 'react'
import { Box, Button, Card, Stack, Text, TextArea } from '@sanity/ui'
import { useFormValue, type ObjectInputProps } from 'sanity'
import { STANDING_LINE } from '@/lib/fact-check-labels'
import { formatFlagsForFactChecker, type ExportReport } from '@/lib/fact-check-export'

/**
 * The top of the Fact Check report: a standing line saying what the report is,
 * and "Copy flags for the fact-checker".
 *
 * The copy is the whole run as a hand-off (see src/lib/fact-check-export.ts for
 * why it is shaped as it is). It lives here, at report level, and never in the
 * per-claim panel: `ClaimCheckInput` must stay free of buttons and clipboard
 * access, because copying one claim's suggested wording is the leak that put
 * checker notes into Briefings. This component writes nothing to the document.
 */
export function FactCheckReportInput(props: ObjectInputProps) {
  const report = props.value as ExportReport | undefined
  const documentId = useFormValue(['_id']) as string | undefined
  const title = useFormValue(['title']) as string | undefined
  const [state, setState] = useState<'idle' | 'copied' | 'manual'>('idle')
  const [text, setText] = useState('')

  const hasClaims = Array.isArray(report?.claims) && report.claims.length > 0

  const copy = useCallback(async () => {
    const out = formatFlagsForFactChecker({ title, documentId, report })
    setText(out)
    try {
      await navigator.clipboard.writeText(out)
      setState('copied')
    } catch {
      // Clipboard refused (permissions, an iframe): show the text to copy by hand.
      setState('manual')
    }
  }, [title, documentId, report])

  return (
    <Stack space={4}>
      <Card padding={3} radius={2} tone="caution" border>
        <Stack space={3}>
          <Text size={1} weight="medium">
            Automated second opinion: flags to review, not fixes to apply.
          </Text>
          <Text size={1} muted>
            {STANDING_LINE}
          </Text>
          {hasClaims && (
            <Box>
              <Button
                mode="ghost"
                tone="default"
                text="Copy flags for the fact-checker"
                onClick={copy}
              />
            </Box>
          )}
          {state === 'copied' && (
            <Text size={1} muted>
              Copied. Send it to the fact-checker with the research pack. It is not article text.
            </Text>
          )}
          {state === 'manual' && (
            <Stack space={2}>
              <Text size={1} muted>
                The browser would not allow copying. Select the text below and copy it by hand.
              </Text>
              <TextArea readOnly rows={8} value={text} />
            </Stack>
          )}
        </Stack>
      </Card>
      {props.renderDefault(props)}
    </Stack>
  )
}
