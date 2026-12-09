import { revalidatePath, revalidateTag } from 'next/cache'

/**
 * Frees the public site's cached Sanity content. One helper, two callers:
 * `/api/on-publish` (the webhook that actually fires) and `/api/revalidate`
 * (built, signature-checked, but with no webhook pointing at it — the Sanity
 * plan has two webhook slots and both are used).
 *
 * Why this exists: `<SanityLive />` in the website layout only clears the tags
 * for content events it receives while a public page is open. Publish with no
 * public page open and the article page kept serving its old text indefinitely
 * (11 Nov 2026, `welcome-to-silicon-and-stone`: Sanity's API and API CDN had
 * the new revision; the live page still had the old one half an hour later,
 * even after a real browser load). The cause is the Vercel Data Cache:
 * `sanityFetch` caches with `revalidate: false`, so nothing but a tag
 * revalidation ever frees it, and a redeploy does not.
 *
 * What is freed, and why that is enough:
 *
 * - **`sanity`** — next-sanity's `sanityFetch` tags every result with
 *   `sanity` (its default `tags`, which no caller in this repo overrides)
 *   alongside the per-query sync tags. So this one tag frees every page that
 *   reads Sanity through `sanityFetch`: the homepage, every `/analysis/<slug>`
 *   page (including a cached "Article Not Found" for a slug that was not yet
 *   published), category pages, author pages, series pages, search, the
 *   glossary, the sitemap, RSS and llms.txt. Deliberately global: a publish can
 *   change a listing, a related-articles block or an author page, and working
 *   out exactly which is not worth a stale page.
 * - **`sector-reports`** — `getSectorReports` reads with the plain client and
 *   this tag, and the article page renders it.
 * - **Paths** — belt and braces for the routes a publish most visibly changes,
 *   kept from the original revalidate route. The tags above already cover them.
 *
 * `/intelligence` itself renders per request (it reads searchParams) and its
 * client re-fetches `/api/briefings` with `cache: 'no-store'`, so it holds no
 * cached copy to free; it is revalidated anyway in case that ever changes.
 *
 * Revalidating writes nothing anywhere except Next's own cache, so it is safe
 * to run on every delivery, including the re-fires that on-publish's own
 * write-backs cause (see the loop-safety note in that route).
 */
export const PUBLIC_CONTENT_TAGS = ['sanity', 'sector-reports'] as const

export interface InvalidationTarget {
  /** The document type from the webhook payload; absent on a delete. */
  _type?: string | null
  /** The document's slug, when known. */
  slug?: string | null
}

/** Which paths to revalidate for a change to this document. Pure; exported for tests. */
export function publicContentPaths(target: InvalidationTarget): string[] {
  const paths = ['/', '/intelligence']
  const slug = typeof target.slug === 'string' && target.slug.trim() ? target.slug.trim() : null

  // The _type branch matters: a series slug is not an article slug, and
  // /analysis/<series-slug> does not exist.
  if (target._type === 'series') {
    paths.push('/intelligence/series')
    if (slug) paths.push(`/intelligence/series/${slug}`)
  } else if (target._type === 'article' && slug) {
    paths.push(`/analysis/${slug}`)
  }
  return paths
}

export interface InvalidationResult {
  tags: string[]
  paths: string[]
}

/** Free the cached public content for a change to `target`. Throws only if Next does. */
export function invalidatePublicContent(target: InvalidationTarget): InvalidationResult {
  const tags = [...PUBLIC_CONTENT_TAGS]
  const paths = publicContentPaths(target)
  for (const tag of tags) revalidateTag(tag)
  for (const path of paths) revalidatePath(path)
  return { tags, paths }
}
