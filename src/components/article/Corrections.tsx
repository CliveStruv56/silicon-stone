import { formatDate } from '@/lib/format'
import type { UsableCorrection } from '@/lib/corrections'

/**
 * The latest correction, in italics directly under the headline, with its date.
 * `corrections` come from `usableCorrections()`, newest first.
 */
export function CorrectionNote({ correction }: { correction: UsableCorrection }) {
  return (
    <p
      data-testid="correction-note"
      className="-mt-2 mb-6 text-base italic leading-relaxed text-text-muted"
    >
      <span className="not-italic font-semibold text-text-primary">Correction</span>{' '}
      (<time dateTime={correction.date}>{formatDate(correction.date, 'long')}</time>
      ): {correction.note}
    </p>
  )
}

/** Earlier corrections, newest first. Renders nothing when there are none. */
export function CorrectionHistory({
  corrections,
  className,
}: {
  corrections: UsableCorrection[]
  className?: string
}) {
  if (corrections.length === 0) return null
  return (
    <section aria-labelledby="correction-history" className={className}>
      <h2 id="correction-history" className="font-ui-mono text-sm text-text-muted mb-3">
        Correction history
      </h2>
      <ul className="space-y-2 text-sm text-text-muted">
        {corrections.map((c, i) => (
          <li key={c._key ?? `${c.date}-${i}`}>
            <time dateTime={c.date} className="font-semibold text-text-primary">
              {formatDate(c.date, 'long')}
            </time>
            {': '}
            <span className="italic">{c.note}</span>
            {c.summary ? <span> ({c.summary})</span> : null}
          </li>
        ))}
      </ul>
    </section>
  )
}
