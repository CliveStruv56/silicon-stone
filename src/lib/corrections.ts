/**
 * Article corrections: pure helpers shared by the article page, the JSON-LD
 * builder and /corrections, so "latest" and "newest first" mean one thing.
 */

export type Correction = {
  _key?: string
  date?: string | null
  note?: string | null
  summary?: string | null
}

/** A correction with both a parseable date and a note. Anything else is dropped. */
export type UsableCorrection = {
  _key?: string
  date: string
  note: string
  summary?: string | null
}

function ms(value?: string | null): number {
  if (!value) return NaN
  return new Date(value).getTime()
}

/** Corrections that have a valid date and a non-empty note, newest first. */
export function usableCorrections(input?: Correction[] | null): UsableCorrection[] {
  return (input ?? [])
    .filter((c): c is UsableCorrection => !!c && !!c.note?.trim() && Number.isFinite(ms(c.date)))
    .map((c) => ({ ...c, note: c.note.trim() }))
    .sort((a, b) => ms(b.date) - ms(a.date))
}

/** The ISO string of the latest of the given dates, ignoring blanks and bad values. */
export function latestIso(...dates: Array<string | null | undefined>): string | undefined {
  let best: string | undefined
  let bestMs = -Infinity
  for (const d of dates) {
    const t = ms(d)
    if (Number.isFinite(t) && t > bestMs) {
      best = d as string
      bestMs = t
    }
  }
  return best
}
